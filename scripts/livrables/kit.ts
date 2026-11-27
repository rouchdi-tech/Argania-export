/**
 * Boîte à outils de rendu des livrables : Word (.docx) et PDF.
 *
 * Les deux rendus partent du même modèle de blocs, si bien que le document
 * Word et sa version PDF racontent exactement la même chose. Aucune dépendance
 * externe : OOXML est assemblé sur le socle ZIP de l'application
 * (src/lib/office.ts) et le PDF est écrit directement en PDF 1.4.
 */
import { readFileSync } from 'node:fs'
import { deflateSync, inflateSync } from 'node:zlib'
import { escapeXml, utf8, zipEntries, type ZipEntry } from '../../src/lib/office'

export type Cell = string | { text: string; span?: number }

export type DiagramCell = { text: string; span?: number; kind?: 'box' | 'arrow' | 'band' | 'branch' | 'blank' }

export type Block =
  | { type: 'title'; text: string }
  | { type: 'subtitle'; text: string }
  | { type: 'h1'; text: string }
  | { type: 'h2'; text: string }
  | { type: 'p'; text: string; small?: boolean; bold?: boolean }
  | { type: 'bullets'; items: string[] }
  | { type: 'table'; header: string[]; rows: (string | number)[][]; widths?: number[]; size?: number }
  | { type: 'diagram'; rows: DiagramCell[][] }
  | { type: 'callout'; text: string }
  | { type: 'spacer' }
  | { type: 'pagebreak' }
  | { type: 'image'; path: string; widthCm: number; caption?: string }

export type DocMeta = {
  /** Titre repris dans les propriétés du fichier. */
  title: string
  /** Identifiant d'opération affiché en en-tête. */
  operationId: string
  /** Mention de droite de l'en-tête. */
  mention?: string
  /** Texte de gauche du pied de page. */
  footerLeft?: string
  /** Horodatage des propriétés du fichier ; figé pour une génération reproductible. */
  generatedAt?: string
}

const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
const W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'
const R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
const SMALL_GREY = '<w:rPr><w:sz w:val="16"/><w:color w:val="8A8A94"/></w:rPr>'

// --------------------------------------------------------------------- docx

const paragraph = (text: string, style = 'Normal', bold = false) => {
  const runs = String(text ?? '')
    .split('\n')
    .map(
      (line, i) =>
        `<w:r>${bold ? '<w:rPr><w:b/></w:rPr>' : ''}${i > 0 ? '<w:br/>' : ''}<w:t xml:space="preserve">${escapeXml(line)}</w:t></w:r>`,
    )
    .join('')
  return `<w:p><w:pPr><w:pStyle w:val="${style}"/></w:pPr>${runs}</w:p>`
}

const bullet = (text: string) =>
  `<w:p><w:pPr><w:pStyle w:val="Bullet"/></w:pPr><w:r><w:t xml:space="preserve">• ${escapeXml(text)}</w:t></w:r></w:p>`

const spacer = '<w:p><w:pPr><w:pStyle w:val="Spacer"/></w:pPr></w:p>'
const pageBreak = '<w:p><w:r><w:br w:type="page"/></w:r></w:p>'

const callout = (text: string) =>
  `<w:p><w:pPr><w:pStyle w:val="Note"/><w:pBdr><w:left w:val="single" w:sz="18" w:space="8" w:color="4207C4"/></w:pBdr></w:pPr><w:r><w:t xml:space="preserve">${escapeXml(text)}</w:t></w:r></w:p>`

const TOTAL_WIDTH = 9400

const cellXml = (value: string, width: number, isHeader: boolean, span = 1, fill?: string) => {
  const shading = fill ? `<w:shd w:val="clear" w:color="auto" w:fill="${fill}"/>` : isHeader ? '<w:shd w:val="clear" w:color="auto" w:fill="EFEAF9"/>' : ''
  const spanXml = span > 1 ? `<w:gridSpan w:val="${span}"/>` : ''
  const lines = String(value ?? '').split('\n')
  const body = lines.map((line) => paragraph(line, 'TableCell', isHeader)).join('')
  return `<w:tc><w:tcPr><w:tcW w:w="${width}" w:type="dxa"/>${spanXml}${shading}</w:tcPr>${body || paragraph('', 'TableCell')}</w:tc>`
}

function table(header: string[], rows: (string | number)[][], widths?: number[], size?: number) {
  const base = widths && widths.length === header.length ? widths : header.map(() => 1)
  const sum = base.reduce((s, w) => s + w, 0) || 1
  const cols = base.map((w) => Math.max(420, Math.round((w / sum) * TOTAL_WIDTH)))
  const body = rows
    .map(
      (cells) =>
        `<w:tr>${header.map((_h, i) => cellXml(String(cells[i] ?? ''), cols[i] ?? cols[0], false)).join('')}</w:tr>`,
    )
    .join('')
  return `<w:tbl>
<w:tblPr><w:tblW w:w="5000" w:type="pct"/><w:tblLayout w:type="fixed"/><w:tblBorders>
<w:top w:val="single" w:sz="4" w:space="0" w:color="D5D5DC"/>
<w:left w:val="single" w:sz="4" w:space="0" w:color="D5D5DC"/>
<w:bottom w:val="single" w:sz="4" w:space="0" w:color="D5D5DC"/>
<w:right w:val="single" w:sz="4" w:space="0" w:color="D5D5DC"/>
<w:insideH w:val="single" w:sz="4" w:space="0" w:color="D5D5DC"/>
<w:insideV w:val="single" w:sz="4" w:space="0" w:color="D5D5DC"/>
</w:tblBorders></w:tblPr>
<w:tblGrid>${cols.map((w) => `<w:gridCol w:w="${w}"/>`).join('')}</w:tblGrid>
<w:tr><w:trPr><w:tblHeader/></w:trPr>${header.map((h, i) => cellXml(h, cols[i] ?? cols[0], true)).join('')}</w:tr>
${body}
</w:tbl>${spacer}${size ? '' : ''}`
}

const FILL: Record<string, string> = {
  box: 'EAF1F7',
  band: 'EFF1F3',
  branch: 'FBF3DC',
}

function diagram(rows: DiagramCell[][]) {
  const grid = 9
  const colWidth = Math.round(TOTAL_WIDTH / grid)
  const body = rows
    .map((row) => {
      const cells = row
        .map((cell) => {
          if (cell.kind === 'arrow') return cellXml(cell.text, colWidth, false, 1)
          if (cell.kind === 'blank') return cellXml('', colWidth, false, cell.span ?? 1)
          return cellXml(cell.text, colWidth * (cell.span ?? 1), false, cell.span ?? 1, FILL[cell.kind ?? 'box'])
        })
        .join('')
      return `<w:tr>${cells}</w:tr>`
    })
    .join('')
  return `<w:tbl>
<w:tblPr><w:tblW w:w="5000" w:type="pct"/><w:tblLayout w:type="fixed"/><w:tblBorders>
<w:top w:val="single" w:sz="4" w:space="0" w:color="C9D3DE"/>
<w:left w:val="single" w:sz="4" w:space="0" w:color="C9D3DE"/>
<w:bottom w:val="single" w:sz="4" w:space="0" w:color="C9D3DE"/>
<w:right w:val="single" w:sz="4" w:space="0" w:color="C9D3DE"/>
<w:insideH w:val="single" w:sz="4" w:space="0" w:color="C9D3DE"/>
<w:insideV w:val="single" w:sz="4" w:space="0" w:color="C9D3DE"/>
</w:tblBorders></w:tblPr>
<w:tblGrid>${Array.from({ length: grid }, () => `<w:gridCol w:w="${colWidth}"/>`).join('')}</w:tblGrid>
${body}
</w:tbl>${spacer}`
}

const EMU_PER_CM = 360000

/** Dimensions en pixels d'un PNG, lues dans le bloc IHDR. */
function pngSize(buffer: Buffer) {
  if (buffer.length > 24 && buffer.readUInt32BE(0) === 0x89504e47) {
    return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) }
  }
  return { width: 1600, height: 900 }
}

type RasterImage = { width: number; height: number; rgb: Buffer }
type PdfImage = RasterImage & { name: string }

/**
 * Décode un PNG 8 bits RGB ou RGBA en pixels RGB opaques (alpha composé sur
 * blanc). Le générateur PDF n'embarque pas de bibliothèque d'images : ce
 * décodeur couvre le format produit par les captures de l'application.
 */
function decodePng(path: string): RasterImage {
  const buffer = readFileSync(path)
  if (buffer.length < 8 || buffer.toString('hex', 0, 8) !== '89504e470d0a1a0a') {
    throw new Error(`PNG attendu : ${path}`)
  }
  let offset = 8
  let width = 0
  let height = 0
  let depth = 0
  let colorType = 0
  let interlace = 0
  const chunks: Buffer[] = []
  while (offset + 8 <= buffer.length) {
    const length = buffer.readUInt32BE(offset)
    const type = buffer.toString('ascii', offset + 4, offset + 8)
    const data = buffer.subarray(offset + 8, offset + 8 + length)
    if (type === 'IHDR') {
      width = data.readUInt32BE(0)
      height = data.readUInt32BE(4)
      depth = data[8]
      colorType = data[9]
      interlace = data[12]
    } else if (type === 'IDAT') {
      chunks.push(data)
    } else if (type === 'IEND') {
      break
    }
    offset += length + 12
  }
  if (!width || !height) throw new Error(`PNG illisible : ${path}`)
  if (depth !== 8 || (colorType !== 2 && colorType !== 6) || interlace !== 0) {
    throw new Error(`PNG non pris en charge (profondeur ${depth}, type ${colorType}, entrelacement ${interlace}) : ${path}`)
  }

  const channels = colorType === 6 ? 4 : 3
  const stride = width * channels
  const raw = inflateSync(Buffer.concat(chunks))
  const rgb = Buffer.alloc(width * height * 3)
  let previous = Buffer.alloc(stride)

  for (let y = 0; y < height; y++) {
    const start = y * (stride + 1)
    const filter = raw[start]
    const line = raw.subarray(start + 1, start + 1 + stride)
    const current = Buffer.alloc(stride)
    for (let x = 0; x < stride; x++) {
      const left = x >= channels ? current[x - channels] : 0
      const up = previous[x]
      const corner = x >= channels ? previous[x - channels] : 0
      let value = line[x]
      if (filter === 1) value += left
      else if (filter === 2) value += up
      else if (filter === 3) value += (left + up) >> 1
      else if (filter === 4) {
        const estimate = left + up - corner
        const pa = Math.abs(estimate - left)
        const pb = Math.abs(estimate - up)
        const pc = Math.abs(estimate - corner)
        value += pa <= pb && pa <= pc ? left : pb <= pc ? up : corner
      } else if (filter !== 0) {
        throw new Error(`Filtre PNG inconnu ${filter} : ${path}`)
      }
      current[x] = value & 0xff
    }
    for (let x = 0; x < width; x++) {
      const source = x * channels
      const target = (y * width + x) * 3
      if (channels === 3) {
        rgb[target] = current[source]
        rgb[target + 1] = current[source + 1]
        rgb[target + 2] = current[source + 2]
      } else {
        const alpha = current[source + 3] / 255
        for (let channel = 0; channel < 3; channel++) {
          rgb[target + channel] = Math.round(current[source + channel] * alpha + 255 * (1 - alpha))
        }
      }
    }
    previous = current
  }
  return { width, height, rgb }
}

function imageBlock(block: { path: string; widthCm: number; caption?: string }, relId: string, id: number) {
  const buffer = readFileSync(block.path)
  const { width, height } = pngSize(buffer)
  const cx = Math.round(block.widthCm * EMU_PER_CM)
  const cy = Math.round((cx * height) / width)
  const drawing = `<w:p><w:pPr><w:jc w:val="center"/><w:spacing w:before="120" w:after="40"/></w:pPr><w:r><w:drawing>
<wp:inline distT="0" distB="0" distL="0" distR="0">
<wp:extent cx="${cx}" cy="${cy}"/>
<wp:docPr id="${id}" name="Capture ${id}"/>
<a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture">
<pic:pic>
<pic:nvPicPr><pic:cNvPr id="${id}" name="image${id}.png"/><pic:cNvPicPr/></pic:nvPicPr>
<pic:blipFill><a:blip r:embed="${relId}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>
<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr>
</pic:pic></a:graphicData></a:graphic>
</wp:inline></w:drawing></w:r></w:p>`
  const caption = block.caption ? paragraph(block.caption, 'Caption') : ''
  return { drawing: drawing + caption, buffer }
}

export function buildDocxRich(blocks: Block[], meta: DocMeta) {
  const files: ZipEntry[] = []
  const images: { relId: string; name: string; buffer: Buffer }[] = []

  const body = blocks
    .map((block) => {
      switch (block.type) {
        case 'title':
          return paragraph(block.text, 'Title')
        case 'subtitle':
          return paragraph(block.text, 'Subtitle')
        case 'h1':
          return paragraph(block.text, 'Heading1')
        case 'h2':
          return paragraph(block.text, 'Heading2')
        case 'p':
          return paragraph(block.text, block.small ? 'Small' : 'Normal', block.bold)
        case 'bullets':
          return block.items.map(bullet).join('')
        case 'table':
          return table(block.header, block.rows, block.widths, block.size)
        case 'diagram':
          return diagram(block.rows)
        case 'callout':
          return callout(block.text) + spacer
        case 'spacer':
          return spacer
        case 'pagebreak':
          return pageBreak
        case 'image': {
          const id = images.length + 1
          const relId = `rIdImg${id}`
          const built = imageBlock(block, relId, id)
          images.push({ relId, name: `image${id}.png`, buffer: built.buffer })
          return built.drawing
        }
      }
    })
    .join('')

  const now = (meta.generatedAt ?? new Date().toISOString()).slice(0, 19) + 'Z'

  files.push({
    name: '[Content_Types].xml',
    data: utf8(`${HEAD}
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
<Default Extension="xml" ContentType="application/xml"/>
<Default Extension="png" ContentType="image/png"/>
<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
<Override PartName="/word/header1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/>
<Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/>
<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>
</Types>`),
  })

  files.push({
    name: '_rels/.rels',
    data: utf8(`${HEAD}
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>
</Relationships>`),
  })

  files.push({
    name: 'docProps/core.xml',
    data: utf8(`${HEAD}
<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
<dc:title>${escapeXml(meta.title)}</dc:title>
<dc:subject>${escapeXml(meta.operationId)}</dc:subject>
<dc:creator>Chaîne IA export — Argania Cosmétique</dc:creator>
<cp:lastModifiedBy>scripts/livrables</cp:lastModifiedBy>
<dcterms:created xsi:type="dcterms:W3CDTF">${now}</dcterms:created>
<dcterms:modified xsi:type="dcterms:W3CDTF">${now}</dcterms:modified>
</cp:coreProperties>`),
  })

  files.push({
    name: 'word/_rels/document.xml.rels',
    data: utf8(`${HEAD}
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/header" Target="header1.xml"/>
<Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer1.xml"/>
${images
  .map(
    (img) =>
      `<Relationship Id="${img.relId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/${img.name}"/>`,
  )
  .join('\n')}
</Relationships>`),
  })

  files.push({ name: 'word/styles.xml', data: utf8(STYLES) })

  files.push({
    name: 'word/header1.xml',
    data: utf8(`${HEAD}
<w:hdr xmlns:w="${W}" xmlns:r="${R}">
<w:p><w:pPr><w:tabs><w:tab w:val="right" w:pos="${TOTAL_WIDTH}"/></w:tabs><w:pBdr><w:bottom w:val="single" w:sz="4" w:space="4" w:color="D5D5DC"/></w:pBdr><w:spacing w:before="0" w:after="60"/></w:pPr>
<w:r>${SMALL_GREY}<w:t xml:space="preserve">${escapeXml(meta.operationId)} — chaîne export</w:t></w:r>
<w:r>${SMALL_GREY}<w:tab/></w:r>
<w:r><w:rPr><w:b/><w:sz w:val="16"/><w:color w:val="4207C4"/></w:rPr><w:t xml:space="preserve">${escapeXml(meta.mention ?? 'DONNÉES ESTIMATIVES')}</w:t></w:r>
</w:p></w:hdr>`),
  })

  files.push({
    name: 'word/footer1.xml',
    data: utf8(`${HEAD}
<w:ftr xmlns:w="${W}" xmlns:r="${R}">
<w:p><w:pPr><w:tabs><w:tab w:val="right" w:pos="${TOTAL_WIDTH}"/></w:tabs><w:pBdr><w:top w:val="single" w:sz="4" w:space="4" w:color="D5D5DC"/></w:pBdr><w:spacing w:before="60" w:after="0"/></w:pPr>
<w:r>${SMALL_GREY}<w:t xml:space="preserve">${escapeXml(meta.footerLeft ?? 'Chaîne IA export — Argania Cosmétique · document préparatoire')}</w:t></w:r>
<w:r>${SMALL_GREY}<w:tab/><w:t xml:space="preserve">Page </w:t></w:r>
${field('PAGE', '1')}
<w:r>${SMALL_GREY}<w:t xml:space="preserve"> sur </w:t></w:r>
${field('NUMPAGES', '1')}
</w:p></w:ftr>`),
  })

  files.push({
    name: 'word/document.xml',
    data: utf8(`${HEAD}
<w:document xmlns:w="${W}" xmlns:r="${R}" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture">
<w:body>
${body}
<w:sectPr>
<w:headerReference w:type="default" r:id="rId2"/>
<w:footerReference w:type="default" r:id="rId3"/>
<w:pgSz w:w="11906" w:h="16838"/>
<w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="708" w:footer="708" w:gutter="0"/>
</w:sectPr>
</w:body>
</w:document>`),
  })

  images.forEach((img) => files.push({ name: `word/media/${img.name}`, data: new Uint8Array(img.buffer) }))

  return zipEntries(files)
}

const field = (instruction: string, cached: string) =>
  `<w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> ${instruction} </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r><w:r>${SMALL_GREY}<w:t>${cached}</w:t></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r>`

const STYLES = `${HEAD}
<w:styles xmlns:w="${W}">
<w:docDefaults>
<w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/><w:sz w:val="21"/><w:szCs w:val="21"/><w:color w:val="0B0B0C"/></w:rPr></w:rPrDefault>
<w:pPrDefault><w:pPr><w:spacing w:after="120" w:line="276" w:lineRule="auto"/></w:pPr></w:pPrDefault>
</w:docDefaults>
<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>
<w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/><w:basedOn w:val="Normal"/><w:pPr><w:spacing w:after="80"/></w:pPr><w:rPr><w:rFonts w:ascii="Calibri Light" w:hAnsi="Calibri Light"/><w:sz w:val="40"/><w:color w:val="0B0B0C"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Subtitle"><w:name w:val="Subtitle"/><w:basedOn w:val="Normal"/><w:pPr><w:spacing w:after="240"/></w:pPr><w:rPr><w:sz w:val="20"/><w:color w:val="5C5C66"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="320" w:after="140"/><w:outlineLvl w:val="0"/></w:pPr><w:rPr><w:b/><w:sz w:val="28"/><w:color w:val="4207C4"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Heading2"><w:name w:val="heading 2"/><w:basedOn w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="240" w:after="100"/><w:outlineLvl w:val="1"/></w:pPr><w:rPr><w:b/><w:sz w:val="23"/><w:color w:val="26262B"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Small"><w:name w:val="Small"/><w:basedOn w:val="Normal"/><w:rPr><w:sz w:val="17"/><w:color w:val="5C5C66"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Caption"><w:name w:val="Caption"/><w:basedOn w:val="Normal"/><w:pPr><w:jc w:val="center"/><w:spacing w:after="200"/></w:pPr><w:rPr><w:i/><w:sz w:val="16"/><w:color w:val="5C5C66"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="TableCell"><w:name w:val="Table Cell"/><w:basedOn w:val="Normal"/><w:pPr><w:spacing w:before="40" w:after="40" w:line="240" w:lineRule="auto"/></w:pPr><w:rPr><w:sz w:val="16"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Bullet"><w:name w:val="Bullet"/><w:basedOn w:val="Normal"/><w:pPr><w:spacing w:after="60"/><w:ind w:left="340" w:hanging="340"/></w:pPr></w:style>
<w:style w:type="paragraph" w:styleId="Note"><w:name w:val="Note"/><w:basedOn w:val="Normal"/><w:pPr><w:spacing w:before="120" w:after="200"/><w:ind w:left="200" w:right="120"/></w:pPr><w:rPr><w:sz w:val="18"/><w:color w:val="26262B"/><w:i/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Spacer"><w:name w:val="Spacer"/><w:basedOn w:val="Normal"/><w:pPr><w:spacing w:after="0" w:line="240" w:lineRule="auto"/></w:pPr></w:style>
</w:styles>`

// ---------------------------------------------------------------------- PDF

const A4 = { w: 595.28, h: 841.89 }
const MARGIN = 56
const CONTENT_W = A4.w - 2 * MARGIN
const BOTTOM = MARGIN + 16

const HELV = [
  278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556,
  556, 556, 556, 278, 278, 584, 584, 584, 556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833,
  722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556, 333, 556, 556, 500, 556,
  556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334,
  260, 334, 584,
]

/** Caractères hors ASCII ramenés à leur largeur équivalente. */
const BASE: Record<string, string> = {
  'à': 'a', 'â': 'a', 'ä': 'a', 'é': 'e', 'è': 'e', 'ê': 'e', 'ë': 'e', 'î': 'i', 'ï': 'i', 'ô': 'o', 'ö': 'o',
  'ù': 'u', 'û': 'u', 'ü': 'u', 'ç': 'c', 'œ': 'o', 'æ': 'a', 'ÿ': 'y', 'ñ': 'n', 'À': 'A', 'Â': 'A', 'É': 'E',
  'È': 'E', 'Ê': 'E', 'Ë': 'E', 'Î': 'I', 'Ï': 'I', 'Ô': 'O', 'Ù': 'U', 'Û': 'U', 'Ü': 'U', 'Ç': 'C', 'Œ': 'O',
  'Æ': 'A', '«': '"', '»': '"', '’': "'", '‘': "'", '“': '"', '”': '"', '–': '-', '—': '-', '·': '.', '≤': '<',
  '≥': '>', '×': 'x', '€': 'E', '→': '>', '≠': '=', '°': 'o', '§': 'S', 'Σ': 'S', '…': '.', '®': 'R', '¤': '$',
  '±': '+', '‰': '%', '\u00a0': ' ',
}

const WINANSI: Record<string, number> = {
  '€': 0x80, '‚': 0x82, 'ƒ': 0x83, '„': 0x84, '…': 0x85, '†': 0x86, '‡': 0x87, 'ˆ': 0x88, '‰': 0x89, 'Š': 0x8a,
  '‹': 0x8b, 'Œ': 0x8c, '‘': 0x91, '’': 0x92, '“': 0x93, '”': 0x94, '•': 0x95, '–': 0x96, '—': 0x97, '˜': 0x98,
  '™': 0x99, 'š': 0x9a, '›': 0x9b, 'œ': 0x9c, 'Ÿ': 0x9f,
}

function pdfString(value: string) {
  let out = ''
  for (const ch of value) {
    const code = ch.codePointAt(0) ?? 63
    const mapped = WINANSI[ch] ?? code
    if (ch === '\\') out += '\\\\'
    else if (ch === '(') out += '\\('
    else if (ch === ')') out += '\\)'
    else if (mapped < 32 || mapped > 255) {
      const base = BASE[ch]
      out += base && /[ -~]/.test(base) ? base : ''
    } else if (mapped > 126) out += `\\${mapped.toString(8).padStart(3, '0')}`
    else out += String.fromCharCode(mapped)
  }
  return out
}

function charWidth(ch: string) {
  const mapped = BASE[ch] ?? ch
  const code = mapped.charCodeAt(0)
  if (code >= 32 && code <= 126) return HELV[code - 32]
  return 520
}

const textWidth = (text: string, size: number, bold: boolean) => {
  let total = 0
  for (const ch of text) total += charWidth(ch)
  return (total * size) / 1000 * (bold ? 1.04 : 1)
}

function wrap(text: string, size: number, bold: boolean, maxWidth: number) {
  const lines: string[] = []
  for (const raw of String(text ?? '').split('\n')) {
    const words = raw.split(/\s+/).filter(Boolean)
    let current = ''
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word
      if (textWidth(candidate, size, bold) <= maxWidth || !current) current = candidate
      else {
        lines.push(current)
        current = word
      }
    }
    lines.push(current)
  }
  return lines.length ? lines : ['']
}

const PURPLE = '0.259 0.027 0.769 rg'
const BLACK = '0.043 0.043 0.047 rg'
const GREY = '0.4 0.4 0.44 rg'

class PdfDoc {
  pages: string[][] = [[]]
  pageImages: Set<string>[] = [new Set()]
  images: PdfImage[] = []
  y = A4.h - MARGIN
  meta: DocMeta

  constructor(meta: DocMeta) {
    this.meta = meta
  }

  get ops() {
    return this.pages[this.pages.length - 1]
  }

  newPage() {
    this.pages.push([])
    this.pageImages.push(new Set())
    this.y = A4.h - MARGIN
  }

  ensure(height: number) {
    if (this.y - height < BOTTOM) this.newPage()
  }

  text(x: number, y: number, value: string, size: number, bold = false, color = BLACK) {
    this.ops.push(
      `BT ${color} /${bold ? 'F2' : 'F1'} ${size} Tf 1 0 0 1 ${x.toFixed(2)} ${y.toFixed(2)} Tm (${pdfString(value)}) Tj ET`,
    )
  }

  rect(x: number, y: number, w: number, h: number, fill?: string, stroke?: string) {
    // Remplir et border en un seul passage exige l'opérateur « B » : « fS »
    // n'existe pas et faisait perdre le fond des en-têtes de tableau.
    const paint = fill && stroke ? 'B' : fill ? 'f' : stroke ? 'S' : 'n'
    // `fill` est soit une couleur complète (« 0.9 0.9 0.9 rg »), soit trois
    // composantes : sans le opérateur « rg », le PDF retombait sur du noir.
    const fillOp = fill ? (/[a-z]\s*$/.test(fill) ? fill : `${fill} rg`) : '0 0 0 rg'
    this.ops.push(
      `q ${fillOp} ${stroke ? `0.55 0.55 0.6 RG 0.5 w` : ''} ${x.toFixed(2)} ${y.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re ${paint} Q`,
    )
  }

  line(x1: number, y1: number, x2: number, y2: number) {
    this.ops.push(`q 0.72 0.72 0.76 RG 0.5 w ${x1.toFixed(2)} ${y1.toFixed(2)} m ${x2.toFixed(2)} ${y2.toFixed(2)} l S Q`)
  }

  addImage(image: RasterImage) {
    const name = `Im${this.images.length + 1}`
    this.images.push({ ...image, name })
    return name
  }

  drawImage(x: number, y: number, w: number, h: number, name: string) {
    this.ops.push(`q ${w.toFixed(2)} 0 0 ${h.toFixed(2)} ${x.toFixed(2)} ${y.toFixed(2)} cm /${name} Do Q`)
    this.pageImages[this.pageImages.length - 1].add(name)
  }
}

/** Colonnes, tailles et hauteurs de lignes d'un tableau PDF. */
function tableMetrics(block: Extract<Block, { type: 'table' }>) {
  const base = block.widths && block.widths.length === block.header.length ? block.widths : block.header.map(() => 1)
  const sum = base.reduce((s, w) => s + w, 0) || 1
  const cols = base.map((w) => (w / sum) * CONTENT_W)
  const size = block.size ?? 7.6
  const pad = 3
  const lineH = size * 1.28
  const rowHeight = (cells: (string | number)[], bold: boolean) =>
    Math.max(
      ...cells.map((cell, i) => wrap(String(cell ?? ''), size, bold, cols[i] - pad * 2).length),
      1,
    ) *
      lineH +
    pad * 2
  return { cols, size, pad, lineH, rowHeight }
}

/**
 * Hauteur à réserver après un titre pour qu'il ne reste pas seul en bas de page
 * quand le tableau qui le suit commence sur la page suivante.
 */
function keepsWithNext(next: Block | undefined): number {
  if (!next || next.type !== 'table') return 0
  const { rowHeight } = tableMetrics(next)
  const [premier, second] = next.rows
  return (
    rowHeight(next.header, true) +
    (premier ? rowHeight(premier, false) : 0) +
    (second ? rowHeight(second, false) : 0)
  )
}

function renderPdf(blocks: Block[], meta: DocMeta) {
  const doc = new PdfDoc(meta)

  const para = (text: string, size: number, bold: boolean, color = BLACK, indent = 0, leading = 1.42) => {
    const lines = wrap(text, size, bold, CONTENT_W - indent)
    for (const line of lines) {
      doc.ensure(size * leading)
      doc.y -= size * leading
      doc.text(MARGIN + indent, doc.y, line, size, bold, color)
    }
  }

  for (let index = 0; index < blocks.length; index++) {
    const block = blocks[index]
    switch (block.type) {
      case 'title': {
        doc.ensure(46)
        doc.y -= 30
        para(block.text, 22, true, BLACK, 0, 1.25)
        doc.y -= 4
        break
      }
      case 'subtitle': {
        para(block.text, 10.5, false, GREY, 0, 1.5)
        doc.y -= 8
        break
      }
      case 'h1': {
        doc.ensure(52 + keepsWithNext(blocks[index + 1]))
        doc.y -= 18
        doc.text(MARGIN, doc.y, block.text, 13.5, true, PURPLE)
        doc.y -= 6
        doc.line(MARGIN, doc.y, MARGIN + CONTENT_W, doc.y)
        doc.y -= 8
        break
      }
      case 'h2': {
        doc.ensure(34 + keepsWithNext(blocks[index + 1]))
        doc.y -= 12
        doc.text(MARGIN, doc.y, block.text, 10.5, true, BLACK)
        doc.y -= 5
        break
      }
      case 'p': {
        para(block.text, block.small ? 8 : 9.4, Boolean(block.bold), block.small ? GREY : BLACK)
        doc.y -= block.small ? 3 : 5
        break
      }
      case 'bullets': {
        for (const item of block.items) {
          const lines = wrap(item, 9.2, false, CONTENT_W - 16)
          lines.forEach((line, i) => {
            doc.ensure(13)
            doc.y -= 13
            if (i === 0) doc.text(MARGIN, doc.y, '•', 9.2)
            doc.text(MARGIN + 12, doc.y, line, 9.2)
          })
          doc.y -= 2
        }
        doc.y -= 3
        break
      }
      case 'table': {
        const { cols, size, pad, lineH, rowHeight } = tableMetrics(block)

        const drawRow = (cells: (string | number)[], bold: boolean, fill?: string) => {
          const height = rowHeight(cells, bold)
          doc.ensure(height)
          doc.y -= height
          let x = MARGIN
          cells.forEach((cell, i) => {
            if (fill) doc.rect(x, doc.y, cols[i], height, fill)
            doc.rect(x, doc.y, cols[i], height, undefined, 'stroke')
            wrap(String(cell ?? ''), size, bold, cols[i] - pad * 2).forEach((line, li) => {
              doc.text(x + pad, doc.y + height - pad - size * 0.86 - li * lineH, line, size, bold)
            })
            x += cols[i]
          })
        }

        // L'en-tête ne doit jamais rester seul en bas de page : on réserve la
        // hauteur de l'en-tête et des deux premières lignes avant de le dessiner.
        const headerHeight = rowHeight(block.header, true)
        const rowHeights = block.rows.map((row) => rowHeight(row, false))
        doc.ensure(headerHeight + (rowHeights[0] ?? 0) + (rowHeights[1] ?? 0))

        // Un tableau qui continue sur la page suivante reprend son en-tête, et
        // on évite qu'une dernière ligne parte seule sur une page (veuves).
        drawRow(block.header, true, '0.937 0.918 0.976')
        for (let index = 0; index < block.rows.length; index++) {
          const hauteur = rowHeights[index]
          const tient = doc.y - hauteur >= BOTTOM
          const restantes = block.rows.length - index
          const veuve =
            restantes === 2 &&
            !(tient && doc.y - (hauteur + rowHeights[index + 1]) >= BOTTOM)
          if (!tient || veuve) {
            doc.newPage()
            drawRow(block.header, true, '0.937 0.918 0.976')
          }
          drawRow(block.rows[index], false)
        }
        doc.y -= 8
        break
      }
      case 'diagram': {
        const grid = 9
        const colW = CONTENT_W / grid
        const size = 7.4
        const lineH = size * 1.3
        const fills: Record<string, string> = {
          box: '0.918 0.945 0.968',
          band: '0.937 0.945 0.953',
          branch: '0.984 0.953 0.863',
        }
        for (const row of block.rows) {
          const cells = row.map((cell) => ({
            text: cell.text,
            kind: cell.kind ?? 'blank',
            span: cell.span ?? 1,
          }))
          const height = Math.max(
            ...cells.map((c) => (c.kind === 'arrow' ? 1 : wrap(c.text, size, false, colW * c.span - 6).length)),
            1,
          ) * lineH + 10
          doc.ensure(height)
          doc.y -= height
          let x = MARGIN
          cells.forEach((cell) => {
            const width = colW * cell.span
            if (cell.kind !== 'blank') {
              doc.rect(x, doc.y, width, height, cell.kind === 'arrow' ? undefined : fills[cell.kind], 'stroke')
            }
            if (cell.kind === 'arrow') {
              doc.text(x + width / 2 - 3, doc.y + height / 2 - 3, cell.text || '→', 10, true)
            } else {
              const lines = wrap(cell.text, size, false, width - 6)
              const total = lines.length * lineH
              lines.forEach((line, li) => {
                const lineWidth = textWidth(line, size, false)
                doc.text(x + (width - lineWidth) / 2, doc.y + height - 6 - size * 0.85 - li * lineH, line, size)
              })
              void total
            }
            x += width
          })
        }
        doc.y -= 8
        break
      }
      case 'callout': {
        const lines = wrap(block.text, 8.6, false, CONTENT_W - 22)
        const height = lines.length * 12 + 10
        // La marge interne du bloc fournit déjà l'espace avec le texte précédent :
        // ne pas exiger 6 pt de plus, qui suffisent à rejeter une conclusion seule
        // sur une dernière page presque vide.
        doc.ensure(height + 2)
        doc.y -= height
        doc.rect(MARGIN, doc.y, 2, height, '0.259 0.027 0.769')
        lines.forEach((line, i) => {
          doc.text(MARGIN + 10, doc.y + height - 16 - i * 12, line, 8.6, false, BLACK)
        })
        doc.y -= 8
        break
      }
      case 'spacer':
        doc.y -= 6
        break
      case 'pagebreak':
        doc.newPage()
        break
      case 'image': {
        const image = decodePng(block.path)
        const width = (block.widthCm / 2.54) * 72
        const height = (width * image.height) / image.width
        const caption = block.caption ? wrap(block.caption, 7.6, false, CONTENT_W) : []
        doc.ensure(10 + height + caption.length * 10 + 10)
        doc.y -= 10 + height
        doc.drawImage(MARGIN + (CONTENT_W - width) / 2, doc.y, width, height, doc.addImage(image))
        doc.y -= 4
        caption.forEach((line) => {
          doc.y -= 10
          doc.text(MARGIN, doc.y, line, 7.6, false, GREY)
        })
        doc.y -= 10
        break
      }
    }
  }

  // pieds de page
  doc.pages.forEach((ops, i) => {
    const label = `${meta.operationId} · ${meta.mention ?? 'données estimatives'}`
    ops.push(
      `BT 0.45 0.45 0.49 rg /F1 7 Tf 1 0 0 1 ${MARGIN} ${MARGIN - 18} Tm (${pdfString(label)}) Tj ET`,
    )
    const page = `Page ${i + 1} / ${doc.pages.length}`
    ops.push(
      `BT 0.45 0.45 0.49 rg /F1 7 Tf 1 0 0 1 ${(A4.w - MARGIN - textWidth(page, 7, false)).toFixed(2)} ${MARGIN - 18} Tm (${pdfString(page)}) Tj ET`,
    )
    ops.push(`q 0.85 0.85 0.88 RG 0.5 w ${MARGIN} ${MARGIN - 8} m ${A4.w - MARGIN} ${MARGIN - 8} l S Q`)
  })

  return assemblePdf(doc.pages, doc.images, doc.pageImages)
}

function assemblePdf(pages: string[][], images: PdfImage[], pageImages: Set<string>[]) {
  const objects: string[] = []
  const pageCount = pages.length
  const firstImageObj = 5
  const firstPageObj = firstImageObj + images.length

  const kids = Array.from({ length: pageCount }, (_, i) => `${firstPageObj + i * 2} 0 R`).join(' ')

  objects[1] = `<< /Type /Catalog /Pages 2 0 R >>`
  objects[2] = `<< /Type /Pages /Count ${pageCount} /Kids [${kids}] >>`
  objects[3] = `<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>`
  objects[4] = `<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>`

  images.forEach((image, i) => {
    const data = deflateSync(image.rgb)
    objects[firstImageObj + i] =
      `<< /Type /XObject /Subtype /Image /Width ${image.width} /Height ${image.height} ` +
      `/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /FlateDecode /Length ${data.length} >>\n` +
      `stream\n${data.toString('latin1')}\nendstream`
  })

  const imageObject = new Map(images.map((image, i) => [image.name, firstImageObj + i]))

  pages.forEach((ops, i) => {
    const pageObj = firstPageObj + i * 2
    const contentObj = pageObj + 1
    const names = [...pageImages[i]]
    const xobjects = names.length
      ? ` /XObject << ${names.map((name) => `/${name} ${imageObject.get(name)} 0 R`).join(' ')} >>`
      : ''
    objects[pageObj] =
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${A4.w.toFixed(2)} ${A4.h.toFixed(2)}] ` +
      `/Resources << /Font << /F1 3 0 R /F2 4 0 R >>${xobjects} >> /Contents ${contentObj} 0 R >>`
    const stream = ops.join('\n')
    objects[contentObj] = `<< /Length ${Buffer.byteLength(stream, 'latin1')} >>\nstream\n${stream}\nendstream`
  })

  let out = '%PDF-1.4\n%\u00e2\u00e3\u00cf\u00d3\n'
  const offsets: number[] = []
  for (let i = 1; i < objects.length; i++) {
    if (!objects[i]) continue
    offsets[i] = Buffer.byteLength(out, 'latin1')
    out += `${i} 0 obj\n${objects[i]}\nendobj\n`
  }
  const xrefStart = Buffer.byteLength(out, 'latin1')
  const maxObj = objects.length
  out += `xref\n0 ${maxObj}\n0000000000 65535 f \n`
  for (let i = 1; i < maxObj; i++) {
    const offset = offsets[i] ?? 0
    out += `${String(offset).padStart(10, '0')} 00000 n \n`
  }
  out += `trailer\n<< /Size ${maxObj} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`
  return new Uint8Array(Buffer.from(out, 'latin1'))
}

export function buildPdf(blocks: Block[], meta: DocMeta) {
  return renderPdf(blocks, meta)
}

/** Écrit un .docx dans le système de fichiers. */
export function writeDocxFile(path: string, data: Uint8Array, fs: typeof import('node:fs')) {
  fs.writeFileSync(path, data)
}

/** Convertit un Blob (écrivains de l'application) en tampon Node. */
export async function blobToBuffer(blob: Blob) {
  return Buffer.from(await blob.arrayBuffer())
}

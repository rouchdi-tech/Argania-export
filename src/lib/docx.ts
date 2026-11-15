/**
 * Minimal WordprocessingML writer: real .docx files (title, headings,
 * paragraphs, bullets, tables with borders, callouts), no dependency.
 * Used for the L1 regulatory sheet and the L3 customs prep file.
 * Every document carries a repeating header (operation + "données
 * estimatives") and a paginated footer.
 */
import { escapeXml, utf8, zipEntries, type ZipEntry } from './office'

export type DocBlock =
  | { type: 'title'; text: string }
  | { type: 'subtitle'; text: string }
  | { type: 'heading'; text: string }
  | { type: 'paragraph'; text: string; bold?: boolean; small?: boolean }
  | { type: 'bullets'; items: string[] }
  | { type: 'table'; header: string[]; rows: string[][]; widths?: number[] }
  | { type: 'callout'; text: string }
  | { type: 'spacer' }

export type DocxMeta = {
  /** Identifiant d'opération repris dans l'en-tête, ex. EXP-2026-014. */
  operationId: string
  /** Mention affichée à droite de l'en-tête. */
  mention?: string
  /** Texte de gauche du pied de page. */
  footerLeft?: string
}

const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
const W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'
const R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
const SMALL_GREY = '<w:rPr><w:sz w:val="16"/><w:color w:val="8A8A94"/></w:rPr>'

const paragraph = (text: string, style = 'Normal', bold = false) => {
  const runs = text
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

const callout = (text: string) =>
  `<w:p><w:pPr><w:pStyle w:val="Note"/><w:pBdr><w:left w:val="single" w:sz="18" w:space="8" w:color="5B14F5"/></w:pBdr></w:pPr><w:r><w:t xml:space="preserve">${escapeXml(text)}</w:t></w:r></w:p>`

const TOTAL_WIDTH = 9400

function table(header: string[], rows: string[][], widths?: number[]) {
  const base = widths && widths.length === header.length ? widths : header.map(() => 1)
  const sum = base.reduce((s, w) => s + w, 0) || 1
  const cols = base.map((w) => Math.max(480, Math.round((w / sum) * TOTAL_WIDTH)))

  const cell = (value: string, width: number, isHeader: boolean) => {
    const shading = isHeader ? '<w:shd w:val="clear" w:color="auto" w:fill="EFEAF9"/>' : ''
    const lines = String(value ?? '').split('\n')
    const body = lines.map((line) => paragraph(line, 'TableCell', isHeader)).join('')
    return `<w:tc><w:tcPr><w:tcW w:w="${width}" w:type="dxa"/>${shading}</w:tcPr>${body || paragraph('', 'TableCell')}</w:tc>`
  }

  const row = (cells: string[], isHeader = false) =>
    `<w:tr>${isHeader ? '<w:trPr><w:tblHeader/></w:trPr>' : ''}${header
      .map((_h, i) => cell(cells[i] ?? '', cols[i] ?? cols[0], isHeader))
      .join('')}</w:tr>`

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
${row(header, true)}
${rows.map((r) => row(r)).join('')}
</w:tbl>${spacer}`
}

function body(blocks: DocBlock[]) {
  return blocks
    .map((block) => {
      switch (block.type) {
        case 'title':
          return paragraph(block.text, 'Title')
        case 'subtitle':
          return paragraph(block.text, 'Subtitle')
        case 'heading':
          return paragraph(block.text, 'Heading1')
        case 'paragraph':
          return paragraph(block.text, block.small ? 'Small' : 'Normal', block.bold)
        case 'bullets':
          return block.items.map(bullet).join('')
        case 'table':
          return table(block.header, block.rows, block.widths)
        case 'callout':
          return callout(block.text) + spacer
        case 'spacer':
          return spacer
      }
    })
    .join('')
}

/** Champ Word (PAGE, NUMPAGES…) avec une valeur mise en cache pour l'aperçu. */
const field = (instruction: string, cached: string) =>
  `<w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> ${instruction} </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r><w:r>${SMALL_GREY}<w:t>${cached}</w:t></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r>`

function headerXml(meta: DocxMeta) {
  const mention = meta.mention ?? 'DONNÉES ESTIMATIVES'
  return `${HEAD}
<w:hdr xmlns:w="${W}" xmlns:r="${R}">
<w:p><w:pPr><w:tabs><w:tab w:val="right" w:pos="${TOTAL_WIDTH}"/></w:tabs><w:pBdr><w:bottom w:val="single" w:sz="4" w:space="4" w:color="D5D5DC"/></w:pBdr><w:spacing w:before="0" w:after="60"/></w:pPr>
<w:r>${SMALL_GREY}<w:t xml:space="preserve">${escapeXml(meta.operationId)} — chaîne import-export</w:t></w:r>
<w:r>${SMALL_GREY}<w:tab/></w:r>
<w:r><w:rPr><w:b/><w:sz w:val="16"/><w:color w:val="4207C4"/></w:rPr><w:t xml:space="preserve">${escapeXml(mention)}</w:t></w:r>
</w:p>
</w:hdr>`
}

function footerXml(meta: DocxMeta) {
  return `${HEAD}
<w:ftr xmlns:w="${W}" xmlns:r="${R}">
<w:p><w:pPr><w:tabs><w:tab w:val="right" w:pos="${TOTAL_WIDTH}"/></w:tabs><w:pBdr><w:top w:val="single" w:sz="4" w:space="4" w:color="D5D5DC"/></w:pBdr><w:spacing w:before="60" w:after="0"/></w:pPr>
<w:r>${SMALL_GREY}<w:t xml:space="preserve">${escapeXml(meta.footerLeft ?? 'Chaîne IA import-export — Argania Cosmétique · document préparatoire')}</w:t></w:r>
<w:r>${SMALL_GREY}<w:tab/><w:t xml:space="preserve">Page </w:t></w:r>
${field('PAGE', '1')}
<w:r>${SMALL_GREY}<w:t xml:space="preserve"> sur </w:t></w:r>
${field('NUMPAGES', '1')}
</w:p>
</w:ftr>`
}

const STYLES = `${HEAD}
<w:styles xmlns:w="${W}">
<w:docDefaults>
<w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/><w:sz w:val="21"/><w:szCs w:val="21"/><w:color w:val="0B0B0C"/></w:rPr></w:rPrDefault>
<w:pPrDefault><w:pPr><w:spacing w:after="120" w:line="276" w:lineRule="auto"/></w:pPr></w:pPrDefault>
</w:docDefaults>
<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>
<w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/><w:basedOn w:val="Normal"/><w:pPr><w:spacing w:after="80"/></w:pPr><w:rPr><w:rFonts w:ascii="Calibri Light" w:hAnsi="Calibri Light"/><w:sz w:val="40"/><w:color w:val="0B0B0C"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Subtitle"><w:name w:val="Subtitle"/><w:basedOn w:val="Normal"/><w:pPr><w:spacing w:after="240"/></w:pPr><w:rPr><w:sz w:val="20"/><w:color w:val="5C5C66"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="280" w:after="120"/><w:outlineLvl w:val="0"/></w:pPr><w:rPr><w:b/><w:sz w:val="28"/><w:color w:val="4207C4"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Small"><w:name w:val="Small"/><w:basedOn w:val="Normal"/><w:rPr><w:sz w:val="17"/><w:color w:val="5C5C66"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="TableCell"><w:name w:val="Table Cell"/><w:basedOn w:val="Normal"/><w:pPr><w:spacing w:before="40" w:after="40" w:line="240" w:lineRule="auto"/></w:pPr><w:rPr><w:sz w:val="16"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Bullet"><w:name w:val="Bullet"/><w:basedOn w:val="Normal"/><w:pPr><w:spacing w:after="60"/><w:ind w:left="340" w:hanging="340"/></w:pPr></w:style>
<w:style w:type="paragraph" w:styleId="Note"><w:name w:val="Note"/><w:basedOn w:val="Normal"/><w:pPr><w:spacing w:before="120" w:after="200"/><w:ind w:left="200" w:right="120"/></w:pPr><w:rPr><w:sz w:val="18"/><w:color w:val="26262B"/><w:i/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Spacer"><w:name w:val="Spacer"/><w:basedOn w:val="Normal"/><w:pPr><w:spacing w:after="0" w:line="240" w:lineRule="auto"/></w:pPr></w:style>
</w:styles>`

export function buildDocx(blocks: DocBlock[], meta: DocxMeta = { operationId: 'Opération' }) {
  const title = blocks.find((b) => b.type === 'title')
  const documentTitle = title && title.type === 'title' ? title.text : 'Livrable'
  const now = new Date().toISOString().slice(0, 19) + 'Z'

  const files: ZipEntry[] = [
    {
      name: '[Content_Types].xml',
      data: utf8(`${HEAD}
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
<Default Extension="xml" ContentType="application/xml"/>
<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
<Override PartName="/word/header1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/>
<Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/>
<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>
</Types>`),
    },
    {
      name: '_rels/.rels',
      data: utf8(`${HEAD}
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>
</Relationships>`),
    },
    {
      name: 'docProps/core.xml',
      data: utf8(`${HEAD}
<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
<dc:title>${escapeXml(documentTitle)}</dc:title>
<dc:subject>${escapeXml(meta.operationId)}</dc:subject>
<dc:creator>Chaîne IA import-export — Argania Cosmétique</dc:creator>
<cp:lastModifiedBy>Workflow L1/L3</cp:lastModifiedBy>
<dcterms:created xsi:type="dcterms:W3CDTF">${now}</dcterms:created>
<dcterms:modified xsi:type="dcterms:W3CDTF">${now}</dcterms:modified>
</cp:coreProperties>`),
    },
    {
      name: 'word/_rels/document.xml.rels',
      data: utf8(`${HEAD}
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/header" Target="header1.xml"/>
<Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer1.xml"/>
</Relationships>`),
    },
    { name: 'word/styles.xml', data: utf8(STYLES) },
    { name: 'word/header1.xml', data: utf8(headerXml(meta)) },
    { name: 'word/footer1.xml', data: utf8(footerXml(meta)) },
    {
      name: 'word/document.xml',
      data: utf8(`${HEAD}
<w:document xmlns:w="${W}" xmlns:r="${R}">
<w:body>
${body(blocks)}
<w:sectPr>
<w:headerReference w:type="default" r:id="rId2"/>
<w:footerReference w:type="default" r:id="rId3"/>
<w:pgSz w:w="11906" w:h="16838"/>
<w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="708" w:footer="708" w:gutter="0"/>
</w:sectPr>
</w:body>
</w:document>`),
    },
  ]

  return new Blob([zipEntries(files)], {
    type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  })
}

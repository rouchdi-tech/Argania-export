/**
 * Minimal SpreadsheetML writer: produces a real, Excel-openable .xlsx
 * (stored ZIP entries, inline strings, bold header row, column widths).
 * No dependency, so the deliverables can be generated in the browser.
 */
import { escapeXml, utf8, zipEntries, type ZipEntry } from './office.ts'

export type Cell = string | number | null
export type SheetSpec = {
  name: string
  header: string[]
  rows: Cell[][]
  widths?: number[]
}

const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'

function colLetter(index: number) {
  let s = ''
  let n = index + 1
  while (n > 0) {
    const r = (n - 1) % 26
    s = String.fromCharCode(65 + r) + s
    n = Math.floor((n - 1) / 26)
  }
  return s
}

function sheetXml(sheet: SheetSpec) {
  const widths = sheet.widths?.length === sheet.header.length ? sheet.widths : sheet.header.map(() => 22)
  const cols = `<cols>${widths
    .map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${Math.max(8, w)}" customWidth="1"/>`)
    .join('')}</cols>`

  const row = (cells: Cell[], r: number, bold: boolean) => {
    const body = cells
      .map((cell, c) => {
        const ref = `${colLetter(c)}${r}`
        const style = bold ? ' s="1"' : ''
        if (cell === null || cell === '') return ''
        if (typeof cell === 'number' && Number.isFinite(cell)) return `<c r="${ref}"${style}><v>${cell}</v></c>`
        return `<c r="${ref}"${style} t="inlineStr"><is><t xml:space="preserve">${escapeXml(String(cell))}</t></is></c>`
      })
      .join('')
    return `<row r="${r}">${body}</row>`
  }

  const rows = [row(sheet.header, 1, true), ...sheet.rows.map((cells, i) => row(cells, i + 2, false))].join('')
  const last = colLetter(Math.max(0, sheet.header.length - 1)) + (sheet.rows.length + 1)

  return `${HEAD}
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<dimension ref="A1:${last}"/>
<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>
<sheetFormatPr defaultRowHeight="15"/>
${cols}
<sheetData>${rows}</sheetData>
</worksheet>`
}

const STYLES = `${HEAD}
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts>
<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>
<borders count="1"><border/></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
</styleSheet>`

function safeName(name: string, index: number) {
  const clean = name.replace(/[\\/?*[\]:]/g, ' ').slice(0, 28).trim()
  return clean || `Feuille${index + 1}`
}

export function buildXlsx(sheets: SheetSpec[]) {
  const files: ZipEntry[] = []

  const names = sheets.map((sheet, i) => safeName(sheet.name, i))
  const workbookSheets = names
    .map((n, i) => `<sheet name="${escapeXml(n)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`)
    .join('')

  files.push({
    name: '[Content_Types].xml',
    data: utf8(`${HEAD}
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
<Default Extension="xml" ContentType="application/xml"/>
<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
${names
  .map(
    (_n, i) =>
      `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`,
  )
  .join('')}
</Types>`),
  })

  files.push({
    name: '_rels/.rels',
    data: utf8(`${HEAD}
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`),
  })

  files.push({
    name: 'xl/workbook.xml',
    data: utf8(`${HEAD}
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
<sheets>${workbookSheets}</sheets>
</workbook>`),
  })

  files.push({
    name: 'xl/_rels/workbook.xml.rels',
    data: utf8(`${HEAD}
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
${names
  .map(
    (_n, i) =>
      `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`,
  )
  .join('')}
<Relationship Id="rId${names.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`),
  })

  files.push({ name: 'xl/styles.xml', data: utf8(STYLES) })

  sheets.forEach((sheet, i) => {
    files.push({ name: `xl/worksheets/sheet${i + 1}.xml`, data: utf8(sheetXml(sheet)) })
  })

  return new Blob([zipEntries(files)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
}

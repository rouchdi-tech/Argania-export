import { buildDocx, type DocBlock, type DocxMeta } from './docx'
import type { SheetSpec } from './xlsx'
import { buildXlsx } from './xlsx'

/** Trigger a browser download for a generated file. */
export function saveBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 4000)
}

export function saveXlsx(filename: string, sheets: SheetSpec[]) {
  saveBlob(buildXlsx(sheets), filename)
}

export function saveDocx(filename: string, blocks: DocBlock[], meta?: DocxMeta) {
  saveBlob(buildDocx(blocks, meta), filename)
}

const cellText = (value: string | number | null | undefined) => (value === null || value === undefined ? '' : String(value))

/** CSV lisible par Excel FR : BOM UTF-8 + point-virgule, guillemets échappés. */
export function saveCsv(filename: string, header: string[], rows: (string | number | null)[][]) {
  const quote = (v: string) => (/[";\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v)
  const content = [header.map((h) => quote(h)).join(';'), ...rows.map((r) => r.map((c) => quote(cellText(c))).join(';'))].join('\r\n')
  saveBlob(new Blob([`\uFEFF${content}`], { type: 'text/csv;charset=utf-8' }), filename)
}

export function saveJson(filename: string, data: unknown) {
  saveBlob(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json;charset=utf-8' }), filename)
}

export function saveMarkdown(filename: string, text: string) {
  saveBlob(new Blob([text], { type: 'text/markdown;charset=utf-8' }), filename)
}

export const fileStem = (operationId: string, step: string, scenario: string) =>
  `${operationId}_${step}_${scenario === 'nominal' ? 'nominal' : 'perturbe'}`.replace(/[^\w.-]+/g, '-')

import { isValidElement, type ReactNode } from 'react'

// Visible text of a rendered cell. Form controls report their selected value.
export function nodeText(node: ReactNode): string {
  if (node === null || node === undefined || typeof node === 'boolean') return ''
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(nodeText).join('')
  if (!isValidElement(node)) return ''
  const props = node.props as { children?: ReactNode; value?: unknown }
  if (node.type === 'select' || node.type === 'input' || node.type === 'textarea') return String(props.value ?? '')
  if (node.type === 'button') return ''
  if (props.children === undefined) return typeof props.value === 'string' ? props.value : ''
  const block = node.type === 'small' || node.type === 'div'
  return (block ? ' ' : '') + nodeText(props.children)
}

const numeric = (value: string) => { const clean = value.replace(/[₹,%\s]/g, ''); return clean !== '' && Number.isFinite(Number(clean)) ? Number(clean) : null }

export function compareCells(a: string, b: string) {
  const x = numeric(a), y = numeric(b)
  if (x !== null && y !== null) return x - y
  return a.localeCompare(b, 'en-IN', { numeric: true, sensitivity: 'base' })
}

// Quote every cell and neutralise spreadsheet formulas typed into records.
export function csvCell(value: string) {
  const safe = /^[=+\-@\t\r]/.test(value) && numeric(value) === null ? `'${value}` : value
  return `"${safe.replaceAll('"', '""')}"`
}

export const escapeHtml = (value: string) => value.replace(/[&<>"]/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[char] as string)

import { Children, Fragment, isValidElement, useEffect, useState, type ReactElement, type ReactNode } from 'react'
import { csvCell, escapeHtml, compareCells, nodeText } from './tableUtils'

// Drop-in replacement for <table>: pass the same <thead>/<tbody>/<tfoot> children and
// get search, sort, pagination, column visibility, CSV export and print / save as PDF.
type El = ReactElement<{ children?: ReactNode; colSpan?: number; className?: string }>

function elements(node: ReactNode): El[] {
  return Children.toArray(node).flatMap(child => !isValidElement(child) ? [] : child.type === Fragment ? elements((child as El).props.children) : [child as El])
}

function readView(name: string): { size: number; hidden: number[] } {
  try {
    const saved = JSON.parse(localStorage.getItem(`ds-table:${name}`) || '{}')
    return { size: [10, 25, 50, 100].includes(saved.size) ? saved.size : 10, hidden: Array.isArray(saved.hidden) ? saved.hidden : [] }
  } catch { return { size: 10, hidden: [] } }
}

export default function DataTable({ name = 'register', searchable = true, children }: { name?: string; searchable?: boolean; children: ReactNode }) {
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<{ col: number; dir: 1 | -1 } | null>(null)
  const [page, setPage] = useState(1)
  const [size, setSize] = useState<number>(() => readView(name).size)
  const [hidden, setHidden] = useState<number[]>(() => readView(name).hidden)
  const [selected, setSelected] = useState<string[]>([])
  useEffect(() => { try { localStorage.setItem(`ds-table:${name}`, JSON.stringify({ size, hidden })) } catch { /* storage unavailable */ } }, [name, size, hidden])

  const parts = elements(children)
  const headRow = elements(parts.find(part => part.type === 'thead')?.props.children)[0]
  const headers = elements(headRow?.props.children)
  const labels = headers.map(cell => nodeText(cell).trim())
  const bodyRows = elements(parts.find(part => part.type === 'tbody')?.props.children)
  const foot = parts.find(part => part.type === 'tfoot')
  const isPlaceholder = (row: El) => { const cells = elements(row.props.children); return cells.length === 1 && Number(cells[0].props.colSpan) > 1 }
  const placeholder = bodyRows.find(isPlaceholder)
  const data = bodyRows.filter(row => !isPlaceholder(row)).map(row => ({ row, cells: elements(row.props.children), text: elements(row.props.children).map(cell => nodeText(cell).trim()) }))

  const term = query.trim().toLowerCase()
  let matched = term ? data.filter(item => item.text.join(' ').toLowerCase().includes(term)) : data
  if (sort) matched = [...matched].sort((a, b) => compareCells(a.text[sort.col] || '', b.text[sort.col] || '') * sort.dir)
  const pages = Math.max(1, Math.ceil(matched.length / size))
  const current = Math.min(page, pages)
  const visible = matched.slice((current - 1) * size, current * size)

  const keyOf = (item: { row: El }) => String(item.row.key)
  const chosen = matched.filter(item => selected.includes(keyOf(item)))
  const output = chosen.length ? chosen : matched
  const allVisible = visible.length > 0 && visible.every(item => selected.includes(keyOf(item)))
  const toggle = (keys: string[], on: boolean) => setSelected(value => on ? [...new Set([...value, ...keys])] : value.filter(key => !keys.includes(key)))

  const shown = (index: number) => !hidden.includes(index)
  const exportColumns = labels.map((label, index) => ({ label, index })).filter(column => column.label && !/^actions?$/i.test(column.label) && shown(column.index))

  const downloadCsv = () => {
    const lines = [exportColumns.map(column => csvCell(column.label)).join(','), ...output.map(item => exportColumns.map(column => csvCell(item.text[column.index] || '')).join(','))]
    const url = URL.createObjectURL(new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url
    link.download = `${name}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }
  const print = () => {
    const popup = window.open('', '_blank')
    if (!popup) return
    const head = exportColumns.map(column => `<th>${escapeHtml(column.label)}</th>`).join('')
    const body = output.map(item => `<tr>${exportColumns.map(column => `<td>${escapeHtml(item.text[column.index] || '')}</td>`).join('')}</tr>`).join('')
    popup.document.write(`<!doctype html><title>${escapeHtml(name)}</title><style>body{font:12px system-ui,sans-serif;padding:24px}table{width:100%;border-collapse:collapse}th,td{border:1px solid #d0d5dd;padding:6px 8px;text-align:left}</style><h2>${escapeHtml(name.replaceAll('-', ' '))}</h2><table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>`)
    popup.document.close()
    popup.focus()
    popup.print()
  }

  const pick = (cells: El[]) => cells.filter((_, index) => shown(index))

  return <div className="ds-table">
    <div className="ds-table-tools">
      {searchable && <input type="search" aria-label="Search records" placeholder="Search records…" value={query} onChange={event => { setQuery(event.target.value); setPage(1) }} />}
      <details className="ds-columns"><summary>Columns</summary><div>
        {labels.map((label, index) => label && <label key={index}><input type="checkbox" checked={shown(index)} onChange={() => setHidden(value => value.includes(index) ? value.filter(item => item !== index) : [...value, index])} />{label}</label>)}
      </div></details>
      <button type="button" onClick={downloadCsv} disabled={!matched.length}>{chosen.length ? `Export ${chosen.length} selected` : 'Export CSV'}</button>
      <button type="button" onClick={print} disabled={!matched.length}>Print / PDF</button>
    </div>
    <div className="ds-table-scroll">
      <table>
        <thead><tr><th className="ds-check"><input type="checkbox" aria-label="Select all rows on this page" checked={allVisible} onChange={() => toggle(visible.map(keyOf), !allVisible)} /></th>{headers.map((cell, index) => shown(index) && <th key={index} aria-sort={sort?.col === index ? (sort.dir === 1 ? 'ascending' : 'descending') : undefined}>
          {labels[index] && !/^actions?$/i.test(labels[index])
            ? <button type="button" onClick={() => setSort(value => value?.col === index ? { col: index, dir: value.dir === 1 ? -1 : 1 } : { col: index, dir: 1 })}>{cell.props.children}{sort?.col === index ? (sort.dir === 1 ? ' ↑' : ' ↓') : ''}</button>
            : cell.props.children}
        </th>)}</tr></thead>
        <tbody>
          {visible.map(item => <tr key={item.row.key} className={item.row.props.className}><td className="ds-check"><input type="checkbox" aria-label={`Select ${item.text[0] || 'row'}`} checked={selected.includes(keyOf(item))} onChange={event => toggle([keyOf(item)], event.target.checked)} /></td>{pick(item.cells)}</tr>)}
          {!visible.length && (term && data.length ? <tr><td colSpan={headers.length + 1}>No records match your search.</td></tr> : <tr><td colSpan={headers.length + 1}>{placeholder ? nodeText(placeholder) : 'No records yet.'}</td></tr>)}
        </tbody>
        {foot && <tfoot>{elements(foot.props.children).map(row => <tr key={row.key}><td />{elements(row.props.children)}</tr>)}</tfoot>}
      </table>
    </div>
    <div className="ds-table-pager">
      <span>{matched.length ? `${(current - 1) * size + 1}–${Math.min(current * size, matched.length)} of ${matched.length}` : '0 records'}</span>
      <label>Per page<select value={size} onChange={event => { setSize(Number(event.target.value)); setPage(1) }}>{[10, 25, 50, 100].map(value => <option key={value}>{value}</option>)}</select></label>
      <button type="button" disabled={current <= 1} onClick={() => setPage(current - 1)}>Previous</button>
      <button type="button" disabled={current >= pages} onClick={() => setPage(current + 1)}>Next</button>
    </div>
  </div>
}

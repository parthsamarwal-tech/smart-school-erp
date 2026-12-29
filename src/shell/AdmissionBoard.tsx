import { useState } from 'react'

type Row = Record<string, any>
type Props = { rows: Row[]; statuses: string[]; transitions: Record<string, string[]>; canMove: boolean; busy: boolean; onMove: (id: string, status: string) => void }

const title = (value: string) => value.charAt(0).toUpperCase() + value.slice(1)

// Status board over the same records and transition rules as the enquiry table.
export default function AdmissionBoard({ rows, statuses, transitions, canMove, busy, onMove }: Props) {
  const [dragging, setDragging] = useState('')
  const targets = (row?: Row) => row && canMove && !busy && !row.converted_student_id ? transitions[row.status || 'new'] || [] : []
  const allowed = targets(rows.find(row => row.id === dragging))

  const move = (row: Row, status: string) => {
    if (!targets(row).includes(status)) return
    if ((status === 'rejected' || status === 'withdrawn') && !window.confirm(`Mark ${row.student_name} as ${status}? This cannot be moved back.`)) return
    onMove(row.id, status)
  }

  return <div className="ds-board">
    {statuses.map(status => {
      const cards = rows.filter(row => (row.status || 'new') === status)
      return <section key={status} aria-label={title(status)} className={allowed.includes(status) ? 'ds-column droppable' : 'ds-column'}
        onDragOver={event => { if (allowed.includes(status)) event.preventDefault() }}
        onDrop={event => { event.preventDefault(); const row = rows.find(item => item.id === dragging); setDragging(''); if (row) move(row, status) }}>
        <h5>{title(status)}<span>{cards.length}</span></h5>
        {cards.map(row => <article key={row.id} draggable={targets(row).length > 0} onDragStart={event => { event.dataTransfer.setData('text/plain', row.id); setDragging(row.id) }} onDragEnd={() => setDragging('')}>
          <b>{row.student_name}</b>
          <small>{row.enquiry_no || '—'} · {row.applying_class || 'Class not set'}</small>
          <small>{row.guardian_name || 'Guardian not added'}{row.phone && <> · <a href={`tel:${row.phone}`}>{row.phone}</a></>}</small>
          {targets(row).length > 0 && <select aria-label={`Move ${row.student_name}`} value="" onChange={event => move(row, event.target.value)}>
            <option value="">Move to…</option>
            {targets(row).map(target => <option key={target} value={target}>{title(target)}</option>)}
          </select>}
        </article>)}
        {!cards.length && <p>No enquiries</p>}
      </section>
    })}
  </div>
}

import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { createClient } from '@supabase/supabase-js'
import DataTable from './shell/DataTable'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined
const db = url && key ? createClient(url, key) : null
type Row = Record<string, any>
const statuses = ['new', 'assigned', 'in_progress', 'waiting_for_parent', 'resolved', 'closed', 'reopened']
const priorities = ['low', 'normal', 'high', 'urgent']

export default function ParentQueries({ mode, email, schoolId = '' }: { mode: 'parent' | 'staff'; email: string; schoolId?: string }) {
  const [parents, setParents] = useState<Row[]>([])
  const [students, setStudents] = useState<Row[]>([])
  const [queries, setQueries] = useState<Row[]>([])
  const [draft, setDraft] = useState({ parent_id: '', student_id: '', subject: '', description: '', priority: 'normal' })
  const [filter, setFilter] = useState('all')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [responseDraft, setResponseDraft] = useState<Record<string, string>>({})

  const load = useCallback(async () => {
    if (!db) { setError('Supabase configuration is missing.'); return }
    setError('')
    if (mode === 'parent') {
      const { data: parentRows, error: parentError } = await db.from('parents').select('id,school_id,full_name,email').ilike('email', email)
      if (parentError) { setError(parentError.message); return }
      const parentIds = (parentRows || []).map(x => x.id)
      setParents(parentRows || [])
      if (!parentIds.length) { setQueries([]); setStudents([]); return }
      const { data: links, error: linkError } = await db.from('student_guardians').select('student_id,parent_id').in('parent_id', parentIds)
      if (linkError) { setError(linkError.message); return }
      const studentIds = [...new Set((links || []).map(x => x.student_id))]
      const { data: childRows, error: childError } = studentIds.length
        ? await db.from('students').select('id,admission_no,first_name,last_name,school_id').in('id', studentIds).is('deleted_at', null)
        : { data: [], error: null }
      if (childError) { setError(childError.message); return }
      setStudents(childRows || [])
      const { data: queryRows, error: queryError } = await db.from('parent_queries').select('*').in('parent_id', parentIds).order('created_at', { ascending: false })
      if (queryError) setError(queryError.message)
      else setQueries(queryRows || [])
      if (!draft.parent_id && parentRows?.[0]) setDraft(d => ({ ...d, parent_id: parentRows[0].id }))
      return
    }
    if (!schoolId) return
    const { data: queryRows, error: queryError } = await db.from('parent_queries').select('*').eq('school_id', schoolId).order('created_at', { ascending: false })
    if (queryError) { setError(queryError.message); return }
    const rows = queryRows || []
    const parentIds = [...new Set(rows.map(x => x.parent_id).filter(Boolean))]
    const studentIds = [...new Set(rows.map(x => x.student_id).filter(Boolean))]
    const [p, s] = await Promise.all([
      parentIds.length ? db.from('parents').select('id,full_name,email').in('id', parentIds) : Promise.resolve({ data: [], error: null }),
      studentIds.length ? db.from('students').select('id,first_name,last_name,admission_no').in('id', studentIds) : Promise.resolve({ data: [], error: null })
    ])
    if (p.error || s.error) { setError(p.error?.message || s.error?.message || 'Could not load query contacts.'); return }
    setParents(p.data || [])
    setStudents(s.data || [])
    setQueries(rows)
  }, [mode, email, schoolId, draft.parent_id])

  useEffect(() => { void load() }, [load])

  const createQuery = async (event: FormEvent) => {
    event.preventDefault()
    if (!db || !draft.parent_id || !draft.subject.trim() || !draft.description.trim()) return
    const parent = parents.find(x => x.id === draft.parent_id)
    if (!parent) { setError('Parent account could not be verified.'); return }
    if (draft.student_id && !students.some(x => x.id === draft.student_id)) { setError('Selected student is not linked to this parent.'); return }
    setBusy(true); setError('')
    const { error: saveError } = await db.from('parent_queries').insert({
      school_id: parent.school_id,
      parent_id: parent.id,
      student_id: draft.student_id || null,
      subject: draft.subject.trim(),
      description: draft.description.trim(),
      priority: draft.priority,
      status: 'new'
    })
    if (saveError) setError(saveError.message)
    else { setNotice('Your query has been submitted to the school.'); setDraft(d => ({ ...d, student_id: '', subject: '', description: '', priority: 'normal' })); await load() }
    setBusy(false)
  }

  const updateStatus = async (id: string, status: string) => {
    if (!db || !statuses.includes(status)) return
    setBusy(true); setError('')
    const { error: updateError } = await db.from('parent_queries').update({ status }).eq('id', id).eq('school_id', schoolId)
    if (updateError) setError(updateError.message)
    else { setNotice('Query status updated.'); await load() }
    setBusy(false)
  }

  const saveResponse = async (id: string) => {
    if (!db || mode !== 'staff') return
    const response = (responseDraft[id] ?? queries.find(q => q.id === id)?.staff_response ?? '').trim()
    if (!response) { setError('Enter a response before saving.'); return }
    setBusy(true); setError(''); setNotice('')
    const { data: auth } = await db.auth.getUser()
    const { error: saveError } = await db.from('parent_queries').update({ staff_response: response, responded_at: new Date().toISOString(), responded_by: auth.user?.id ?? null }).eq('id', id).eq('school_id', schoolId)
    if (saveError) setError(saveError.message)
    else { setNotice('School response saved and visible in the parent portal.'); await load() }
    setBusy(false)
  }

  const visible = queries.filter(q => filter === 'all' || q.status === filter)
  const parentName = (id: string) => parents.find(x => x.id === id)?.full_name || 'Parent'
  const studentName = (id: string) => { const s = students.find(x => x.id === id); return s ? [s.first_name, s.last_name].filter(Boolean).join(' ') + (s.admission_no ? ' · ' + s.admission_no : '') : 'General query' }

  return <section className="panel">
    <div className="panel-head"><div><h3>{mode === 'parent' ? 'My support queries' : 'Parent query management'}</h3><p className="muted">{mode === 'parent' ? 'Raise a request and track the school response.' : 'Review, prioritize and update parent support requests.'}</p></div>
      <label>Filter <select value={filter} onChange={e => setFilter(e.target.value)}><option value="all">All statuses</option>{statuses.map(s => <option key={s} value={s}>{s.replaceAll('_', ' ')}</option>)}</select></label>
    </div>
    {error && <p className="error">{error}</p>}{notice && <p className="notice">{notice}</p>}
    {mode === 'parent' && <form className="form-grid" onSubmit={createQuery}>
      {parents.length > 1 && <label>Parent account<select value={draft.parent_id} onChange={e => setDraft({ ...draft, parent_id: e.target.value })}>{parents.map(p => <option key={p.id} value={p.id}>{p.full_name}</option>)}</select></label>}
      <label>Related student<select value={draft.student_id} onChange={e => setDraft({ ...draft, student_id: e.target.value })}><option value="">General school query</option>{students.filter(s => parents.some(p => p.id === draft.parent_id && p.school_id === s.school_id)).map(s => <option key={s.id} value={s.id}>{s.first_name} {s.last_name || ''} · {s.admission_no}</option>)}</select></label>
      <label>Priority<select value={draft.priority} onChange={e => setDraft({ ...draft, priority: e.target.value })}>{priorities.map(p => <option key={p} value={p}>{p}</option>)}</select></label>
      <label>Subject<input required maxLength={160} value={draft.subject} onChange={e => setDraft({ ...draft, subject: e.target.value })} placeholder="What do you need help with?"/></label>
      <label>Description<textarea required rows={3} maxLength={4000} value={draft.description} onChange={e => setDraft({ ...draft, description: e.target.value })} placeholder="Describe your request"/></label>
      <button className="primary" disabled={busy || !parents.length}>{busy ? 'Submitting…' : 'Submit query'}</button>
    </form>}
    <div className="table-wrap"><DataTable name="parent-queries"><thead><tr><th>Created</th>{mode === 'staff' && <th>Parent</th>}<th>Student</th><th>Subject</th><th>Priority</th><th>Status</th><th>School response</th></tr></thead><tbody>
      {visible.map(q => <tr key={q.id}><td>{q.created_at ? new Date(q.created_at).toLocaleDateString() : '—'}</td>{mode === 'staff' && <td>{parentName(q.parent_id)}</td>}<td>{studentName(q.student_id)}</td><td><strong>{q.subject}</strong><div className="muted">{q.description}</div></td><td>{q.priority}</td><td>{mode === 'staff' ? <select disabled={busy} value={q.status} onChange={e => void updateStatus(q.id, e.target.value)}>{statuses.map(s => <option key={s} value={s}>{s.replaceAll('_', ' ')}</option>)}</select> : <span className="status">{String(q.status).replaceAll('_', ' ')}</span>}</td><td>{mode === 'staff' ? <><textarea rows={2} maxLength={4000} value={responseDraft[q.id] ?? q.staff_response ?? ''} onChange={e => setResponseDraft(d => ({ ...d, [q.id]: e.target.value }))} placeholder="Write response to parent"/><button type="button" className="secondary" disabled={busy} onClick={() => void saveResponse(q.id)}>Save response</button></> : <><div>{q.staff_response || 'Awaiting school response'}</div>{q.responded_at && <small className="muted">Responded {new Date(q.responded_at).toLocaleString()}</small>}</>}</td></tr>)}
    </tbody></DataTable></div>
    {!visible.length && <p className="empty">{mode === 'parent' ? 'No support queries yet. Submit a query above when you need help.' : 'No parent queries match this filter.'}</p>}
  </section>
}

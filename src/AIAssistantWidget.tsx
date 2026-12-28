import { useEffect, useMemo, useRef, useState } from 'react'

type ChatMessage = { role: 'user' | 'assistant'; content: string }
type WriteAction = 'create_student' | 'mark_attendance' | 'create_homework'
type Preview = { write_action: WriteAction; school_id: string; data: Record<string, unknown> }

const endpoint = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/smart-school-ai`


function renderAssistantText(raw: string) {
  const normalized = raw.replace(/\\\*\\\*/g, '**').replace(/\\\*/g, '*').replace(/\\x60/g, '\x60').replace(/\r\n/g, '\n')
  const lines = normalized.split('\n')
  return <div className="ai-rich-text">{lines.map((line, index) => {
    const trimmed = line.trim()
    if (!trimmed) return <div key={index} className="ai-rich-spacer" />
    const bullet = /^(?:\*|•|-)\s+/.test(trimmed)
    const content = bullet ? trimmed.replace(/^(?:\*|•|-)\s+/, '') : line
    const parts = content.split(/(\*\*.*?\*\*|\x60[^\x60]*\x60)/g)
    return <div key={index} className={bullet ? 'ai-rich-bullet' : undefined}>{bullet ? '• ' : ''}{parts.map((part, partIndex) => {
      if (part.startsWith('**') && part.endsWith('**')) return <strong key={partIndex}>{part.slice(2, -2)}</strong>
      if (part.startsWith('\x60') && part.endsWith('\x60')) return <code key={partIndex}>{part.slice(1, -1)}</code>
      return <span key={partIndex}>{part}</span>
    })}</div>
  })}</div>
}

export default function AIAssistantWidget({ schoolId, parentMode = false }: { schoolId: string; parentMode?: boolean }) {
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [listening, setListening] = useState(false)
  const [speaking, setSpeaking] = useState(false)
  const [input, setInput] = useState('')
  const [error, setError] = useState('')
  const [messages, setMessages] = useState<ChatMessage[]>([
    { role: 'assistant', content: parentMode ? 'Namaste! Main Parent AI hoon. Main aapke linked child ke student details, published results, progress report aur fee details samjha sakta/sakti hoon.' : 'Namaste! Main Smart School ERP AI Assistant hoon. Aap Hindi, English ya Hinglish mein pooch sakte hain.' },
  ])
  const [writeMode, setWriteMode] = useState<WriteAction | ''>('')
  const [preview, setPreview] = useState<Preview | null>(null)
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [studentClass, setStudentClass] = useState('')
  const [studentSection, setStudentSection] = useState('')
  const [attendanceStudent, setAttendanceStudent] = useState('')
  const [attendanceStatus, setAttendanceStatus] = useState('present')
  const [homeworkTitle, setHomeworkTitle] = useState('')
  const [homeworkDescription, setHomeworkDescription] = useState('')
  const [homeworkClass, setHomeworkClass] = useState('')
  const [homeworkDue, setHomeworkDue] = useState('')
  const [classes, setClasses] = useState<any[]>([])
  const [sections, setSections] = useState<any[]>([])
  const [students, setStudents] = useState<any[]>([])
  const messagesContainerRef = useRef<HTMLDivElement>(null)
  const recognitionRef = useRef<any>(null)

  const selectedSections = useMemo(() => sections.filter(section => section.class_id === studentClass), [sections, studentClass])

  useEffect(() => {
    const container = messagesContainerRef.current
    if (container) container.scrollTop = container.scrollHeight
  }, [messages, open, preview, writeMode])
  useEffect(() => () => { recognitionRef.current?.stop?.(); window.speechSynthesis?.cancel() }, [])

  useEffect(() => {
    if (!open || !schoolId || parentMode) return
    let alive = true
    void (async () => {
      const { createClient } = await import('@supabase/supabase-js')
      const client = createClient(import.meta.env.VITE_SUPABASE_URL as string, import.meta.env.VITE_SUPABASE_ANON_KEY as string)
      const [{ data: classRows }, { data: sectionRows }, { data: studentRows }] = await Promise.all([
        client.from('classes').select('id,name').eq('school_id', schoolId).order('sort_order'),
        client.from('sections').select('id,name,class_id,classes!inner(school_id)').eq('classes.school_id', schoolId).order('name'),
        client.from('students').select('id,admission_no,first_name,last_name').eq('school_id', schoolId).is('deleted_at', null).order('first_name'),
      ])
      if (alive) { setClasses(classRows || []); setSections(sectionRows || []); setStudents(studentRows || []) }
    })()
    return () => { alive = false }
  }, [open, schoolId, parentMode])

  const speak = (text: string) => {
    if (!speaking || !('speechSynthesis' in window)) return
    window.speechSynthesis.cancel()
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = /[\u0900-\u097F]/.test(text) ? 'hi-IN' : 'en-IN'
    window.speechSynthesis.speak(utterance)
  }

  const getSession = async () => {
    const { createClient } = await import('@supabase/supabase-js')
    const client = createClient(import.meta.env.VITE_SUPABASE_URL as string, import.meta.env.VITE_SUPABASE_ANON_KEY as string)
    const { data: { session }, error } = await client.auth.getSession()
    if (error || !session?.access_token) throw new Error('Please sign in again to use the AI Assistant.')
    return session
  }

  const sendMessage = async (value?: string, action?: string) => {
    const prompt = (value ?? input).trim()
    if (!prompt || busy) return
    setError(''); setInput('')
    const next: ChatMessage[] = [...messages, { role: 'user', content: prompt }]
    setMessages(next); setBusy(true)
    try {
      const session = await getSession()
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}`, apikey: import.meta.env.VITE_SUPABASE_ANON_KEY as string },
        body: JSON.stringify({ messages: next.slice(-12), school_id: schoolId, ...(action && !parentMode ? { action } : {}) }),
      })
      const payload = await response.json()
      if (!response.ok) throw new Error(payload.error || 'AI Assistant could not respond. Please try again.')
      const answer = String(payload.reply || '')
      setMessages(current => [...current, { role: 'assistant', content: answer }]); speak(answer)
    } catch (err) { setError(err instanceof Error ? err.message : 'Something went wrong.') }
    finally { setBusy(false) }
  }

  const requestWrite = async (action: WriteAction, data: Record<string, unknown>, confirmed = false) => {
    if (parentMode) { setError('Parent AI is read-only. Ask only about your linked child’s profile, published results, progress and fee details.'); return }
    if (!schoolId) { setError('Please select a school workspace first.'); return }
    setBusy(true); setError('')
    try {
      const session = await getSession()
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}`, apikey: import.meta.env.VITE_SUPABASE_ANON_KEY as string },
        body: JSON.stringify({
          messages: [{ role: 'user', content: `Please ${action.replaceAll('_', ' ')} in the selected school.` }],
          school_id: schoolId, write_action: action, data, confirmed,
        }),
      })
      const payload = await response.json()
      if (!response.ok) throw new Error(payload.error || 'ERP action failed.')
      if (payload.status === 'confirmation_required') {
        setPreview(payload.preview as Preview)
        return
      }
      setPreview(null); setWriteMode('')
      const label = action === 'create_student' ? 'Student record' : action === 'mark_attendance' ? 'Attendance' : 'Homework'
      const detail = payload.record?.admission_no ? ` Admission No: ${payload.record.admission_no}.` : ''
      const success = `${label} successfully saved.${detail}`
      setMessages(current => [...current, { role: 'assistant', content: success }]); speak(success)
      if (action === 'create_student') { setFirstName(''); setLastName(''); setStudentClass(''); setStudentSection('') }
      if (action === 'mark_attendance') setAttendanceStudent('')
      if (action === 'create_homework') { setHomeworkTitle(''); setHomeworkDescription(''); setHomeworkClass(''); setHomeworkDue('') }
      const { createClient } = await import('@supabase/supabase-js')
      const client = createClient(import.meta.env.VITE_SUPABASE_URL as string, import.meta.env.VITE_SUPABASE_ANON_KEY as string)
      if (action !== 'create_homework') {
        const { data: rows } = await client.from('students').select('id,admission_no,first_name,last_name').eq('school_id', schoolId).is('deleted_at', null).order('first_name')
        setStudents(rows || [])
      }
    } catch (err) { setError(err instanceof Error ? err.message : 'Something went wrong.') }
    finally { setBusy(false) }
  }

  const submitWriteForm = (event: React.FormEvent) => {
    event.preventDefault()
    if (writeMode === 'create_student') {
      if (!firstName.trim()) return setError('Student first name is required.')
      void requestWrite('create_student', { first_name: firstName.trim(), last_name: lastName.trim() || undefined, class_id: studentClass || undefined, section_id: studentSection || undefined })
    } else if (writeMode === 'mark_attendance') {
      if (!attendanceStudent) return setError('Please select a student.')
      void requestWrite('mark_attendance', { student_id: attendanceStudent, status: attendanceStatus, attendance_date: new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }) })
    } else if (writeMode === 'create_homework') {
      if (!homeworkTitle.trim() || !homeworkClass) return setError('Homework title and class are required.')
      void requestWrite('create_homework', { title: homeworkTitle.trim(), description: homeworkDescription.trim(), class_id: homeworkClass, due_date: homeworkDue || undefined })
    }
  }

  const startVoice = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    if (!SpeechRecognition) { setError('Voice input is not supported in this browser. Please use Chrome or type your message.'); return }
    if (listening) { recognitionRef.current?.stop?.(); setListening(false); return }
    const recognition = new SpeechRecognition()
    recognition.lang = 'hi-IN'; recognition.interimResults = false; recognition.maxAlternatives = 1
    recognition.onresult = (event: any) => { const transcript = event.results?.[0]?.[0]?.transcript || ''; if (transcript) void sendMessage(transcript) }
    recognition.onerror = (event: any) => setError(event.error === 'not-allowed' ? 'Microphone permission allow karein.' : 'Voice input mein problem hui. Dobara try karein.')
    recognition.onend = () => setListening(false)
    recognitionRef.current = recognition; setError(''); setListening(true); recognition.start()
  }

  return (
    <div className="ai-assistant-root">
      {open && <section className="ai-assistant-panel" aria-label="Smart School AI Assistant" onClick={event => event.stopPropagation()}>
        <header className="ai-assistant-head"><div className="ai-assistant-avatar">✦</div><div><strong>Smart School AI</strong><small>Hindi · English · Hinglish</small></div><button type="button" aria-label="Close assistant" onClick={() => setOpen(false)}>×</button></header>
        <div className="ai-assistant-messages" ref={messagesContainerRef}>
          {messages.map((message, index) => <div key={index} className={`ai-message ${message.role}`}>{message.role === 'assistant' ? renderAssistantText(message.content) : <span>{message.content}</span>}{message.role === 'assistant' && <button type="button" className="ai-speak" title="Read aloud" onClick={() => speak(message.content)}>🔊</button>}</div>)}
          {busy && <div className="ai-message assistant ai-typing">Thinking…</div>}
        </div>
        {parentMode ? <div className="ai-assistant-actions">
          <button type="button" disabled={busy} onClick={event => { event.preventDefault(); event.stopPropagation(); void sendMessage('Mere child ke latest published results samjhao.') }}>Results</button>
          <button type="button" disabled={busy} onClick={event => { event.preventDefault(); event.stopPropagation(); void sendMessage('Mere child ki academic progress report samjhao.') }}>Progress</button>
          <button type="button" disabled={busy} onClick={event => { event.preventDefault(); event.stopPropagation(); void sendMessage('Mere child ki fee details aur outstanding balance batao.') }}>Fees</button>
        </div> : <div className="ai-assistant-actions">
          <button type="button" disabled={busy} onClick={() => void sendMessage('Hamare school mein total students kitne hain?', 'students_summary')}>Students</button>
          <button type="button" disabled={busy} onClick={() => void sendMessage('Aaj ki attendance summary batao.', 'attendance_summary')}>Attendance</button>
          <button type="button" disabled={busy} onClick={() => void sendMessage('Fees collection aur pending balance summary batao.', 'fees_summary')}>Fees</button>
          <button type="button" disabled={busy} onClick={() => void sendMessage('Total employees kitne hain?', 'employees_summary')}>Employees</button>
        </div>}
        {!parentMode && <div className="ai-assistant-actions ai-write-actions">
          <button type="button" disabled={busy || !schoolId} onClick={() => { setWriteMode('create_student'); setPreview(null); setError('') }}>+ Add Student</button>
          <button type="button" disabled={busy || !schoolId || !students.length} onClick={() => { setWriteMode('mark_attendance'); setPreview(null); setError('') }}>✓ Mark Attendance</button>
          <button type="button" disabled={busy || !schoolId || !classes.length} onClick={() => { setWriteMode('create_homework'); setPreview(null); setError('') }}>+ Create Homework</button>
        </div>}
        {!parentMode && writeMode && <form className="ai-write-form" onSubmit={submitWriteForm}>
          <div className="ai-write-title"><strong>{writeMode === 'create_student' ? 'Add new student' : writeMode === 'mark_attendance' ? 'Mark student attendance' : 'Create class homework'}</strong><button type="button" onClick={() => { setWriteMode(''); setPreview(null) }}>×</button></div>
          {writeMode === 'create_student' && <>
            <label>First name<input required value={firstName} onChange={e => setFirstName(e.target.value)} /></label>
            <label>Last name<input value={lastName} onChange={e => setLastName(e.target.value)} /></label>
            <label>Class<select value={studentClass} onChange={e => { setStudentClass(e.target.value); setStudentSection('') }}><option value="">No class selected</option>{classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
            <label>Section<select disabled={!studentClass} value={studentSection} onChange={e => setStudentSection(e.target.value)}><option value="">No section</option>{selectedSections.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
          </>}
          {writeMode === 'mark_attendance' && <>
            <label>Student<select required value={attendanceStudent} onChange={e => setAttendanceStudent(e.target.value)}><option value="">Select student</option>{students.map(s => <option key={s.id} value={s.id}>{s.first_name} {s.last_name || ''} · {s.admission_no}</option>)}</select></label>
            <label>Status<select value={attendanceStatus} onChange={e => setAttendanceStatus(e.target.value)}><option value="present">Present</option><option value="absent">Absent</option><option value="late">Late</option><option value="half_day">Half day</option></select></label>
          </>}
          {writeMode === 'create_homework' && <>
            <label>Title<input required value={homeworkTitle} onChange={e => setHomeworkTitle(e.target.value)} /></label>
            <label>Description<textarea value={homeworkDescription} onChange={e => setHomeworkDescription(e.target.value)} rows={2} /></label>
            <label>Class<select required value={homeworkClass} onChange={e => setHomeworkClass(e.target.value)}><option value="">Select class</option>{classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
            <label>Due date<input type="date" value={homeworkDue} onChange={e => setHomeworkDue(e.target.value)} /></label>
          </>}
          <button type="submit" className="ai-write-submit" disabled={busy}>Review before saving</button>
        </form>}
        {!parentMode && preview && <div className="ai-write-confirm">
          <strong>Confirm this ERP change?</strong>
          <p>{preview.write_action === 'create_student' ? `Add student: ${String(preview.data.first_name || '')} ${String(preview.data.last_name || '')}` : preview.write_action === 'mark_attendance' ? `Mark attendance as ${String(preview.data.status)} for selected student today.` : `Create homework: ${String(preview.data.title || '')}`}</p>
          <div><button type="button" className="ai-confirm-cancel" disabled={busy} onClick={() => setPreview(null)}>Cancel</button><button type="button" className="ai-confirm-save" disabled={busy} onClick={() => void requestWrite(preview.write_action, preview.data, true)}>Confirm & Save</button></div>
        </div>}
        {error && <p className="ai-assistant-error">{error}</p>}
        <div className="ai-assistant-compose" role="group" aria-label="Send a message">
          <button type="button" className={listening ? 'active' : ''} onClick={startVoice} aria-label="Voice input" title="Speak">🎙</button>
          <input value={input} onChange={event => setInput(event.target.value)} onKeyDown={event => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); event.stopPropagation(); void sendMessage() } }} placeholder="Ask about your child’s results, progress or fees…" aria-label="Message" />
          <button type="button" disabled={busy || !input.trim()} aria-label="Send message" onClick={event => { event.preventDefault(); event.stopPropagation(); void sendMessage() }}>➤</button>
        </div>
        <div className="ai-assistant-foot"><span>AI answers may need verification.</span><button type="button" onClick={() => setSpeaking(value => !value)}>{speaking ? '🔊 Voice on' : '🔇 Voice off'}</button></div>
      </section>}
      <button type="button" className="ai-assistant-launcher" onClick={() => setOpen(value => !value)} aria-label={open ? 'Close AI Assistant' : 'Open AI Assistant'}>{open ? '×' : '✦'} <span>{open ? 'Close' : 'AI Assistant'}</span></button>
      <style>{`
        .ai-assistant-root{position:fixed;right:24px;bottom:24px;z-index:9999;font-family:'DM Sans',sans-serif}
        .ai-assistant-launcher{display:flex;align-items:center;gap:9px;border:0;border-radius:999px;padding:14px 19px;background:linear-gradient(135deg,#087e78,#145b70);color:#fff;font-weight:700;box-shadow:0 10px 30px #102a4333;cursor:pointer}
        .ai-assistant-panel{position:absolute;right:0;bottom:66px;width:min(410px,calc(100vw - 28px));height:min(700px,calc(100dvh - 120px));background:#fff;border:1px solid #dfe8ef;border-radius:18px;box-shadow:0 24px 70px #102a4330;display:flex;flex-direction:column;overflow:hidden}
        .ai-assistant-head{display:flex;align-items:center;gap:11px;padding:15px 17px;background:#102a43;color:#fff}.ai-assistant-avatar{width:36px;height:36px;display:grid;place-items:center;background:#d8f2ef;color:#087e78;border-radius:12px;font-size:20px}
        .ai-assistant-head strong,.ai-assistant-head small{display:block}.ai-assistant-head strong{font-size:13px}.ai-assistant-head small{font-size:10px;color:#c5d7e5;margin-top:3px}.ai-assistant-head button{margin-left:auto;background:transparent;border:0;color:#fff;font-size:24px;cursor:pointer}
        .ai-rich-text{display:flex;flex-direction:column;gap:3px;min-width:0}.ai-rich-text strong{font-weight:750;color:#173b56}.ai-rich-text code{font-family:ui-monospace,monospace;background:#edf2f7;border-radius:4px;padding:1px 4px;font-size:.94em}.ai-rich-bullet{padding-left:2px}.ai-rich-spacer{height:4px}.ai-assistant-messages{flex:1;min-height:90px;overflow:auto;padding:16px;background:#f5f8fc;display:flex;flex-direction:column;gap:10px}.ai-message{max-width:88%;padding:11px 12px;border-radius:13px;font-size:12px;line-height:1.55;white-space:pre-wrap;display:flex;gap:7px;align-items:flex-start}
        .ai-message.assistant{align-self:flex-start;background:#fff;color:#233c55;border:1px solid #e4ebf2;border-bottom-left-radius:4px}.ai-message.user{align-self:flex-end;background:#087e78;color:#fff;border-bottom-right-radius:4px}.ai-speak{border:0;background:transparent;padding:0;cursor:pointer;font-size:12px}.ai-typing{color:#71839a;font-style:italic}
        .ai-assistant-actions{display:flex;gap:6px;flex-wrap:wrap;padding:8px 11px 0}.ai-assistant-actions button{border:1px solid #cfe2e8;border-radius:16px;padding:6px 9px;background:#f0f8f8;color:#126b68;font-size:10px;font-weight:700;cursor:pointer}.ai-assistant-actions button:disabled{opacity:.5;cursor:not-allowed}
        .ai-write-form{margin:9px 11px 0;padding:11px;border:1px solid #dce8ef;border-radius:12px;background:#fbfdff;display:grid;grid-template-columns:1fr 1fr;gap:8px;max-height:220px;overflow:auto}.ai-write-title{grid-column:1/-1;display:flex;justify-content:space-between;align-items:center;color:#17324b;font-size:12px}.ai-write-title button{border:0;background:none;font-size:20px}.ai-write-form label{display:grid;gap:4px;color:#52677c;font-size:10px}.ai-write-form input,.ai-write-form select,.ai-write-form textarea{width:100%;min-width:0;border:1px solid #dbe4ee;border-radius:8px;padding:8px;font:11px 'DM Sans',sans-serif;background:white}.ai-write-submit{grid-column:1/-1;border:0;border-radius:9px;background:#176f70;color:#fff;padding:9px;font-size:11px;font-weight:700}
        .ai-write-confirm{margin:9px 11px 0;padding:12px;border:1px solid #e5c98a;border-radius:12px;background:#fffaf0;color:#513d16;font-size:12px}.ai-write-confirm p{margin:7px 0 10px}.ai-write-confirm div{display:flex;justify-content:flex-end;gap:8px}.ai-confirm-cancel,.ai-confirm-save{border:0;border-radius:8px;padding:8px 11px;font-size:11px;font-weight:700;cursor:pointer}.ai-confirm-cancel{background:#f1eee7;color:#584c38}.ai-confirm-save{background:#087e78;color:#fff}.ai-confirm-save:disabled{opacity:.5}
        .ai-assistant-error{margin:0;padding:8px 13px;background:#fff1f0;color:#b42318;font-size:11px}.ai-assistant-compose{display:flex;gap:7px;align-items:center;padding:11px;border-top:1px solid #e8eef4}.ai-assistant-compose input{flex:1;min-width:0;border:1px solid #dbe4ee;border-radius:22px;padding:11px 13px;font:12px 'DM Sans',sans-serif}.ai-assistant-compose button{width:38px;height:38px;border:0;border-radius:50%;background:#087e78;color:white;cursor:pointer;font-size:15px}.ai-assistant-compose button:disabled{opacity:.4;cursor:not-allowed}.ai-assistant-compose button.active{background:#b42318}
        .ai-assistant-foot{display:flex;justify-content:space-between;align-items:center;padding:0 13px 10px;color:#8292a4;font-size:9px}.ai-assistant-foot button{border:0;background:transparent;color:#087e78;font-size:10px;font-weight:700;cursor:pointer}@media(max-width:600px){.ai-assistant-root{right:14px;bottom:14px}.ai-assistant-panel{right:-4px;bottom:60px}.ai-write-form{grid-template-columns:1fr}}
      `}</style>
    </div>
  )
}

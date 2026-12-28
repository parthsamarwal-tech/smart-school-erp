import { useEffect, useRef, useState } from 'react'

type ChatMessage = { role: 'user' | 'assistant'; content: string }\ntype ReadAction = 'students_summary' | 'attendance_summary' | 'fees_summary' | 'employees_summary'

const endpoint = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/smart-school-ai`

export default function AIAssistantWidget() {
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [listening, setListening] = useState(false)
  const [speaking, setSpeaking] = useState(true)
  const [input, setInput] = useState('')
  const [error, setError] = useState('')
  const [messages, setMessages] = useState<ChatMessage[]>([
    { role: 'assistant', content: 'Namaste! Main Smart School ERP AI Assistant hoon. Aap Hindi, English ya Hinglish mein pooch sakte hain.' },
  ])
  const bottomRef = useRef<HTMLDivElement>(null)
  const recognitionRef = useRef<any>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, open])

  useEffect(() => () => {
    recognitionRef.current?.stop?.()
    window.speechSynthesis?.cancel()
  }, [])

  const speak = (text: string) => {
    if (!speaking || !('speechSynthesis' in window)) return
    window.speechSynthesis.cancel()
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = /[\u0900-\u097F]/.test(text) ? 'hi-IN' : 'en-IN'
    window.speechSynthesis.speak(utterance)
  }

  const sendMessage = async (value?: string) => {
    const prompt = (value ?? input).trim()
    if (!prompt || busy) return
    setError('')
    setInput('')
    const next: ChatMessage[] = [...messages, { role: 'user', content: prompt }]
    setMessages(next)
    setBusy(true)
    try {
      const { createClient } = await import('@supabase/supabase-js')
      const client = createClient(
        import.meta.env.VITE_SUPABASE_URL as string,
        import.meta.env.VITE_SUPABASE_ANON_KEY as string,
      )
      const { data: { session }, error: sessionError } = await client.auth.getSession()
      if (sessionError || !session?.access_token) throw new Error('Please sign in again to use the AI Assistant.')
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
          apikey: import.meta.env.VITE_SUPABASE_ANON_KEY as string,
        },
        body: JSON.stringify({ messages: next.slice(-12), ...(action ? { action } : {}) }),
      })
      const payload = await response.json()
      if (!response.ok) throw new Error(payload.error || 'AI Assistant could not respond. Please try again.')
      const answer = String(payload.reply || '')
      setMessages(current => [...current, { role: 'assistant', content: answer }])
      speak(answer)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.')
    } finally {
      setBusy(false)
    }
  }

  const startVoice = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    if (!SpeechRecognition) {
      setError('Voice input is not supported in this browser. Please use Chrome or type your message.')
      return
    }
    if (listening) {
      recognitionRef.current?.stop?.()
      setListening(false)
      return
    }
    const recognition = new SpeechRecognition()
    recognition.lang = 'hi-IN'
    recognition.interimResults = false
    recognition.maxAlternatives = 1
    recognition.onresult = (event: any) => {
      const transcript = event.results?.[0]?.[0]?.transcript || ''
      if (transcript) void sendMessage(transcript)
    }
    recognition.onerror = (event: any) => setError(event.error === 'not-allowed' ? 'Microphone permission allow karein.' : 'Voice input mein problem hui. Dobara try karein.')
    recognition.onend = () => setListening(false)
    recognitionRef.current = recognition
    setError('')
    setListening(true)
    recognition.start()
  }

  return (
    <div className="ai-assistant-root">
      {open && <section className="ai-assistant-panel" aria-label="Smart School AI Assistant">
        <header className="ai-assistant-head">
          <div className="ai-assistant-avatar">✦</div>
          <div><strong>Smart School AI</strong><small>Hindi · English · Hinglish</small></div>
          <button type="button" aria-label="Close assistant" onClick={() => setOpen(false)}>×</button>
        </header>
        <div className="ai-assistant-messages">
          {messages.map((message, index) => <div key={index} className={`ai-message ${message.role}`}>
            <span>{message.content}</span>
            {message.role === 'assistant' && <button type="button" className="ai-speak" title="Read aloud" onClick={() => speak(message.content)}>🔊</button>}
          </div>)}
          {busy && <div className="ai-message assistant ai-typing">Thinking…</div>}
          <div ref={bottomRef} />
        </div>
        <div className="ai-assistant-actions">
          <button type="button" disabled={busy} onClick={() => void sendMessage('Hamare school mein total students kitne hain?', 'students_summary')}>Students</button>
          <button type="button" disabled={busy} onClick={() => void sendMessage('Aaj ki attendance summary batao.', 'attendance_summary')}>Attendance</button>
          <button type="button" disabled={busy} onClick={() => void sendMessage('Fees collection aur pending balance summary batao.', 'fees_summary')}>Fees</button>
          <button type="button" disabled={busy} onClick={() => void sendMessage('Total employees kitne hain?', 'employees_summary')}>Employees</button>
        </div>
        {error && <p className="ai-assistant-error">{error}</p>}
        <form className="ai-assistant-compose" onSubmit={event => { event.preventDefault(); void sendMessage() }}>
          <button type="button" className={listening ? 'active' : ''} onClick={startVoice} aria-label="Voice input" title="Speak">🎙</button>
          <input value={input} onChange={event => setInput(event.target.value)} placeholder="Ask anything about your school…" aria-label="Message" />
          <button type="submit" disabled={busy || !input.trim()} aria-label="Send message">➤</button>
        </form>
        <div className="ai-assistant-foot">
          <span>AI answers may need verification.</span>
          <button type="button" onClick={() => setSpeaking(value => !value)}>{speaking ? '🔊 Voice on' : '🔇 Voice off'}</button>
        </div>
      </section>}
      <button type="button" className="ai-assistant-launcher" onClick={() => setOpen(value => !value)} aria-label={open ? 'Close AI Assistant' : 'Open AI Assistant'}>
        {open ? '×' : '✦'} <span>{open ? 'Close' : 'AI Assistant'}</span>
      </button>
      <style>{`
        .ai-assistant-root{position:fixed;right:24px;bottom:24px;z-index:9999;font-family:'DM Sans',sans-serif}
        .ai-assistant-launcher{display:flex;align-items:center;gap:9px;border:0;border-radius:999px;padding:14px 19px;background:linear-gradient(135deg,#087e78,#145b70);color:#fff;font-weight:700;box-shadow:0 10px 30px #102a4333;cursor:pointer}
        .ai-assistant-launcher:first-letter{font-size:19px}
        .ai-assistant-panel{position:absolute;right:0;bottom:66px;width:min(390px,calc(100vw - 28px));height:min(590px,calc(100dvh - 120px));background:#fff;border:1px solid #dfe8ef;border-radius:18px;box-shadow:0 24px 70px #102a4330;display:flex;flex-direction:column;overflow:hidden}
        .ai-assistant-head{display:flex;align-items:center;gap:11px;padding:15px 17px;background:#102a43;color:#fff}
        .ai-assistant-avatar{width:36px;height:36px;display:grid;place-items:center;background:#d8f2ef;color:#087e78;border-radius:12px;font-size:20px}
        .ai-assistant-head strong,.ai-assistant-head small{display:block}.ai-assistant-head strong{font-size:13px}.ai-assistant-head small{font-size:10px;color:#c5d7e5;margin-top:3px}
        .ai-assistant-head button{margin-left:auto;background:transparent;border:0;color:#fff;font-size:24px;cursor:pointer}
        .ai-assistant-messages{flex:1;overflow:auto;padding:16px;background:#f5f8fc;display:flex;flex-direction:column;gap:10px}
        .ai-message{max-width:88%;padding:11px 12px;border-radius:13px;font-size:12px;line-height:1.55;white-space:pre-wrap;display:flex;gap:7px;align-items:flex-start}
        .ai-message.assistant{align-self:flex-start;background:#fff;color:#233c55;border:1px solid #e4ebf2;border-bottom-left-radius:4px}
        .ai-message.user{align-self:flex-end;background:#087e78;color:#fff;border-bottom-right-radius:4px}
        .ai-speak{border:0;background:transparent;padding:0;cursor:pointer;font-size:12px}
        .ai-typing{color:#71839a;font-style:italic}
        .ai-assistant-actions{display:flex;gap:6px;flex-wrap:wrap;padding:8px 11px 0}.ai-assistant-actions button{border:1px solid #cfe2e8;border-radius:16px;padding:6px 9px;background:#f0f8f8;color:#126b68;font-size:10px;font-weight:700;cursor:pointer}.ai-assistant-actions button:disabled{opacity:.5;cursor:not-allowed}\n        .ai-assistant-error{margin:0;padding:8px 13px;background:#fff1f0;color:#b42318;font-size:11px}
        .ai-assistant-compose{display:flex;gap:7px;align-items:center;padding:11px;border-top:1px solid #e8eef4}
        .ai-assistant-compose input{flex:1;min-width:0;border:1px solid #dbe4ee;border-radius:22px;padding:11px 13px;font:12px 'DM Sans',sans-serif}
        .ai-assistant-compose button{width:38px;height:38px;border:0;border-radius:50%;background:#087e78;color:white;cursor:pointer;font-size:15px}
        .ai-assistant-compose button:disabled{opacity:.4;cursor:not-allowed}.ai-assistant-compose button.active{background:#b42318}
        .ai-assistant-foot{display:flex;justify-content:space-between;align-items:center;padding:0 13px 10px;color:#8292a4;font-size:9px}
        .ai-assistant-foot button{border:0;background:transparent;color:#087e78;font-size:10px;font-weight:700;cursor:pointer}
        @media(max-width:600px){.ai-assistant-root{right:14px;bottom:14px}.ai-assistant-panel{right:-4px;bottom:60px}}
      `}</style>
    </div>
  )
}

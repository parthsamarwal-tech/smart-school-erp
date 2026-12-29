import { useEffect, useState } from 'react'
import type { SupabaseClient } from '@supabase/supabase-js'

// Dashboard figures read directly from this school's records. A failed query shows
// an error instead of a zero, so nothing on screen is invented.
type Bar = { label: string; value: number }
type Data = { classes: number; present: number; absent: number; upcoming: { id: string; name: string; starts_on: string }[]; gender: Bar[]; collections: Bar[]; admissions: Bar[] }

const localDay = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`

function lastMonths(count: number) {
  const now = new Date()
  return Array.from({ length: count }, (_, i) => {
    const date = new Date(now.getFullYear(), now.getMonth() - (count - 1 - i), 1)
    return { key: localDay(date).slice(0, 7), label: date.toLocaleDateString('en-IN', { month: 'short' }) }
  })
}

function Bars({ title, rows, money, empty }: { title: string; rows: Bar[]; money?: boolean; empty: string }) {
  const max = Math.max(1, ...rows.map(row => row.value))
  return <article className="panel"><h3>{title}</h3>
    {rows.some(row => row.value > 0)
      ? <ul className="ds-bars">{rows.map(row => <li key={row.label}><span>{row.label}</span><div><i style={{ width: `${row.value / max * 100}%` }} /></div><b>{money ? '₹' : ''}{row.value.toLocaleString('en-IN')}</b></li>)}</ul>
      : <p className="muted">{empty}</p>}
  </article>
}

export default function DashboardInsights({ client, schoolId, showFinance }: { client: SupabaseClient; schoolId: string; showFinance: boolean }) {
  const [data, setData] = useState<Data | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let alive = true
    setData(null); setError('')
    void (async () => {
      const today = localDay(new Date())
      const months = lastMonths(6)
      const since = `${months[0].key}-01`
      const [classes, attendance, exams, students, payments, enquiries] = await Promise.all([
        client.from('classes').select('id').eq('school_id', schoolId),
        client.from('attendance').select('status').eq('school_id', schoolId).eq('attendance_date', today),
        client.from('exams').select('id,name,starts_on').eq('school_id', schoolId).gte('starts_on', today).order('starts_on').limit(5),
        client.from('students').select('gender').eq('school_id', schoolId).is('deleted_at', null),
        showFinance ? client.from('fee_payments').select('amount,paid_at,fee_invoices!inner(school_id)').eq('fee_invoices.school_id', schoolId).gte('paid_at', since) : Promise.resolve({ data: [], error: null }),
        client.from('admission_enquiries').select('created_at').eq('school_id', schoolId).gte('created_at', since),
      ])
      if (!alive) return
      const failed = [classes, attendance, exams, students, payments, enquiries].find(result => result.error)
      if (failed?.error) { setError(failed.error.message); return }
      const gender = new Map<string, number>()
      for (const row of students.data || []) { const key = row.gender || 'Not recorded'; gender.set(key, (gender.get(key) || 0) + 1) }
      const monthOf = (value: string) => localDay(new Date(value)).slice(0, 7)
      setData({
        classes: classes.data?.length || 0,
        present: (attendance.data || []).filter(row => row.status === 'present').length,
        absent: (attendance.data || []).filter(row => row.status === 'absent').length,
        upcoming: exams.data || [],
        gender: [...gender].map(([label, value]) => ({ label, value })),
        collections: months.map(month => ({ label: month.label, value: (payments.data || []).filter((row: any) => monthOf(row.paid_at) === month.key).reduce((sum: number, row: any) => sum + Number(row.amount || 0), 0) })),
        admissions: months.map(month => ({ label: month.label, value: (enquiries.data || []).filter(row => monthOf(row.created_at) === month.key).length })),
      })
    })()
    return () => { alive = false }
  }, [client, schoolId, showFinance])

  if (error) return <p className="error" role="alert">Could not load dashboard insights: {error}</p>
  if (!data) return <p className="muted" role="status">Loading insights…</p>

  return <section className="ds-insights" aria-label="School insights">
    <div className="ds-stats">
      <article className="panel"><small>Total classes</small><b>{data.classes}</b></article>
      <article className="panel"><small>Present today</small><b>{data.present}</b></article>
      <article className="panel"><small>Absent today</small><b>{data.absent}</b></article>
      <article className="panel"><small>Upcoming exams</small><b>{data.upcoming.length}{data.upcoming.length === 5 ? '+' : ''}</b><span>{data.upcoming[0] ? `${data.upcoming[0].name} · ${data.upcoming[0].starts_on}` : 'None scheduled'}</span></article>
    </div>
    <div className="ds-charts">
      {showFinance && <Bars title="Monthly fee collection" rows={data.collections} money empty="No payments in the last 6 months." />}
      <Bars title="Admission enquiries" rows={data.admissions} empty="No enquiries in the last 6 months." />
      <Bars title="Gender distribution" rows={data.gender} empty="No students yet." />
    </div>
  </section>
}

import { useEffect, useMemo, useState } from 'react'
import { createClient } from '@supabase/supabase-js'

const db=createClient(import.meta.env.VITE_SUPABASE_URL as string,import.meta.env.VITE_SUPABASE_ANON_KEY as string)
type Row=Record<string,any>
export default function MISReports({schoolId}:{schoolId:string}){
 const [students,setStudents]=useState<Row[]>([]),[classes,setClasses]=useState<Row[]>([]),[invoices,setInvoices]=useState<Row[]>([]),[attendance,setAttendance]=useState<Row[]>([]),[employees,setEmployees]=useState<Row[]>([]),[exams,setExams]=useState<Row[]>([]),[transactions,setTransactions]=useState<Row[]>([]),[payroll,setPayroll]=useState<Row[]>([])
 const [loading,setLoading]=useState(true),[error,setError]=useState('')
 useEffect(()=>{let live=true;setLoading(true);setError('');void(async()=>{
  const results=await Promise.all([
   db.from('students').select('id,admission_no,first_name,last_name,class_id,status,created_at').eq('school_id',schoolId).is('deleted_at',null).order('created_at',{ascending:false}),
   db.from('classes').select('id,name').eq('school_id',schoolId).order('sort_order'),
   db.from('fee_invoices').select('id,invoice_no,student_id,due_date,total,paid,status').eq('school_id',schoolId).order('due_date'),
   db.from('attendance').select('student_id,attendance_date,status').eq('school_id',schoolId).gte('attendance_date',new Date(Date.now()-29*86400000).toISOString().slice(0,10)),
   db.from('employees').select('id,department,status').eq('school_id',schoolId),
   db.from('exams').select('id,name,status,starts_on,ends_on').eq('school_id',schoolId).order('starts_on',{ascending:false}),
   db.from('account_transactions').select('id,txn_date,direction,category,description,amount').eq('school_id',schoolId).eq('direction','expense').order('txn_date',{ascending:false}),
   db.from('payroll_records').select('id,pay_month,basic,allowances,deductions,net_salary,status').eq('school_id',schoolId).order('pay_month',{ascending:false})
  ])
  if(!live)return
  const failure=results.find(x=>x.error);if(failure){setError(failure.error?.message||'Reports could not load')}else{setStudents(results[0].data||[]);setClasses(results[1].data||[]);setInvoices(results[2].data||[]);setAttendance(results[3].data||[]);setEmployees(results[4].data||[]);setExams(results[5].data||[]);setTransactions(results[6].data||[]);setPayroll(results[7].data||[])}
  setLoading(false)
 })();return()=>{live=false}},[schoolId])
 const totals=useMemo(()=>({billed:invoices.reduce((n,x)=>n+Number(x.total||0),0),paid:invoices.reduce((n,x)=>n+Number(x.paid||0),0),present:attendance.filter(x=>x.status==='present'||x.status==='late').length,marked:attendance.length,expenses:transactions.reduce((n,x)=>n+Number(x.amount||0),0),payroll:payroll.filter(x=>x.status==='paid').reduce((n,x)=>n+Number(x.net_salary??(Number(x.basic||0)+Number(x.allowances||0)-Number(x.deductions||0))),0)}),[invoices,attendance,transactions,payroll])
 const byClass=useMemo(()=>classes.map(c=>({name:c.name,count:students.filter(s=>s.class_id===c.id).length})).filter(x=>x.count>0),[classes,students])
 const exportCsv=()=>{const lines=[['Admission No','Student','Class','Status'],...students.map(s=>[s.admission_no,[s.first_name,s.last_name].filter(Boolean).join(' '),classes.find(c=>c.id===s.class_id)?.name||'',s.status||''])];const csv=lines.map(row=>row.map(v=>'"'+String(v??'').replace(/"/g,'""')+'"').join(',')).join('\r\n');const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='school-student-register.csv';a.click();URL.revokeObjectURL(url)}
 if(loading)return <section className="panel"><h3>Management information reports</h3><p>Loading school reports…</p></section>
 return <section className="panel"><div className="panel-head"><div><h3>Management information reports</h3><p className="muted">Live school-scoped summaries from students, fees, attendance, staff and examinations.</p></div><button className="primary" onClick={exportCsv}>Export student CSV</button></div>
 {error&&<p className="error">{error}</p>}
 <div className="stats"><article className="stat"><small>Total students</small><strong>{students.length}</strong><span>Active school register</span></article><article className="stat"><small>Fee billed</small><strong>₹{totals.billed.toLocaleString('en-IN')}</strong><span>All invoices</span></article><article className="stat"><small>Fee collected</small><strong>₹{totals.paid.toLocaleString('en-IN')}</strong><span>{totals.billed?Math.round(totals.paid/totals.billed*100):0}% of billed</span></article><article className="stat"><small>Outstanding</small><strong>₹{Math.max(0,totals.billed-totals.paid).toLocaleString('en-IN')}</strong><span>Pending collection</span></article><article className="stat"><small>Attendance marks</small><strong>{totals.marked}</strong><span>Last 30 days</span></article><article className="stat"><small>Present / late</small><strong>{totals.present}</strong><span>Last 30 days</span></article><article className="stat"><small>Employees</small><strong>{employees.length}</strong><span>Staff records</span></article><article className="stat"><small>Examinations</small><strong>{exams.length}</strong><span>Exam records</span></article><article className="stat"><small>Recorded expenses</small><strong>₹{totals.expenses.toLocaleString('en-IN')}</strong><span>Cashbook expense entries</span></article><article className="stat"><small>Paid payroll</small><strong>₹{totals.payroll.toLocaleString('en-IN')}</strong><span>Net salary marked paid</span></article></div>
 <h3>Class-wise enrolment</h3>{byClass.length?<div className="table-wrap"><table><thead><tr><th>Class</th><th>Students</th><th>Share</th></tr></thead><tbody>{byClass.map(x=><tr key={x.name}><td>{x.name}</td><td>{x.count}</td><td>{students.length?Math.round(x.count/students.length*100):0}%</td></tr>)}</tbody></table></div>:<p className="empty">No class allocation data available.</p>}
 <h3>Fee collection summary</h3><div className="table-wrap"><table><thead><tr><th>Invoice</th><th>Due date</th><th>Total</th><th>Paid</th><th>Balance</th><th>Status</th></tr></thead><tbody>{invoices.slice(0,100).map(i=><tr key={i.id}><td>{i.invoice_no}</td><td>{i.due_date}</td><td>₹{Number(i.total).toLocaleString('en-IN')}</td><td>₹{Number(i.paid).toLocaleString('en-IN')}</td><td>₹{Math.max(0,Number(i.total)-Number(i.paid)).toLocaleString('en-IN')}</td><td>{i.status}</td></tr>)}</tbody></table></div>
 <h3>Recent examinations</h3><div className="table-wrap"><table><thead><tr><th>Examination</th><th>Start</th><th>End</th><th>Status</th></tr></thead><tbody>{exams.slice(0,30).map(e=><tr key={e.id}><td>{e.name}</td><td>{e.starts_on||'—'}</td><td>{e.ends_on||'—'}</td><td>{e.status||'—'}</td></tr>)}</tbody></table></div>
 </section>
}

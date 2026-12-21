import { useEffect, useState, type FormEvent } from 'react'
import { createClient } from '@supabase/supabase-js'

const client = createClient(import.meta.env.VITE_SUPABASE_URL as string, import.meta.env.VITE_SUPABASE_ANON_KEY as string)
type Field = { key: string; label: string; type?: string; required?: boolean }
const configs: Record<string, { table: string; title: string; fields: Field[]; columns: string[] }> = {
  Admissions: { table: 'admission_enquiries', title: 'Admission enquiries', fields: [{key:'enquiry_no',label:'Enquiry number',required:true},{key:'student_name',label:'Student name',required:true},{key:'guardian_name',label:'Guardian name'},{key:'phone',label:'Phone'},{key:'email',label:'Email',type:'email'},{key:'applying_class',label:'Applying class'},{key:'source',label:'Source'},{key:'notes',label:'Notes'}], columns:['enquiry_no','student_name','guardian_name','phone','applying_class','status'] },
  Academics: { table: 'subjects', title: 'Subjects', fields: [{key:'name',label:'Subject name',required:true},{key:'code',label:'Subject code'}], columns:['name','code','class_id'] },
  Examinations: { table: 'exams', title: 'Examinations', fields: [{key:'name',label:'Exam name',required:true},{key:'exam_type',label:'Exam type'},{key:'starts_on',label:'Start date',type:'date'},{key:'ends_on',label:'End date',type:'date'}], columns:['name','exam_type','starts_on','ends_on','status'] },
  Timetable: { table: 'timetable_entries', title: 'Timetable periods', fields: [{key:'class_id',label:'Class ID',required:true},{key:'weekday',label:'Weekday (1-7)',type:'number',required:true},{key:'starts_at',label:'Start time',type:'time',required:true},{key:'ends_at',label:'End time',type:'time',required:true},{key:'room',label:'Room'}], columns:['class_id','weekday','starts_at','ends_at','room'] },
  Transport: { table: 'transport_routes', title: 'Transport routes', fields: [{key:'route_name',label:'Route name',required:true},{key:'route_code',label:'Route code'},{key:'monthly_fee',label:'Monthly fee',type:'number'}], columns:['route_name','route_code','monthly_fee','active'] },
  Library: { table: 'library_books', title: 'Library catalogue', fields: [{key:'title',label:'Book title',required:true},{key:'isbn',label:'ISBN'},{key:'author',label:'Author'},{key:'category',label:'Category'},{key:'copies_total',label:'Total copies',type:'number'}], columns:['title','isbn','author','category','copies_total','copies_available'] },
  Accounts: { table: 'account_transactions', title: 'Cashbook transactions', fields: [{key:'txn_date',label:'Transaction date',type:'date',required:true},{key:'direction',label:'Direction (income/expense)',required:true},{key:'category',label:'Category',required:true},{key:'description',label:'Description'},{key:'amount',label:'Amount',type:'number',required:true},{key:'payment_method',label:'Payment method'},{key:'reference',label:'Reference'}], columns:['txn_date','direction','category','description','amount','payment_method','reference'] },
  'HR & Payroll': { table: 'payroll_records', title: 'Payroll register', fields: [{key:'employee_id',label:'Employee ID (UUID)',required:true},{key:'pay_month',label:'Pay month',type:'date',required:true},{key:'basic',label:'Basic salary',type:'number',required:true},{key:'allowances',label:'Allowances',type:'number'},{key:'deductions',label:'Deductions',type:'number'},{key:'status',label:'Status (draft/approved/paid)'}], columns:['employee_id','pay_month','basic','allowances','deductions','status','paid_on'] },
  Inventory: { table: 'inventory_items', title: 'Inventory stock', fields: [{key:'item_name',label:'Item name',required:true},{key:'sku',label:'SKU'},{key:'unit',label:'Unit'},{key:'quantity',label:'Opening quantity',type:'number'},{key:'reorder_level',label:'Reorder level',type:'number'},{key:'unit_cost',label:'Unit cost',type:'number'}], columns:['item_name','sku','unit','quantity','reorder_level','unit_cost'] }
}
const statusOptions:Record<string,string[]>={admission_enquiries:['new','contacted','applied','admitted','rejected','withdrawn'],exams:['planned','ongoing','completed','published'],payroll_records:['draft','approved','paid']}
export default function OperationalModule({ module, schoolId }: { module: string; schoolId: string }) {
 const cfg = configs[module]
 const [rows,setRows] = useState<Record<string,any>[]>([])
 const [draft,setDraft] = useState<Record<string,string>>({})
 const [error,setError] = useState('')
 const [busy,setBusy] = useState(false)
 const updateStatus=async(id:string,status:string)=>{if(!cfg||!schoolId)return;setBusy(true);setError('');const {error}=await client.from(cfg.table).update({status}).eq('id',id).eq('school_id',schoolId);if(error)setError(error.message);else await load();setBusy(false)}
 const load = async () => {
  if (!cfg || !schoolId) return
  const {data,error} = await client.from(cfg.table).select('*').eq('school_id',schoolId).order('created_at',{ascending:false})
  if (error) setError(error.message); else setRows(data || [])
 }
 useEffect(()=>{void load()},[module,schoolId])
 const save = async (e:FormEvent) => {
  e.preventDefault(); if (!cfg || !schoolId) return
  const payload:Record<string,any> = {school_id:schoolId}
  for (const f of cfg.fields) { const value=draft[f.key]; if(value!==undefined && value!=='') payload[f.key]=f.type==='number'?Number(value):value }
  setBusy(true);setError('')
  const {error} = await client.from(cfg.table).insert(payload)
  if(error) setError(error.message); else {setDraft({});await load()}
  setBusy(false)
 }
 if(!cfg) return <section className="panel"><h3>{module}</h3><p className="muted">This workflow needs additional configuration before it can be enabled.</p></section>
 return <section className="panel"><div className="panel-head"><div><h3>{cfg.title}</h3><p className="muted">School-scoped operational records</p></div></div>
  <form className="form-grid" onSubmit={save}>{cfg.fields.map(f=><label key={f.key}>{f.label}<input type={f.type||'text'} required={f.required} value={draft[f.key]||''} onChange={e=>setDraft({...draft,[f.key]:e.target.value})}/></label>)}<button className="primary" disabled={busy}>{busy?'Saving…':'Save record'}</button></form>
  {error&&<p className="error">{error}</p>}<div className="table-wrap"><table><thead><tr>{cfg.columns.map(c=><th key={c}>{c.replaceAll('_',' ')}</th>)}{statusOptions[cfg.table]&&<th>Workflow status</th>}</tr></thead><tbody>{rows.map(row=><tr key={row.id}>{cfg.columns.map(c=><td key={c}>{String(row[c]??'—')}</td>)}{statusOptions[cfg.table]&&<td><select disabled={busy} aria-label={'Update status for '+row.id} value={row.status||''} onChange={e=>void updateStatus(row.id,e.target.value)}>{statusOptions[cfg.table].map(st=><option key={st} value={st}>{st}</option>)}</select></td>}</tr>)}</tbody></table></div>{!rows.length&&<p className="empty">No records yet.</p>}
 </section>
}

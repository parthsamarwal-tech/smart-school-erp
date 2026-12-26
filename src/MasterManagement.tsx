import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { createClient } from '@supabase/supabase-js'

const db = createClient(import.meta.env.VITE_SUPABASE_URL as string, import.meta.env.VITE_SUPABASE_ANON_KEY as string)

type MasterItem = { name: string; table?: string; module?: string; note?: string }
type MasterCategory = { name: string; icon: string; items: MasterItem[] }

const categories: MasterCategory[] = [
 { name:'School & Organization', icon:'🏫', items:[
  {name:'School Profile',table:'schools',module:'Settings'},{name:'Branches',table:'branches',module:'Branches'},{name:'Academic Sessions',table:'academic_sessions',module:'Academics'},
  {name:'School Calendar',note:'Calendar master schema/UI pending'},{name:'Holiday & Working Days',note:'Calendar master schema/UI pending'},{name:'School Shifts & Timings',note:'Dedicated master schema/UI pending'},{name:'Campus, Buildings & Rooms',note:'Dedicated master schema/UI pending'}]},
 { name:'Academic', icon:'📚', items:[
  {name:'Classes',table:'classes',module:'Academics'},{name:'Sections',table:'sections',module:'Academics'},{name:'Subjects',table:'subjects',module:'Academics'},
  {name:'Streams & Class-Subject Mapping',table:'subjects',module:'Academics'},{name:'Periods & Timetable',table:'timetable_entries',module:'Timetable'},{name:'Curriculum & Syllabus',note:'Dedicated master schema/UI pending'}]},
 { name:'Student', icon:'🎓', items:[
  {name:'Student Categories & Types',note:'Dedicated master schema/UI pending'},{name:'Gender, Blood Group & Nationality',note:'Reference master schema/UI pending'},
  {name:'Student Status',table:'students',module:'Students'},{name:'Student Document Types',table:'student_documents',module:'Student Documents'},{name:'Student Houses',note:'Dedicated master schema/UI pending'}]},
 { name:'Admissions', icon:'📝', items:[
  {name:'Admission Enquiries',table:'admission_enquiries',module:'Admissions'},{name:'Online Applications',table:'online_admission_applications',module:'Admissions'},
  {name:'Admission Sources & Statuses',note:'Dedicated configurable master schema/UI pending'},{name:'Admission Quotas',note:'Dedicated master schema/UI pending'}]},
 { name:'Examinations', icon:'🧾', items:[
  {name:'Examination Master',table:'exams',module:'Examinations'},{name:'Grade & Result Configuration',note:'Dedicated grade configuration master pending'},
  {name:'Assessment Types',note:'Dedicated master schema/UI pending'},{name:'Marks Entry Configuration',note:'Dedicated master schema/UI pending'}]},
 { name:'Fees & Finance', icon:'₹', items:[
  {name:'Fee Structures',table:'fee_structures',module:'Fees'},{name:'Fee Structure Items',table:'fee_structure_items',module:'Fees'},
  {name:'Fee Invoices',table:'fee_invoices',module:'Fees'},{name:'Payment Modes & Bank Accounts',note:'Dedicated master schema/UI pending'},
  {name:'Discounts, Scholarships & Late Fee Rules',note:'Dedicated master schema/UI pending'},{name:'Income & Expense Categories',table:'account_transactions',module:'Accounts'}]},
 { name:'Attendance & Leave', icon:'📅', items:[
  {name:'Student Attendance',table:'attendance',module:'Attendance'},{name:'Employee Attendance',table:'employee_attendance',module:'Employee Attendance'},
  {name:'Leave Types & Categories',note:'Dedicated master schema/UI pending'},{name:'Attendance Shifts & Weekly Off',note:'Dedicated master schema/UI pending'}]},
 { name:'HR & Employee', icon:'👥', items:[
  {name:'Departments & Designations',table:'employees',module:'HR & Payroll'},{name:'Employees',table:'employees',module:'HR & Payroll'},
  {name:'Salary Components & Structures',table:'payroll_records',module:'HR & Payroll'},{name:'Qualifications & Employment Types',note:'Dedicated master schema/UI pending'}]},
 { name:'Timetable', icon:'🕒', items:[
  {name:'Period & Timetable Entries',table:'timetable_entries',module:'Timetable'},{name:'Room Allocation',note:'Dedicated room master schema/UI pending'},{name:'Teacher Allocation',table:'subjects',module:'Academics'}]},
 { name:'Library', icon:'📖', items:[
  {name:'Books',table:'library_books',module:'Library'},{name:'Book Issues',table:'library_issues',module:'Library'},
  {name:'Authors, Publishers & Racks',note:'Dedicated master schema/UI pending'}]},
 { name:'Transport', icon:'🚌', items:[
  {name:'Routes',table:'transport_routes',module:'Transport'},{name:'Vehicles',table:'transport_vehicles',module:'Transport'},
  {name:'Route Stops, Drivers & Helpers',note:'Dedicated master schema/UI pending'}]},
 { name:'Hostel', icon:'🏠', items:[
  {name:'Hostel Blocks',table:'hostel_blocks',module:'Hostel Blocks'},{name:'Hostel Rooms',table:'hostel_rooms',module:'Hostel Rooms'},
  {name:'Hostel Allocation',table:'hostel_allocations',module:'Hostel Allocation'},{name:'Bed & Visitor Types',note:'Dedicated master schema/UI pending'}]},
 { name:'Inventory & Purchase', icon:'📦', items:[
  {name:'Inventory Items',table:'inventory_items',module:'Inventory'},{name:'Vendors',table:'vendors',module:'Vendor GST & TDS'},
  {name:'Purchase Orders',table:'purchase_orders',module:'Inventory'},{name:'Units, Brands & Item Categories',note:'Dedicated master schema/UI pending'}]},
 { name:'Communication', icon:'💬', items:[
  {name:'Notifications',table:'notifications',module:'AI Automation'},{name:'Automation Rules',table:'automation_rules',module:'AI Automation'},
  {name:'Parent Queries',table:'parent_queries',module:'Parent Query'},{name:'SMS, Email & WhatsApp Templates',note:'Template master schema/UI pending'}]},
 { name:'General Configuration', icon:'⚙️', items:[
  {name:'Country, State, District & City',note:'Reference master schema/UI pending'},{name:'Currency, Language & Time Zone',note:'Reference master schema/UI pending'},
  {name:'Document & Identification Types',note:'Reference master schema/UI pending'},{name:'Relationships, Priorities & Reasons',note:'Reference master schema/UI pending'}]}
]


function MasterRecords({schoolId}:{schoolId:string}) {
 const [category,setCategory]=useState(categories[0].name),[master,setMaster]=useState(categories[0].items[0].name)
 const [rows,setRows]=useState<any[]>([]),[all,setAll]=useState<any[]>([]),[search,setSearch]=useState(''),[status,setStatus]=useState('all')
 const [editing,setEditing]=useState<any>(null),[name,setName]=useState(''),[code,setCode]=useState(''),[description,setDescription]=useState(''),[order,setOrder]=useState('0'),[active,setActive]=useState('active')
 const [show,setShow]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('')
 const group=categories.find(x=>x.name===category)||categories[0], item=group.items.find(x=>x.name===master)||group.items[0]
 const key=(v:string)=>v.toLowerCase().replace(/[^a-z0-9]+/g,'_').replace(/^_|_$/g,'')
 const categoryKey=key(category),masterKey=key(master)
 const load=async()=>{if(!schoolId)return;const {data,error}=await db.from('school_lookup_masters').select('*').eq('school_id',schoolId).order('display_order').order('master_name');if(error){setError(error.message);return}setAll(data||[]);setRows((data||[]).filter((x:any)=>x.category_key===categoryKey&&x.master_key===masterKey))}
 useEffect(()=>{void load()},[schoolId,categoryKey,masterKey])
 const filtered=rows.filter(x=>(x.master_name+' '+(x.master_code||'')+' '+(x.description||'')).toLowerCase().includes(search.toLowerCase())&&(status==='all'||x.status===status))
 const open=(row:any=null)=>{setEditing(row);setName(row?.master_name||'');setCode(row?.master_code||'');setDescription(row?.description||'');setOrder(String(row?.display_order??rows.length+1));setActive(row?.status||'active');setError('');setShow(true)}
 const save=async(e:FormEvent)=>{e.preventDefault();if(!name.trim())return;setBusy(true);setError('')
  let q=db.from('school_lookup_masters').select('id').eq('school_id',schoolId).eq('category_key',categoryKey).eq('master_key',masterKey).ilike('master_name',name.trim());if(editing)q=q.neq('id',editing.id)
  const dup=await q.limit(1);if(dup.error||dup.data?.length){setError(dup.error?.message||'This master already exists.');setBusy(false);return}
  const user=(await db.auth.getUser()).data.user?.id||null
  const payload={school_id:schoolId,category_key:categoryKey,master_key:masterKey,master_name:name.trim(),master_code:code.trim()||null,description:description.trim()||null,display_order:Number(order)||0,status:active,updated_by:user,updated_at:new Date().toISOString()}
  const result=editing?await db.from('school_lookup_masters').update(payload).eq('id',editing.id).eq('school_id',schoolId):await db.from('school_lookup_masters').insert({...payload,created_by:user})
  if(result.error)setError(result.error.message);else{setNotice(editing?'Master updated.':'Master created.');setShow(false);await load()}setBusy(false)
 }
 const toggle=async(row:any)=>{const {error}=await db.from('school_lookup_masters').update({status:row.status==='active'?'inactive':'active',updated_at:new Date().toISOString()}).eq('id',row.id).eq('school_id',schoolId);if(error)setError(error.message);else void load()}
 const exportCsv=()=>{const q=(v:any)=>'"'+String(v??'').replace(/"/g,'""')+'"';const lines=[['Code','Name','Description','Display Order','Status'],...filtered.map(x=>[x.master_code,x.master_name,x.description,x.display_order,x.status])];const blob=new Blob(['\\uFEFF'+lines.map(x=>x.map(q).join(',')).join('\\r\\n')],{type:'text/csv;charset=utf-8'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=masterKey+'-masters.csv';a.click();URL.revokeObjectURL(url)}
 return <section className="panel master-records-panel"><div className="panel-head"><div><h3>Master Records · Create & Edit</h3><p className="muted">School-specific reusable reference records. Existing operational tables remain unchanged.</p></div><button className="primary" onClick={()=>open()}>＋ Add Master</button></div>
 <div className="master-toolbar"><label>Category<select value={category} onChange={e=>{const g=categories.find(x=>x.name===e.target.value)!;setCategory(e.target.value);setMaster(g.items[0].name);setSearch('')}}>{categories.map(x=><option key={x.name}>{x.name}</option>)}</select></label><label>Master type<select value={master} onChange={e=>setMaster(e.target.value)}>{group.items.map(x=><option key={x.name}>{x.name}</option>)}</select></label><label>Search<input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Name or code"/></label><label>Status<select value={status} onChange={e=>setStatus(e.target.value)}><option value="all">All</option><option value="active">Active</option><option value="inactive">Inactive</option></select></label></div>
 {notice&&<p className="notice">{notice}</p>}{error&&<p className="error">{error}</p>}
 <div className="master-actions"><span>{filtered.length} matching · {all.length} total records</span><button className="secondary" onClick={exportCsv}>↓ Export CSV</button></div>
 <div className="table-wrap"><table><thead><tr><th>Sr.</th><th>Code</th><th>Name</th><th>Description</th><th>Order</th><th>Status</th><th>Actions</th></tr></thead><tbody>{filtered.map((x,i)=><tr key={x.id}><td>{i+1}</td><td>{x.master_code||'—'}</td><td><b>{x.master_name}</b></td><td>{x.description||'—'}</td><td>{x.display_order}</td><td><span className={'master-status '+x.status}>{x.status}</span></td><td><div className="actions"><button className="secondary" onClick={()=>open(x)}>View / Edit</button><button className="secondary" onClick={()=>void toggle(x)}>{x.status==='active'?'Deactivate':'Activate'}</button></div></td></tr>)}</tbody></table></div>
 {!filtered.length&&<p className="empty">No records for this master yet. Add the first reusable record.</p>}
 <p className="muted">Inactive records are retained for historical use. Usage-based delete protection and automatic dropdown migration require module-specific relationship wiring.</p>
 {show&&<div className="modal-backdrop"><form className="modal master-record-form" onSubmit={save}><div className="panel-head"><div><span className="eyebrow">{editing?'EDIT MASTER':'NEW MASTER'}</span><h3>{editing?'Update':'Create'} {master}</h3></div><button type="button" className="close" onClick={()=>setShow(false)}>×</button></div><label>Master name *<input required maxLength={120} value={name} onChange={e=>setName(e.target.value)}/></label><label>Master code<input maxLength={40} value={code} onChange={e=>setCode(e.target.value)}/></label><label>Description<textarea rows={3} value={description} onChange={e=>setDescription(e.target.value)}/></label><div className="form-grid"><label>Display order<input type="number" min="0" value={order} onChange={e=>setOrder(e.target.value)}/></label><label>Status<select value={active} onChange={e=>setActive(e.target.value)}><option value="active">Active</option><option value="inactive">Inactive</option></select></label></div>{error&&<p className="error">{error}</p>}<div className="actions"><button type="button" className="secondary" onClick={()=>setShow(false)}>Cancel</button><button className="primary" disabled={busy}>{busy?'Saving…':editing?'Update master':'Save master'}</button></div></form></div>}
 </section>
}
\nexport default function MasterManagement({schoolId,onNavigate}:{schoolId:string;onNavigate:(module:string)=>void}) {
 const [counts,setCounts]=useState<Record<string,number>>({})
 const [search,setSearch]=useState('')
 const [selected,setSelected]=useState('All')
 const [busy,setBusy]=useState(false)
 const [error,setError]=useState('')
 useEffect(()=>{let alive=true; const load=async()=>{
  setBusy(true);setError('')
  const tables=[...new Set(categories.flatMap(c=>c.items.map(i=>i.table).filter(Boolean) as string[]))]
  const pairs=await Promise.all(tables.map(async table=>{
   const q=await db.from(table).select('id',{count:'exact',head:true}).eq('school_id',schoolId)
   return [table,q.count||0,q.error?.message] as const
  }))
  if(!alive)return
  const next:Record<string,number>={}
  pairs.forEach(([table,count])=>{next[table]=count})
  setCounts(next)
  const failed=pairs.filter(x=>x[2])
  if(failed.length)setError('Some master counts are unavailable due to table permissions: '+failed.map(x=>x[0]).join(', '))
  setBusy(false)
 };if(schoolId)void load();return()=>{alive=false}},[schoolId])
 const filtered=useMemo(()=>categories.filter(c=>(selected==='All'||c.name===selected)&&c.items.some(i=>i.name.toLowerCase().includes(search.toLowerCase()))),[selected,search])
 const totalMapped=categories.reduce((n,c)=>n+c.items.filter(i=>i.table).length,0)
 const mappedCount=categories.reduce((n,c)=>n+c.items.filter(i=>i.table).length,0)
 const totalRecords=Object.values(counts).reduce((n,v)=>n+v,0)
 return <div className="master-management">
  <section className="panel master-hero"><div><span className="eyebrow">CENTRAL CONFIGURATION HUB</span><h2>Master Management</h2><p className="muted">One place to navigate school-wide reference data, academic setup and operational configurations.</p></div><div className="master-hero-stat"><strong>{totalMapped}</strong><span>Connected master views</span></div></section>
  <div className="stats-grid master-stats"><article className="stat-card"><span>Master Categories</span><strong>{categories.length}</strong></article><article className="stat-card"><span>Connected Masters</span><strong>{totalMapped}</strong></article><article className="stat-card"><span>Current Records</span><strong>{busy?'…':totalRecords.toLocaleString('en-IN')}</strong></article><article className="stat-card"><span>Pending Master Setup</span><strong>{categories.reduce((n,c)=>n+c.items.filter(i=>!i.table).length,0)}</strong></article></div>
  <MasterRecords schoolId={schoolId} />\n  <section className="panel"><div className="panel-head"><div><h3>Find a master</h3><p className="muted">Search all categories or filter by functional area.</p></div><input className="master-search" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search master name…" /></div>
   <div className="master-filters"><button className={selected==='All'?'active':''} onClick={()=>setSelected('All')}>All categories</button>{categories.map(c=><button key={c.name} className={selected===c.name?'active':''} onClick={()=>setSelected(c.name)}>{c.name}</button>)}</div>
   {error&&<p className="error">{error}</p>}
   <div className="master-category-grid">{filtered.map(category=><article className="master-category" key={category.name}><div className="master-category-title"><span>{category.icon}</span><div><h3>{category.name}</h3><small>{category.items.length} master definitions</small></div></div><div className="master-item-list">{category.items.filter(i=>i.name.toLowerCase().includes(search.toLowerCase())).map(item=><div className="master-item" key={item.name}><div><strong>{item.name}</strong><small>{item.table?(busy?'Loading count…':`${(counts[item.table]||0).toLocaleString('en-IN')} records · Connected`):item.note}</small></div>{item.module?<button className="secondary tiny-action" onClick={()=>onNavigate(item.module!)}>Manage</button>:<span className="master-pending">Setup pending</span>}</div>)}</div></article>)}</div>
   {!filtered.length&&<p className="empty">No master definitions match your search.</p>}
  </section>
 </div>
}

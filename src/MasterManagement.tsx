import { useEffect, useMemo, useState } from 'react'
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

export default function MasterManagement({schoolId,onNavigate}:{schoolId:string;onNavigate:(module:string)=>void}) {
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
  <section className="panel"><div className="panel-head"><div><h3>Find a master</h3><p className="muted">Search all categories or filter by functional area.</p></div><input className="master-search" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search master name…" /></div>
   <div className="master-filters"><button className={selected==='All'?'active':''} onClick={()=>setSelected('All')}>All categories</button>{categories.map(c=><button key={c.name} className={selected===c.name?'active':''} onClick={()=>setSelected(c.name)}>{c.name}</button>)}</div>
   {error&&<p className="error">{error}</p>}
   <div className="master-category-grid">{filtered.map(category=><article className="master-category" key={category.name}><div className="master-category-title"><span>{category.icon}</span><div><h3>{category.name}</h3><small>{category.items.length} master definitions</small></div></div><div className="master-item-list">{category.items.filter(i=>i.name.toLowerCase().includes(search.toLowerCase())).map(item=><div className="master-item" key={item.name}><div><strong>{item.name}</strong><small>{item.table?(busy?'Loading count…':`${(counts[item.table]||0).toLocaleString('en-IN')} records · Connected`):item.note}</small></div>{item.module?<button className="secondary tiny-action" onClick={()=>onNavigate(item.module!)}>Manage</button>:<span className="master-pending">Setup pending</span>}</div>)}</div></article>)}</div>
   {!filtered.length&&<p className="empty">No master definitions match your search.</p>}
  </section>
 </div>
}

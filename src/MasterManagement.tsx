import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { createClient } from '@supabase/supabase-js'
import DataTable from './shell/DataTable'

const db = createClient(import.meta.env.VITE_SUPABASE_URL as string, import.meta.env.VITE_SUPABASE_ANON_KEY as string)

type MasterItem = { name: string; table?: string; module?: string; note?: string }
type MasterCategory = { name: string; icon: string; items: MasterItem[] }

const categories: MasterCategory[] = [
 { name:"School & Organization", icon:"🏫", items:[
  {name:"School Profile Master"},
  {name:"School Branch Master"},
  {name:"School Type Master"},
  {name:"School Category Master"},
  {name:"School Board Master"},
  {name:"School Affiliation Master"},
  {name:"Academic Session Master",table:"academic_sessions",module:"Academics",note:"Manage existing ERP records"},
  {name:"Academic Year Master"},
  {name:"School Calendar Master"},
  {name:"Holiday Master"},
  {name:"Working Days Master"},
  {name:"School Shift Master"},
  {name:"School Timing Master"},
  {name:"Campus / Building Master"},
  {name:"Room Master",table:"hostel_rooms",module:"Hostel Rooms",note:"Manage existing ERP records"},
  {name:"School Document Type Master"}
 ]},
 { name:"Academic", icon:"📚", items:[
  {name:"Class Master",table:"classes",module:"Academics",note:"Manage existing ERP records"},
  {name:"Section Master",module:"Academics",note:"Manage class-linked sections"},
  {name:"Class-Section Mapping",module:"Academics",note:"Manage class and section assignments"},
  {name:"Stream Master"},
  {name:"Subject Master",table:"subjects",module:"Academics",note:"Manage existing ERP records"},
  {name:"Subject Category Master"},
  {name:"Subject Group Master"},
  {name:"Subject Type Master"},
  {name:"Class-Subject Mapping",module:"Academics",note:"Manage class and subject assignments"},
  {name:"Optional Subject Master"},
  {name:"Medium of Instruction Master"},
  {name:"Academic Grade Master"},
  {name:"Academic Term Master"},
  {name:"Period Master"},
  {name:"Lesson Category Master"},
  {name:"Curriculum Master"},
  {name:"Syllabus Master"},
  {name:"Activity Master"},
  {name:"Co-curricular Activity Master"}
 ]},
 { name:"Student", icon:"🎓", items:[
  {name:"Student Category Master"},
  {name:"Student Type Master"},
  {name:"Gender Master"},
  {name:"Blood Group Master"},
  {name:"Religion Master"},
  {name:"Caste Category Master"},
  {name:"Nationality Master"},
  {name:"Mother Tongue Master"},
  {name:"Country Master"},
  {name:"State Master"},
  {name:"District Master"},
  {name:"City Master"},
  {name:"Student Document Type Master",table:"student_documents",module:"Student Documents",note:"Manage existing ERP records"},
  {name:"Admission Source Master"},
  {name:"Previous School Type Master"},
  {name:"Student Status Master"},
  {name:"Student House Master"},
  {name:"Student Health Information Master"}
 ]},
 { name:"Admission", icon:"📝", items:[
  {name:"Admission Type Master"},
  {name:"Admission Category Master"},
  {name:"Admission Source Master"},
  {name:"Enquiry Source Master"},
  {name:"Admission Status Master"},
  {name:"Application Status Master"},
  {name:"Admission Quota Master"},
  {name:"Document Verification Status Master"},
  {name:"Admission Session Master"},
  {name:"Admission Cancellation Reason Master"}
 ]},
 { name:"Examination", icon:"🧾", items:[
  {name:"Examination Type Master",table:"exams",module:"Examinations",note:"Manage existing ERP records"},
  {name:"Examination Category Master",table:"exams",module:"Examinations",note:"Manage existing ERP records"},
  {name:"Examination Term Master"},
  {name:"Examination Group Master"},
  {name:"Assessment Type Master"},
  {name:"Assessment Method Master"},
  {name:"Question Paper Type Master"},
  {name:"Marks Entry Type Master"},
  {name:"Practical / Theory Type Master"},
  {name:"Exam Room Master"},
  {name:"Exam Session Master"},
  {name:"Result Status Master"},
  {name:"Result Remarks Master"},
  {name:"Absence Reason Master"},
  {name:"Grace Marks Reason Master"},
  {name:"Grade Scale Master"},
  {name:"Grade Configuration Master"},
  {name:"Rank Calculation Configuration"}
 ]},
 { name:"Fees & Finance", icon:"₹", items:[
  {name:"Fee Category Master"},
  {name:"Fee Type Master"},
  {name:"Fee Head Master",table:"fee_structures",module:"Fees",note:"Manage existing ERP records"},
  {name:"Fee Group Master",table:"fee_structures",module:"Fees",note:"Manage existing ERP records"},
  {name:"Fee Frequency Master"},
  {name:"Fee Installment Master"},
  {name:"Payment Mode Master"},
  {name:"Payment Gateway Master"},
  {name:"Bank Master"},
  {name:"Bank Account Master"},
  {name:"Discount Type Master"},
  {name:"Scholarship Type Master"},
  {name:"Late Fee Rule Master"},
  {name:"Fine Type Master"},
  {name:"Concession Reason Master"},
  {name:"Refund Reason Master"},
  {name:"Receipt Type Master"},
  {name:"Voucher Type Master"},
  {name:"Expense Category Master"},
  {name:"Income Category Master"},
  {name:"Financial Year Master"},
  {name:"Tax Category Master"}
 ]},
 { name:"Attendance & Leave", icon:"📅", items:[
  {name:"Attendance Status Master"},
  {name:"Attendance Type Master"},
  {name:"Attendance Mode Master"},
  {name:"Leave Type Master"},
  {name:"Leave Category Master"},
  {name:"Leave Approval Status Master"},
  {name:"Holiday Type Master"},
  {name:"Late Arrival Reason Master"},
  {name:"Early Departure Reason Master"},
  {name:"Miss Punch Reason Master"},
  {name:"Attendance Shift Master"},
  {name:"Weekly Off Master"}
 ]},
 { name:"HR & Employee", icon:"👥", items:[
  {name:"Department Master",table:"employees",module:"HR & Payroll",note:"Manage existing ERP records"},
  {name:"Designation Master",table:"employees",module:"HR & Payroll",note:"Manage existing ERP records"},
  {name:"Employee Category Master",table:"employees",module:"HR & Payroll",note:"Manage existing ERP records"},
  {name:"Employee Type Master"},
  {name:"Employment Type Master"},
  {name:"Qualification Master"},
  {name:"Specialization Master"},
  {name:"Experience Category Master"},
  {name:"Salary Component Master"},
  {name:"Allowance Type Master"},
  {name:"Deduction Type Master"},
  {name:"Payroll Frequency Master"},
  {name:"Salary Structure Master"},
  {name:"Bank Account Type Master"},
  {name:"Employee Document Type Master"},
  {name:"Performance Rating Master"},
  {name:"Appraisal Category Master"},
  {name:"Training Category Master"},
  {name:"Resignation Reason Master"},
  {name:"Termination Reason Master"}
 ]},
 { name:"Timetable", icon:"🕒", items:[
  {name:"Period Type Master"},
  {name:"Period Timing Master"},
  {name:"Break Type Master"},
  {name:"Room Type Master"},
  {name:"Classroom Master"},
  {name:"Laboratory Master"},
  {name:"Subject Allocation Master"},
  {name:"Teacher Allocation Master"},
  {name:"Timetable Template Master"},
  {name:"Substitution Reason Master"}
 ]},
 { name:"Library", icon:"📖", items:[
  {name:"Book Category Master",table:"library_books",module:"Library",note:"Manage existing ERP records"},
  {name:"Book Subject Master",table:"library_books",module:"Library",note:"Manage existing ERP records"},
  {name:"Author Master"},
  {name:"Publisher Master"},
  {name:"Language Master"},
  {name:"Book Type Master"},
  {name:"Book Rack Master"},
  {name:"Book Location Master"},
  {name:"Membership Type Master"},
  {name:"Library Fine Type Master"}
 ]},
 { name:"Transport", icon:"🚌", items:[
  {name:"Vehicle Type Master"},
  {name:"Vehicle Category Master"},
  {name:"Vehicle Master"},
  {name:"Route Master",table:"transport_routes",module:"Transport",note:"Manage existing ERP records"},
  {name:"Route Stop Master"},
  {name:"Transport Zone Master"},
  {name:"Driver Master"},
  {name:"Helper Master"},
  {name:"Fuel Type Master"},
  {name:"Vehicle Document Type Master"},
  {name:"Vehicle Maintenance Type Master"},
  {name:"Transport Fee Category Master"}
 ]},
 { name:"Hostel", icon:"🏠", items:[
  {name:"Hostel Type Master"},
  {name:"Hostel Building Master",table:"hostel_blocks",module:"Hostel Blocks",note:"Manage existing ERP records"},
  {name:"Room Type Master"},
  {name:"Room Category Master"},
  {name:"Bed Type Master"},
  {name:"Mess Category Master"},
  {name:"Hostel Fee Type Master"},
  {name:"Hostel Visitor Type Master"},
  {name:"Hostel Allocation Status Master"}
 ]},
 { name:"Inventory & Purchase", icon:"📦", items:[
  {name:"Item Category Master",table:"inventory_items",module:"Inventory",note:"Manage existing ERP records"},
  {name:"Item Subcategory Master"},
  {name:"Item Master",table:"inventory_items",module:"Inventory",note:"Manage existing ERP records"},
  {name:"Unit of Measurement Master"},
  {name:"Brand Master"},
  {name:"Supplier Master",table:"vendors",module:"Vendor GST & TDS",note:"Manage existing ERP records"},
  {name:"Vendor Category Master",table:"vendors",module:"Vendor GST & TDS",note:"Manage existing ERP records"},
  {name:"Purchase Type Master"},
  {name:"Stock Transaction Type Master"},
  {name:"Store / Warehouse Master"},
  {name:"Stock Location Master"},
  {name:"Asset Category Master"},
  {name:"Asset Condition Master"},
  {name:"Asset Status Master"}
 ]},
 { name:"Communication", icon:"💬", items:[
  {name:"Notice Category Master"},
  {name:"Message Type Master"},
  {name:"Notification Type Master"},
  {name:"Communication Channel Master"},
  {name:"SMS Template Master"},
  {name:"Email Template Master"},
  {name:"WhatsApp Template Master"},
  {name:"Parent Query Category Master"},
  {name:"Query Priority Master"},
  {name:"Query Status Master"},
  {name:"PTM Meeting Type Master"},
  {name:"Meeting Status Master"}
 ]},
 { name:"General Configuration", icon:"⚙️", items:[
  {name:"Country Master"},
  {name:"State Master"},
  {name:"District Master"},
  {name:"City Master"},
  {name:"PIN Code Master"},
  {name:"Currency Master"},
  {name:"Language Master"},
  {name:"Time Zone Master"},
  {name:"Document Type Master"},
  {name:"Identification Type Master"},
  {name:"Relationship Master"},
  {name:"Marital Status Master"},
  {name:"Occupation Master"},
  {name:"Designation Master",table:"employees",module:"HR & Payroll",note:"Manage existing ERP records"},
  {name:"Status Master"},
  {name:"Priority Master"},
  {name:"Reason Master"}
 ]}
]
function MasterRecords({schoolId,selectedDefinition}:{schoolId:string;selectedDefinition:{category:string;master:string}|null}) {
 const [category,setCategory]=useState(categories[0].name),[master,setMaster]=useState(categories[0].items[0].name)
 const [rows,setRows]=useState<any[]>([]),[all,setAll]=useState<any[]>([]),[search,setSearch]=useState(''),[status,setStatus]=useState('all')
 const [editing,setEditing]=useState<any>(null),[name,setName]=useState(''),[code,setCode]=useState(''),[description,setDescription]=useState(''),[order,setOrder]=useState('0'),[active,setActive]=useState('active')
 const [show,setShow]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState(''),[componentKind,setComponentKind]=useState<'earning'|'deduction'>('earning')
 const [audit,setAudit]=useState<any[]>([]),[page,setPage]=useState(1);const fileRef=useRef<HTMLInputElement>(null);const panelRef=useRef<HTMLElement>(null);const pageSize=10
 const group=categories.find(x=>x.name===category)||categories[0], item=group.items.find(x=>x.name===master)||group.items[0]
 const key=(v:string)=>v.toLowerCase().replace(/\\s+master$/,'').replace(/[^a-z0-9]+/g,'_').replace(/^_|_$/g,'')
 const categoryKey=key(category),masterKey=key(master)
 const load=async()=>{if(!schoolId)return;let {data,error}=await db.from('school_lookup_masters').select('*').eq('school_id',schoolId).order('display_order').order('master_name');if(error){setError(error.message);return}let current=(data||[]).filter((x:any)=>x.category_key===categoryKey&&x.master_key===masterKey);if(!current.length&&categoryKey==='hr_employee'&&masterKey==='salary_component'){const starters=[{name:'Basic Salary',code:'BASIC',description:'[EARNING] Core fixed salary earning; configure the amount in the employee salary structure.'},{name:'House Rent Allowance',code:'HRA',description:'[EARNING] Earning component; configure eligibility and amount in the salary structure.'},{name:'Dearness Allowance',code:'DA',description:'[EARNING] Earning component; configure applicable amount in the salary structure.'},{name:'Travel Allowance',code:'TA',description:'[EARNING] Earning component; configure applicable amount in the salary structure.'},{name:'Medical Allowance',code:'MED',description:'[EARNING] Earning component; configure applicable amount in the salary structure.'},{name:'Special Allowance',code:'SPECIAL',description:'[EARNING] Earning component; configure applicable amount in the salary structure.'},{name:'Provident Fund',code:'PF',description:'[DEDUCTION] Deduction component; statutory applicability and rates must be configured and verified separately.'},{name:'Employee State Insurance',code:'ESI',description:'[DEDUCTION] Deduction component; statutory applicability and rates must be configured and verified separately.'},{name:'Professional Tax',code:'PT',description:'[DEDUCTION] Deduction component; state-specific rules and slabs must be configured and verified separately.'},{name:'Income Tax / TDS',code:'TDS',description:'[DEDUCTION] Deduction component; calculate only after verified tax declarations and current rules.'}];const user=(await db.auth.getUser()).data.user?.id||null;const seeded=await db.from('school_lookup_masters').insert(starters.map((x,index)=>({school_id:schoolId,category_key:categoryKey,master_key:masterKey,master_name:x.name,master_code:x.code,description:x.description,display_order:index+1,status:'active',created_by:user,updated_by:user})));if(seeded.error){setError(seeded.error.message);return}({data,error}=await db.from('school_lookup_masters').select('*').eq('school_id',schoolId).order('display_order').order('master_name'));if(error){setError(error.message);return}current=(data||[]).filter((x:any)=>x.category_key===categoryKey&&x.master_key===masterKey)}setAll(data||[]);setRows(current);const log=await db.from('school_master_audit_logs').select('*').eq('school_id',schoolId).eq('category_key',categoryKey).eq('master_key',masterKey).order('created_at',{ascending:false}).limit(12);if(!log.error)setAudit(log.data||[])}
 useEffect(()=>{void load()},[schoolId,categoryKey,masterKey])
 useEffect(()=>{if(!selectedDefinition)return;setCategory(selectedDefinition.category);setMaster(selectedDefinition.master);panelRef.current?.scrollIntoView({behavior:'smooth',block:'start'})},[selectedDefinition])
 const filtered=rows.filter(x=>(x.master_name+' '+(x.master_code||'')+' '+(x.description||'')).toLowerCase().includes(search.toLowerCase())&&(status==='all'||x.status===status))
 const open=(row:any=null)=>{setPage(1);setEditing(row);setName(row?.master_name||'');setCode(row?.master_code||'');setDescription(String(row?.description||'').replace(/^\\[(EARNING|DEDUCTION)\\]\\s*/i,''));setComponentKind(String(row?.description||'').startsWith('[DEDUCTION]')?'deduction':'earning');setOrder(String(row?.display_order??rows.length+1));setActive(row?.status||'active');setError('');setShow(true)}
 const save=async(e:FormEvent)=>{e.preventDefault();if(!name.trim())return;setBusy(true);setError('')
  let q=db.from('school_lookup_masters').select('id').eq('school_id',schoolId).eq('category_key',categoryKey).eq('master_key',masterKey).ilike('master_name',name.trim());if(editing)q=q.neq('id',editing.id)
  const dup=await q.limit(1);if(dup.error||dup.data?.length){setError(dup.error?.message||'This master already exists.');setBusy(false);return}
  const user=(await db.auth.getUser()).data.user?.id||null
  const payload={school_id:schoolId,category_key:categoryKey,master_key:masterKey,master_name:name.trim(),master_code:code.trim()||null,description:(categoryKey==='hr_employee'&&masterKey==='salary_component'?'['+componentKind.toUpperCase()+'] ':'')+(description.trim()||''),display_order:Number(order)||0,status:active,updated_by:user,updated_at:new Date().toISOString()}
  const result=editing?await db.from('school_lookup_masters').update(payload).eq('id',editing.id).eq('school_id',schoolId):await db.from('school_lookup_masters').insert({...payload,created_by:user})
  if(result.error)setError(result.error.message);else{setNotice(editing?'Master updated.':'Master created.');setShow(false);await load()}setBusy(false)
 }
 const toggle=async(row:any)=>{const {error}=await db.from('school_lookup_masters').update({status:row.status==='active'?'inactive':'active',updated_at:new Date().toISOString()}).eq('id',row.id).eq('school_id',schoolId);if(error)setError(error.message);else void load()}
 const importCsv=async(file:File)=>{setBusy(true);setError('');try{const raw=(await file.text()).replace(/^\uFEFF/,'');const lines=raw.split(/\r?\n/).filter(x=>x.trim());if(lines.length<2)throw new Error('CSV needs a header and at least one row.');const parse=(line:string)=>{const out:string[]=[];let cell='',quoted=false;for(let i=0;i<line.length;i++){const ch=line[i];if(ch==='"'&&line[i+1]==='"'&&quoted){cell+='"';i++}else if(ch==='"')quoted=!quoted;else if(ch===','&&!quoted){out.push(cell);cell=''}else cell+=ch}out.push(cell);return out};const headers=parse(lines[0]).map(x=>x.trim().toLowerCase());const ni=headers.indexOf('name');if(ni<0)throw new Error('CSV must contain a Name column.');const ci=headers.indexOf('code'),di=headers.indexOf('description'),oi=headers.indexOf('display order'),ti=headers.indexOf('component type');const seen=new Set<string>();const records=lines.slice(1).map(parse).filter(x=>x[ni]?.trim()).map(x=>({school_id:schoolId,category_key:categoryKey,master_key:masterKey,master_name:x[ni].trim(),master_code:ci>=0?x[ci]?.trim()||null:null,description:di>=0?((categoryKey==='hr_employee'&&masterKey==='salary_component'?'['+(ti>=0&&String(x[ti]||'').trim().toLowerCase()==='deduction'?'DEDUCTION':'EARNING')+'] ':'')+(x[di]?.trim()||'')):((categoryKey==='hr_employee'&&masterKey==='salary_component'?'[EARNING] ':'' )||null),display_order:oi>=0?Math.max(0,Number(x[oi])||0):0,status:'active'}));for(const row of records){const k=row.master_name.toLocaleLowerCase();if(seen.has(k))throw new Error('Duplicate name inside CSV: '+row.master_name);seen.add(k)}if(!records.length)throw new Error('No valid rows found.');const existing=await db.from('school_lookup_masters').select('master_name').eq('school_id',schoolId).eq('category_key',categoryKey).eq('master_key',masterKey);if(existing.error)throw existing.error;const known=new Set((existing.data||[]).map(x=>x.master_name.toLocaleLowerCase()));const fresh=records.filter(x=>!known.has(x.master_name.toLocaleLowerCase()));if(!fresh.length)throw new Error('All CSV records already exist.');const result=await db.from('school_lookup_masters').insert(fresh);if(result.error)throw result.error;setNotice(fresh.length+' records imported. Existing duplicates skipped.');await load()}catch(e){setError(e instanceof Error?e.message:'CSV import failed.')}finally{setBusy(false)}}
 const exportCsv=()=>{const q=(v:any)=>'"'+String(v??'').replace(/"/g,'""')+'"';const isSalaryComponent=categoryKey==='hr_employee'&&masterKey==='salary_component';const lines=[isSalaryComponent?['Code','Name','Component Type','Description','Display Order','Status']:['Code','Name','Description','Display Order','Status'],...filtered.map(x=>isSalaryComponent?[x.master_code,x.master_name,String(x.description||'').startsWith('[DEDUCTION]')?'Deduction':'Earning',String(x.description||'').replace(/^\\[(EARNING|DEDUCTION)\\]\\s*/i,''),x.display_order,x.status]:[x.master_code,x.master_name,x.description,x.display_order,x.status])];const blob=new Blob(['\\uFEFF'+lines.map(x=>x.map(q).join(',')).join('\\r\\n')],{type:'text/csv;charset=utf-8'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=masterKey+'-masters.csv';a.click();URL.revokeObjectURL(url)}
 const pageCount=Math.max(1,Math.ceil(filtered.length/pageSize));const pageRows=filtered.slice((page-1)*pageSize,page*pageSize)
 return <section ref={panelRef} id="master-record-editor" className="panel master-records-panel"><div className="panel-head"><div><h3>Master Records · Create & Edit</h3><p className="muted">School-specific reusable reference records. Existing operational tables remain unchanged.</p></div><button className="primary" onClick={()=>open()}>＋ Add Master</button></div>
 <div className="master-toolbar"><label>Category<select value={category} onChange={e=>{const g=categories.find(x=>x.name===e.target.value)!;setCategory(e.target.value);setMaster(g.items[0].name);setSearch('')}}>{categories.map(x=><option key={x.name}>{x.name}</option>)}</select></label><label>Master type<select value={master} onChange={e=>setMaster(e.target.value)}>{group.items.map(x=><option key={x.name}>{x.name}</option>)}</select></label><label>Search<input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Name or code"/></label><label>Status<select value={status} onChange={e=>setStatus(e.target.value)}><option value="all">All</option><option value="active">Active</option><option value="inactive">Inactive</option></select></label></div>
 {notice&&<p className="notice">{notice}</p>}{error&&<p className="error">{error}</p>}
 <div className="master-actions"><span>{filtered.length} matching · {all.length} total records</span><div><button className="secondary" onClick={exportCsv}>↓ Export CSV</button><button className="secondary" onClick={()=>fileRef.current?.click()} disabled={busy}>↑ Import CSV</button><input ref={fileRef} type="file" accept=".csv,text/csv" hidden onChange={e=>{const f=e.target.files?.[0];if(f)void importCsv(f);e.currentTarget.value=""}}/></div></div>
 <div className="table-wrap"><DataTable name="master-records"><thead><tr><th>Sr.</th><th>Code</th>{categoryKey==='hr_employee'&&masterKey==='salary_component'&&<th>Component Type</th>}<th>Name</th><th>Description</th><th>Order</th><th>Status</th><th>Actions</th></tr></thead><tbody>{pageRows.map((x,i)=><tr key={x.id}><td>{(page-1)*pageSize+i+1}</td><td>{x.master_code||'—'}</td>{categoryKey==='hr_employee'&&masterKey==='salary_component'&&<td><span className={'master-status '+(String(x.description||'').startsWith('[DEDUCTION]')?'inactive':'active')}>{String(x.description||'').startsWith('[DEDUCTION]')?'Deduction':'Earning'}</span></td>}<td><b>{x.master_name}</b></td><td>{x.description||'—'}</td><td>{x.display_order}</td><td><span className={'master-status '+x.status}>{x.status}</span></td><td><div className="actions"><button className="secondary" onClick={()=>open(x)}>View / Edit</button><button className="secondary" onClick={()=>void toggle(x)}>{x.status==='active'?'Deactivate':'Activate'}</button></div></td></tr>)}</tbody></DataTable></div>
 {!filtered.length&&<p className="empty">No records for this master yet. Add the first reusable record.</p>}
 <div className="master-pagination"><span>Page {page} of {pageCount}</span><div><button className="secondary" disabled={page<=1} onClick={()=>setPage(p=>Math.max(1,p-1))}>Previous</button><button className="secondary" disabled={page>=pageCount} onClick={()=>setPage(p=>Math.min(pageCount,p+1))}>Next</button></div></div><section className="master-audit"><h4>Recent change history</h4>{audit.length?audit.map(x=><div key={x.id}><b>{x.action}</b><span>{new Date(x.created_at).toLocaleString("en-IN")}</span></div>):<p className="muted">No changes recorded for this master yet.</p>}</section><p className="muted">Inactive records are retained for historical use. Deletion is withheld until module-level foreign-key usage checks are wired, preventing accidental loss of referenced master data.</p>
 {show&&<div className="modal-backdrop"><form className="modal master-record-form" onSubmit={save}><div className="panel-head"><div><span className="eyebrow">{editing?'EDIT MASTER':'NEW MASTER'}</span><h3>{editing?'Update':'Create'} {master}</h3></div><button type="button" className="close" onClick={()=>setShow(false)}>×</button></div><label>Master name *<input required maxLength={120} value={name} onChange={e=>setName(e.target.value)}/></label><label>Master code<input maxLength={40} value={code} onChange={e=>setCode(e.target.value)}/></label>{categoryKey==='hr_employee'&&masterKey==='salary_component'&&<label>Component Type<select value={componentKind} onChange={e=>setComponentKind(e.target.value as 'earning'|'deduction')}><option value="earning">Earning</option><option value="deduction">Deduction</option></select></label>}<label>Description<textarea rows={3} value={description} onChange={e=>setDescription(e.target.value)}/></label><div className="form-grid"><label>Display order<input type="number" min="0" value={order} onChange={e=>setOrder(e.target.value)}/></label><label>Status<select value={active} onChange={e=>setActive(e.target.value)}><option value="active">Active</option><option value="inactive">Inactive</option></select></label></div>{error&&<p className="error">{error}</p>}<div className="actions"><button type="button" className="secondary" onClick={()=>setShow(false)}>Cancel</button><button className="primary" disabled={busy}>{busy?'Saving…':editing?'Update master':'Save master'}</button></div></form></div>}
 </section>
}


function masterModuleForCategory(category:string):string {
 const routes:Record<string,string>={
  "School & Organization":"Settings",
  "Academic":"Academics",
  "Student":"Students",
  "Admission":"Admissions",
  "Examination":"Examinations",
  "Fees & Finance":"Fees",
  "Attendance & Leave":"Attendance",
  "HR & Employee":"HR & Payroll",
  "Timetable":"Timetable",
  "Library":"Library",
  "Transport":"Transport",
  "Hostel":"Hostel Blocks",
  "Inventory & Purchase":"Inventory",
  "Communication":"AI Automation",
  "General Configuration":"Settings"
 }
 return routes[category]||"Settings"
}

export default function MasterManagement({schoolId,onNavigate}:{schoolId:string;onNavigate:(module:string)=>void}) {
 const [counts,setCounts]=useState<Record<string,number>>({})
 const [search,setSearch]=useState('')
 const [selected,setSelected]=useState('All')
 const [busy,setBusy]=useState(false)
 const [error,setError]=useState('')
 const [focusMaster,setFocusMaster]=useState<{category:string;master:string}|null>(null)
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
  <div className="stats-grid master-stats"><article className="stat-card"><span>Master Categories</span><strong>{categories.length}</strong></article><article className="stat-card"><span>Connected Masters</span><strong>{totalMapped}</strong></article><article className="stat-card"><span>Current Records</span><strong>{busy?'…':totalRecords.toLocaleString('en-IN')}</strong></article><article className="stat-card"><span>Central Lookup Masters</span><strong>{categories.reduce((n,c)=>n+c.items.filter(i=>!i.table).length,0)}</strong></article></div>
  <MasterRecords schoolId={schoolId} selectedDefinition={focusMaster} />\n  <section className="panel"><div className="panel-head"><div><h3>Find a master</h3><p className="muted">Search all categories or filter by functional area.</p></div><input className="master-search" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search master name…" /></div>
   <div className="master-filters"><button className={selected==='All'?'active':''} onClick={()=>setSelected('All')}>All categories</button>{categories.map(c=><button key={c.name} className={selected===c.name?'active':''} onClick={()=>setSelected(c.name)}>{c.name}</button>)}</div>
   {error&&<p className="error">{error}</p>}
   <div className="master-category-grid">{filtered.map(category=><article className="master-category" key={category.name}><div className="master-category-title"><span>{category.icon}</span><div><h3>{category.name}</h3><small>{category.items.length} master definitions</small></div></div><div className="master-item-list">{category.items.filter(i=>i.name.toLowerCase().includes(search.toLowerCase())).map(item=><div className="master-item" key={item.name}><div><strong>{item.name}</strong><small>{item.table?(busy?'Loading count…':`${(counts[item.table]||0).toLocaleString('en-IN')} records · Connected`):item.note}</small></div><div className="actions"><button className="secondary tiny-action" onClick={()=>onNavigate(item.module||masterModuleForCategory(category.name))}>Open module</button><button className="secondary tiny-action" onClick={()=>setFocusMaster({category:category.name,master:item.name})}>Manage records</button></div></div>)}</div></article>)}</div>
   {!filtered.length&&<p className="empty">No master definitions match your search.</p>}
  </section>
 </div>
}

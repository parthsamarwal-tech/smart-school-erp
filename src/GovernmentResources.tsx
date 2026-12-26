import { useMemo, useState } from 'react'

type Resource = { category:string; name:string; description:string; url:string; tags:string[] }
const resources:Resource[] = [
 {category:'Rajasthan · State portals',name:'Shala Darpan',description:'Rajasthan school education services, school information and department workflows.',url:'https://rajshaladarpan.nic.in/',tags:['Rajasthan','School education','Staff','Students']},
 {category:'Rajasthan · State portals',name:'Rajasthan Education Department',description:'Official state education department information and notices.',url:'https://education.rajasthan.gov.in/',tags:['Rajasthan','Department','Notices']},
 {category:'Rajasthan · State portals',name:'Rajasthan Board of Secondary Education (RBSE)',description:'Board examinations, results, academic notices and affiliated-school information.',url:'https://rajeduboard.rajasthan.gov.in/',tags:['Rajasthan','Board','Examination','Results']},
 {category:'Rajasthan · State portals',name:'Rajasthan SSO',description:'Single Sign-On gateway for eligible Rajasthan government services. Use your authorised school credentials.',url:'https://sso.rajasthan.gov.in/',tags:['Rajasthan','SSO','Login']},
 {category:'Rajasthan · State portals',name:'Rajasthan Samagra Shiksha',description:'State implementation and programme information for school education.',url:'https://rajsmsa.nic.in/',tags:['Rajasthan','Samagra Shiksha','Schemes']},
 {category:'Central · School education',name:'UDISE+',description:'Unified District Information System for Education Plus: school profile, student and teacher data reporting.',url:'https://udiseplus.gov.in/',tags:['Central','UDISE','School data','Annual data']},
 {category:'Central · School education',name:'Ministry of Education',description:'Government of India school education policies, circulars, schemes and announcements.',url:'https://www.education.gov.in/',tags:['Central','Ministry','Policy','Circulars']},
 {category:'Central · School education',name:'Samagra Shiksha',description:'Centrally sponsored school education programme information and resources.',url:'https://samagra.education.gov.in/',tags:['Central','Schemes','School education']},
 {category:'Central · School education',name:'PM POSHAN',description:'Official programme resources and guidance for school meal implementation.',url:'https://pmposhan.education.gov.in/',tags:['Central','Mid-day meal','Nutrition']},
 {category:'Central · School education',name:'National Scholarship Portal',description:'Government scholarship application and verification portal.',url:'https://scholarships.gov.in/',tags:['Central','Scholarship','Students']},
 {category:'Boards & academic resources',name:'CBSE',description:'Affiliation, examination, curriculum, circulars and school resources.',url:'https://www.cbse.gov.in/',tags:['CBSE','Affiliation','Examination','Circulars']},
 {category:'Boards & academic resources',name:'NCERT',description:'National curriculum framework, textbooks, learning resources and publications.',url:'https://ncert.nic.in/',tags:['NCERT','Curriculum','Textbooks']},
 {category:'Boards & academic resources',name:'National Testing Agency (NTA)',description:'Official examination notices, information bulletins and candidate services.',url:'https://nta.ac.in/',tags:['Examination','NTA','Notices']},
 {category:'Compliance & identity',name:'APAAR / Academic Bank of Credits',description:'Official academic identity and related programme information. Follow current eligibility and consent rules.',url:'https://apaar.education.gov.in/',tags:['APAAR','Student identity','Academic records']},
 {category:'Compliance & identity',name:'DigiLocker',description:'Government digital document wallet for issued documents and verification.',url:'https://www.digilocker.gov.in/',tags:['Documents','Verification','Students']},
 {category:'Compliance & identity',name:'AISHE',description:'All India Survey on Higher Education portal; relevant to eligible higher-education institutions.',url:'https://aishe.gov.in/',tags:['AISHE','Higher education','Data']},
 {category:'Compliance & identity',name:'POSH e-Box',description:'Government of India resource for reporting and information on workplace sexual harassment.',url:'https://shebox.wcd.gov.in/',tags:['Workplace','POSH','Compliance']},
 {category:'Compliance & identity',name:'POCSO e-Box',description:'Government child-protection reporting resource. Use official child-safety procedures for urgent cases.',url:'https://ncpcr.gov.in/',tags:['Child safety','POCSO','Protection']}
]
const categories=[...new Set(resources.map(x=>x.category))]
export default function GovernmentResources(){
 const [search,setSearch]=useState('')
 const [category,setCategory]=useState('All')
 const filtered=useMemo(()=>resources.filter(r=>(category==='All'||r.category===category)&&[r.name,r.description,r.category,...r.tags].join(' ').toLowerCase().includes(search.toLowerCase())),[search,category])
 return <section className="gov-resources">
  <div className="gov-hero"><div><span className="gov-kicker">OFFICIAL PUBLIC SERVICES DIRECTORY</span><h2>Government & Education Portals</h2><p>Open official government portals and their authorised school, staff, student or institution login options from one place.</p></div><div className="gov-hero-mark">🏛</div></div>
  <div className="gov-notice"><strong>Official access:</strong> Select a portal to open its government website. Where a portal provides separate School, Staff, Student or Institution login, choose the login matching your authorised role on that official page. Smart School ERP does not collect government passwords or submit forms on your behalf.</div>
  <div className="gov-toolbar"><input aria-label="Search government portals" placeholder="Search by portal, service or keyword…" value={search} onChange={e=>setSearch(e.target.value)}/><select aria-label="Filter portal category" value={category} onChange={e=>setCategory(e.target.value)}><option>All</option>{categories.map(x=><option key={x}>{x}</option>)}</select><span>{filtered.length} portals</span></div>
  {filtered.length? <div className="gov-grid">{filtered.map(r=><article className="gov-card" key={r.name}><div className="gov-card-top"><span className="gov-card-icon">↗</span><span className="gov-category">{r.category}</span></div><h3>{r.name}</h3><p>{r.description}</p><div className="gov-tags">{r.tags.slice(0,4).map(t=><span key={t}>{t}</span>)}</div><a href={r.url} target="_blank" rel="noopener noreferrer">Open official login / portal <span aria-hidden="true">↗</span></a></article>)}</div>:<div className="gov-empty">No portals match your search. Try another keyword or choose All categories.</div>}
  <p className="gov-footnote">Portal links are provided for convenience and may change. Government websites are independently operated; availability and authentication are controlled by the respective departments.</p>
 </section>
}

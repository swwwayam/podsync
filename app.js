import {createSeed} from './seed.js';
import {prepareAction} from './assistant-actions.js';
import {monthDates, weekday, required, dayStatus, generate, validate, recommendations, simulateLeave, weekStart} from './engine.js';

const paths={
  overview:'<rect x="3" y="3" width="8" height="8" rx="2"/><rect x="13" y="3" width="8" height="8" rx="2"/><rect x="3" y="13" width="8" height="8" rx="2"/><rect x="13" y="13" width="8" height="8" rx="2"/>',
  calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M16 3v4M8 3v4M3 10h18"/>',
  coverage:'<path d="M3 19h18M5 16V9m5 7V5m5 11v-5m5 5V3"/>',
  alert:'<path d="M10.3 4.7 2.7 18a2 2 0 0 0 1.7 3h15.2a2 2 0 0 0 1.7-3L13.7 4.7a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4m0 4h.01"/>',
  users:'<path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="10" cy="7" r="4"/><path d="M20 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>',
  sliders:'<path d="M4 7h10m4 0h2M4 17h2m4 0h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
  flask:'<path d="M9 3h6m-5 0v7l-6 9a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2l-6-9V3M7 16h10"/>',
  chevron:'<path d="m9 18 6-6-6-6"/>', down:'<path d="m6 9 6 6 6-6"/>',
  refresh:'<path d="M20 7v5h-5M4 17v-5h5"/><path d="M5.5 9a8 8 0 0 1 13-2L20 12M4 12l1.5 5a8 8 0 0 0 13-2"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon:'<path d="M20.9 13A9 9 0 0 1 11 3.1 9 9 0 1 0 20.9 13Z"/>',
  check:'<path d="m5 12 4 4L19 6"/>', shield:'<path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z"/><path d="m9 12 2 2 4-4"/>',
  download:'<path d="M12 3v12m-5-5 5 5 5-5M4 17v3h16v-3"/>',
  database:'<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v7c0 4 16 4 16 0V5M4 12v7c0 4 16 4 16 0v-7"/>',
  plus:'<path d="M12 5v14M5 12h14"/>', close:'<path d="m6 6 12 12M18 6 6 18"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  layers:'<path d="m12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5m-18 4 9 5 9-5"/>'
};
const icon=(name,size=20)=>'<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+(paths[name]||'')+'</svg>';
const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const key='roster-workspace-v1';
function initial() {
  const data=createSeed(), month='2027-01';
  return {data,month,rosters:{[month]:generate(data,month)},theme:'dark'};
}
let state;
try { state=JSON.parse(localStorage.getItem(key)) || initial(); } catch { state=initial(); }
let page='overview', brandFilter='all', rosterFilter='all', perspective='Company', teamTab='employees', scenario=null, issueLimit=50;
const app=document.querySelector('#app'), modal=document.querySelector('#modal');
const roster=()=>state.rosters[state.month];
const result=()=>validate(state.data,roster());
const save=()=>{try {localStorage.setItem(key,JSON.stringify(state));} catch {toast('Browser storage is unavailable. Changes will last for this session.');}};
let toastTimer;
function toast(message) {
  const el=document.querySelector('#toast'); el.textContent=message; el.classList.add('visible');
  clearTimeout(toastTimer); toastTimer=setTimeout(()=>el.classList.remove('visible'),3000);
}
const monthName=m=>new Intl.DateTimeFormat('en',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(m+'-01T12:00:00Z'));
const shortDate=d=>new Intl.DateTimeFormat('en',{day:'numeric',month:'short',timeZone:'UTC'}).format(new Date(d+'T12:00:00Z'));
const weekdayName=d=>['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][weekday(d)];
const emp=id=>state.data.employees.find(e=>e.id===id);
const proc=id=>state.data.processes.find(p=>p.id===id);
const brand=id=>state.data.brands.find(b=>b.id===id);
const processLabel=id=>{const p=proc(id);return p?(brand(p.brandId)?.name||'Unknown')+' · '+p.type:'Unknown process';};
const navItems=[['overview','Dashboard','overview'],['roster','Roster Grid','calendar'],['coverage','Coverage Heatmap','coverage'],['conflicts','Conflicts','alert'],['team','Master Data','users'],['simulator','Leave Simulator','flask']];
function button(label,action,ico='',cls='secondary',extra='') {
  return '<button class="button '+cls+'" data-action="'+action+'" '+extra+'>'+(ico?icon(ico,17):'')+escape(label)+'</button>';
}
function option(value,label,selected) {return '<option value="'+escape(value)+'" '+(value===selected?'selected':'')+'>'+escape(label)+'</option>';}
function monthControls() {
  return '<div class="toolbar-actions"><label class="month-select">'+icon('calendar',18)+'<input aria-label="Roster month" type="month" id="month" value="'+state.month+'"></label></div>';
}
function shell(content,validation) {
  document.documentElement.dataset.theme=state.theme;
  const current=navItems.find(n=>n[0]===page);
  return '<div class="win"><aside class="sb"><div class="app">Podsync</div>'+
    '<nav aria-label="Main navigation">'+navItems.map(([id,label])=>
    '<button class="'+(id===page?'on':'')+'" data-nav="'+id+'" '+(id===page?'aria-current="page"':'')+'><span>'+label+'</span>'+
    (id==='conflicts'?'<b class="bd '+(validation.issues.length?'':'z')+'">'+validation.issues.length+'</b>':'')+'</button>').join('')+'</nav>'+
    '<div class="usr">Operations · Demo workspace</div></aside>'+
    '<section class="ct"><header class="tb"><div class="ttl">'+current[1]+' — Podsync</div><div class="acts">'+
    '<div class="seg theme-switch" aria-label="Color theme"><button data-action="theme-dark" class="'+(state.theme==='dark'?'on':'')+'">Dark</button><button data-action="theme-light" class="'+(state.theme==='light'?'on':'')+'">Light</button></div>'+
    button('Generate roster','generate','','secondary')+button('Publish','publish','','primary',validation.issues.length?'disabled':'')+
    '</div></header><main class="v pad">'+content+'</main></section></div>';
}
function heading(title,sub,actions='') {
  return '<div class="page-heading"><div><h1>'+title+'</h1><p>'+sub+'</p></div>'+actions+'</div>';
}
function hero() {
  const dates=monthDates(state.month);
  const art='<svg class="hero-art" viewBox="0 0 480 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs>'+
    '<linearGradient id="r1" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#a9c9ff"/><stop offset=".36" stop-color="#7388ff"/><stop offset=".7" stop-color="#b2a1ff"/><stop offset="1" stop-color="#e4b9ff"/></linearGradient>'+
    '<linearGradient id="r2" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#d4ddff"/><stop offset=".3" stop-color="#8c8bff"/><stop offset=".62" stop-color="#5469e9"/><stop offset="1" stop-color="#a9a4ff"/></linearGradient>'+
    '<linearGradient id="fade"><stop stop-color="#6374db" stop-opacity="0"/><stop offset="1" stop-color="#b0a0ff" stop-opacity=".2"/></linearGradient></defs>'+
    '<path d="M-20 190 C65 150 77 28 184 23 C266 19 279 112 375 89 C424 78 448 28 504 2 L504 75 C451 105 423 160 356 153 C261 144 244 68 181 79 C107 92 93 205 2 228Z" fill="url(#r1)"/>'+
    '<path d="M-9 199 C80 163 99 70 171 64 C245 57 254 153 352 157 C417 161 462 106 505 92 L505 143 C460 161 421 203 354 202 C246 201 223 116 171 120 C110 126 98 205 30 231Z" fill="url(#r2)"/>'+
    '<path d="M-9 199 C80 163 99 70 171 64 C245 57 254 153 352 157 C417 161 462 106 505 92" fill="none" stroke="#e2ddff" stroke-opacity=".75" stroke-width="1.5"/>'+
    '<path d="M-10 187 C75 143 91 35 182 35 C268 35 280 125 376 101 C432 88 459 38 504 20" fill="none" stroke="#e2e7ff" stroke-opacity=".55" stroke-width="1.3"/></svg>';
  return '<section class="hero"><div class="hero-copy"><div class="hero-kicker"><span class="hero-dot"></span> PLANNING CYCLE</div><h2>'+monthName(state.month)+'</h2><p>'+dates.length+' days <span>·</span> '+state.data.pods.length+' pods <span>·</span> '+state.data.brands.length+' brands</p></div>'+art+'<span class="hero-status">'+icon('clock',14)+' '+escape(roster().status)+'</span></section>';
}
function spark(values,color) {
  const max=Math.max(...values,1), min=Math.min(...values,0);
  const pts=values.map((v,i)=>[i*92/Math.max(1,values.length-1),29-(v-min)/(max-min||1)*24]);
  return '<svg class="spark" viewBox="0 0 94 34" aria-hidden="true"><polyline points="'+pts.map(p=>p.join(',')).join(' ')+'" fill="none" stroke="'+color+'" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
}
function metrics(v) {
  const dates=monthDates(state.month);
  const daily=dates.map(d=>{const c=v.coverage.filter(x=>x.date===d);return c.reduce((s,x)=>s+Math.min(x.staffed,x.required),0)/Math.max(1,c.reduce((s,x)=>s+x.required,0));});
  const issueDaily=dates.map(d=>v.issues.filter(x=>x.date===d).length);
  const cards=[
    ['Coverage health',v.percent+'%','Required staffing fulfilled','shield','green',spark(daily,'#28a47c')],
    ['Blocking issues',v.issues.length,'Require review before publish','alert',v.issues.length?'amber':'green',spark(issueDaily,'#d39a35')],
    ['Team members',state.data.employees.length,state.data.pods.length+' operational pods','users','blue','']
  ];
  return '<div class="metrics">'+cards.map(([label,value,desc,ico,tone,chart])=>'<article class="metric"><div class="metric-top"><span class="metric-icon '+tone+'">'+icon(ico,20)+'</span>'+chart+'</div><div class="metric-value">'+value+'</div><strong>'+label+'</strong><p>'+desc+'</p></article>').join('')+'</div>';
}
function heatmap(v,full=false) {
  const dates=monthDates(state.month);
  const ps=state.data.processes.filter(p=>brandFilter==='all'||p.brandId===brandFilter);
  const shown=full?ps:ps.slice(0,6);
  const lookup=new Map(v.coverage.map(c=>[c.processId+'|'+c.date,c]));
  const rows=shown.map(p=>'<tr><th scope="row"><strong>'+escape(brand(p.brandId)?.name)+'</strong><span>'+escape(p.type)+'</span></th>'+dates.map(d=>{
    const c=lookup.get(p.id+'|'+d), tone=!c?.required?'closed':c.staffed<c.required?'gap':'good';
    const count=tone==='gap'?'−'+(c.required-c.staffed):tone==='closed'?'–':'';
    const description=processLabel(p.id)+' · '+shortDate(d)+' · '+(c?.required?(c.staffed+' staffed, '+c.required+' required'):'Closed');
    return '<td><button class="heat-cell '+tone+'" data-heat="'+escape(p.id)+'|'+d+'" title="'+escape(description)+'" aria-label="'+escape(description)+'">'+count+'</button></td>';
  }).join('')+'</tr>').join('');
  return '<section class="panel heat-panel"><div class="panel-head"><div><h2>Coverage heatmap</h2><p>Daily coverage status · Select a cell for staffing counts</p></div><div class="panel-tools"><select aria-label="Filter by brand" id="brand-filter">'+option('all','All brands',brandFilter)+state.data.brands.map(b=>option(b.id,b.name,brandFilter)).join('')+'</select></div></div>'+
    '<div class="heat-scroll" tabindex="0" role="region" aria-label="Monthly coverage, scroll horizontally for more dates"><table class="heat-table" style="--days:'+dates.length+'"><thead><tr><th scope="col">Brand / process</th>'+dates.map(d=>'<th scope="col" class="'+([0,6].includes(weekday(d))?'weekend':'')+'">'+d.slice(-2)+'<span>'+weekdayName(d)+'</span></th>').join('')+'</tr></thead><tbody>'+(rows||'<tr><td colspan="'+(dates.length+1)+'">No matching processes.</td></tr>')+'</tbody></table></div>'+
    '<div class="panel-foot"><div class="legend"><span><i class="good"></i>Covered</span><span><i class="gap"></i>Shortfall</span><span><i class="closed"></i>Closed</span></div>'+
    (!full?button('View all processes','go-coverage','chevron','text'):'<span class="scroll-hint">Scroll for more dates on smaller screens</span>')+'</div></section>';
}
function attention(v) {
  const items=v.issues.slice(0,3);
  if(!items.length) return '<section class="validation-ok"><span>'+icon('check',18)+' <strong>Validation passed</strong><span class="validation-detail">All required coverage and scheduling rules are satisfied.</span></span>'+button('View conflicts','go-conflicts','chevron','text')+'</section>';
  return '<section class="panel attention"><div class="panel-head"><div><h2>Needs attention</h2><p>Review issues before publishing</p></div>'+button('View conflicts','go-conflicts','chevron','text')+'</div>'+
    (items.length?items.map(i=>'<button class="issue-row" data-action="go-conflicts"><span class="metric-icon amber">'+icon('alert',18)+'</span><span><strong>'+escape(i.message)+'</strong><small>'+shortDate(i.date)+' · Blocking issue</small></span>'+icon('chevron',16)+'</button>').join(''):'<div class="empty">'+icon('check',20)+' All requirements currently pass validation.</div>')+'</section>';
}
function overview(v) {
  const adjustments=Object.entries(roster().offDates).reduce((n,[id,days])=>n+days.filter(d=>d.slice(0,7)===state.month && weekday(d)!==emp(id)?.offDay).length,0);
  const cards=[
    ['Coverage health',v.percent+'%','ok'],
    ['Blocking issues',v.issues.length,v.issues.length?'bad':'ok'],
    ['Off-day adjustments',adjustments,''],
    ['People · Processes',state.data.employees.length+' · '+state.data.processes.length,'']
  ];
  return '<div class="cycle-bar"><div><h1>'+monthName(state.month)+'</h1><p>Monthly planning · '+escape(roster().status)+'</p></div>'+monthControls()+'</div>'+
    '<div class="g4">'+cards.map(([label,value,tone])=>'<article class="sc"><small>'+label+'</small><div class="n '+tone+'">'+value+'</div></article>').join('')+'</div>'+
    attention(v)+heatmap(v);
}
function rosterView(v) {
  const dates=monthDates(state.month);
  if(perspective==='Brand'||perspective==='Process') return coverageRosterView(v,dates);
  const employees=state.data.employees.filter(e=>rosterFilter==='all' ||
    (perspective==='Pod' && e.podId===rosterFilter) || (perspective==='Employee' && e.id===rosterFilter) ||
    (['Brand','Process'].includes(perspective) && state.data.assignments.some(a=>a.employeeId===e.id &&
      (perspective==='Process'?a.processId===rosterFilter:proc(a.processId)?.brandId===rosterFilter))));
  const filters=perspective==='Pod'?state.data.pods:perspective==='Brand'?state.data.brands:
    perspective==='Process'?state.data.processes.map(p=>({id:p.id,name:processLabel(p.id)})):perspective==='Employee'?state.data.employees:[];
  const rows=employees.map(e=>'<tr><th scope="row"><strong>'+escape(e.name)+'</strong><span>'+escape(state.data.pods.find(p=>p.id===e.podId)?.name||'Unassigned')+'</span></th>'+
    dates.map(d=>{
      const status=dayStatus(state.data,roster(),e.id,d), a=roster().allocations.filter(x=>x.employeeId===e.id && x.date===d);
      const label=status==='W'?(a.length?String(a.length):'W'):status;
      return '<td><button class="day-cell '+status+'" data-day="'+e.id+'|'+d+'" title="'+escape(e.name+' · '+d+' · '+status+' · '+a.map(x=>processLabel(x.processId)).join(', '))+'">'+label+'</button></td>';
    }).join('')+'</tr>').join('');
  return heading('Monthly roster','Inspect and edit employee days and process allocations.',monthControls())+
    '<section class="panel"><div class="panel-head"><div><h2>Roster grid</h2><p>Select a day to inspect its assignments.</p></div>'+button('Export CSV','export','download')+'</div>'+
    '<div class="filter-bar"><div class="segmented">'+['Company','Pod','Brand','Process','Employee'].map(p=>'<button data-perspective="'+p+'" class="'+(p===perspective?'selected':'')+'">'+p+'</button>').join('')+'</div>'+
    (filters.length?'<select id="roster-filter" aria-label="Filter roster">'+option('all','All '+perspective.toLowerCase()+'s',rosterFilter)+filters.map(f=>option(f.id,f.name,rosterFilter)).join('')+'</select>':'')+'</div>'+
    '<div class="grid-scroll"><table class="roster-table"><thead><tr><th>Employee</th>'+dates.map(d=>'<th>'+d.slice(-2)+'<span>'+weekdayName(d)+'</span></th>').join('')+'</tr></thead><tbody>'+rows+'</tbody></table></div>'+
    '<div class="panel-foot"><div class="legend"><span><i class="good"></i>Working / allocation count</span><span><i class="closed"></i>Weekly off</span><span><i class="gap"></i>Leave</span><span><i class="comp"></i>Comp-off</span></div></div>'+
    '<div class="panel-foot"><span>'+roster().status+'</span>'+button('Publish roster','publish','check','primary',v.issues.length?'disabled':'')+'</div></section>';
}
function coverageRosterView(v,dates) {
  const items=perspective==='Brand'?state.data.brands:state.data.processes.map(p=>({id:p.id,name:processLabel(p.id)}));
  const shown=items.filter(x=>rosterFilter==='all'||x.id===rosterFilter);
  const lookup=new Map(v.coverage.map(c=>[c.processId+'|'+c.date,c]));
  const rows=shown.map(item=>{
    const ps=state.data.processes.filter(p=>perspective==='Brand'?p.brandId===item.id:p.id===item.id);
    return '<tr><th scope="row"><strong>'+escape(item.name)+'</strong><span>'+perspective+'</span></th>'+dates.map(d=>{
      const cells=ps.map(p=>lookup.get(p.id+'|'+d)).filter(Boolean);
      const need=cells.reduce((n,c)=>n+c.required,0), staffed=cells.reduce((n,c)=>n+Math.min(c.required,c.staffed),0);
      const gap=cells.some(c=>c.staffed<c.required);
      return '<td><button class="day-cell '+(!need?'WO':gap?'L':'W')+'" data-coverage="'+escape(ps.map(p=>p.id).join(','))+'|'+d+'" title="'+staffed+' of '+need+' staffed">'+(need?staffed+'/'+need:'–')+'</button></td>';
    }).join('')+'</tr>';
  }).join('');
  return heading('Monthly roster','Inspect and edit employee days and process allocations.',monthControls())+
    '<section class="panel"><div class="panel-head"><div><h2>Roster grid</h2><p>Daily staffing by '+perspective.toLowerCase()+'. Select a cell for details.</p></div>'+button('Export CSV','export','download')+'</div>'+
    '<div class="filter-bar"><div class="segmented">'+['Company','Pod','Brand','Process','Employee'].map(p=>'<button data-perspective="'+p+'" class="'+(p===perspective?'selected':'')+'">'+p+'</button>').join('')+'</div>'+
    '<select id="roster-filter" aria-label="Filter roster">'+option('all','All '+perspective.toLowerCase()+'s',rosterFilter)+items.map(x=>option(x.id,x.name,rosterFilter)).join('')+'</select></div>'+
    '<div class="grid-scroll"><table class="roster-table"><thead><tr><th>'+perspective+'</th>'+dates.map(d=>'<th>'+d.slice(-2)+'<span>'+weekdayName(d)+'</span></th>').join('')+'</tr></thead><tbody>'+rows+'</tbody></table></div>'+
    '<div class="panel-foot"><span>'+roster().status+'</span>'+button('Publish roster','publish','check','primary',v.issues.length?'disabled':'')+'</div></section>';
}
function coverageView(v) {
  return heading('Coverage','Review required staffing for every brand and process.',monthControls())+heatmap(v,true);
}
function conflictsView(v) {
  return heading('Conflicts','Resolve blocking issues before publishing.',button('Go to roster','go-roster','calendar'))+
    '<section class="panel"><div class="panel-head"><div><h2>Validation results</h2><p>'+v.issues.length+' blocking issues · '+monthName(state.month)+'</p></div></div>'+
    (v.issues.length?v.issues.slice(0,issueLimit).map((i,n)=>'<div class="conflict-item"><span class="metric-icon amber">'+icon('alert',19)+'</span><div><strong>'+escape(i.message)+'</strong><p>'+escape(shortDate(i.date))+' · '+escape(i.type)+'</p></div>'+
      (i.type==='coverage'?'<button class="button secondary" data-fix="'+n+'">Review fixes</button>':'')+'</div>').join(''):'<div class="empty">'+icon('check',22)+' No blocking issues.</div>')+
    (v.issues.length>issueLimit?'<div class="panel-foot">'+button('Show more','more-issues')+'</div>':'')+'</section>';
}
const collections=['employees','pods','brands','processes','assignments','holidays','absences'];
const collectionLabels={employees:'Employees',pods:'Pods',brands:'Brands',processes:'Processes',assignments:'Assignments',holidays:'Holidays',absences:'Absences'};
function describeRecord(tab,r) {
  switch(tab) {
    case 'employees':return [r.name, (state.data.pods.find(p=>p.id===r.podId)?.name||'No pod')+' · '+r.role+' · capacity '+r.capacity];
    case 'pods':return [r.name,'Lead: '+(emp(r.leadId)?.name||'Unassigned')];
    case 'brands':return [r.name,state.data.pods.find(p=>p.id===r.podId)?.name||'No pod'];
    case 'processes':return [processLabel(r.id),r.calendar+' · minimum '+r.min];
    case 'assignments':return [(emp(r.employeeId)?.name||'?')+' · '+processLabel(r.processId),r.kind];
    case 'holidays':return [r.name,r.date];
    case 'absences':return [(emp(r.employeeId)?.name||'?')+' · '+r.type,r.date];
  }
}
function teamView() {
  return heading('Team & rules','Manage the people, accounts and scheduling requirements.')+
    '<section class="panel"><div class="filter-bar"><div class="segmented wrap">'+collections.map(t=>'<button data-tab="'+t+'" class="'+(t===teamTab?'selected':'')+'">'+collectionLabels[t]+'</button>').join('')+'</div></div>'+
    '<div class="panel-head"><div><h2>'+collectionLabels[teamTab]+'</h2><p>'+state.data[teamTab].length+' records</p></div>'+button('Add record','add','plus','primary')+'</div>'+
    state.data[teamTab].map((r,i)=>{const [title,sub]=describeRecord(teamTab,r);return '<div class="record-row"><div><strong>'+escape(title)+'</strong><p>'+escape(sub)+'</p></div><button class="button secondary" data-edit="'+i+'">Edit</button></div>';}).join('')+'</section>'+
    '<section class="panel"><div class="panel-head"><div><h2>Demo data</h2><p>Restore the original sample workspace and remove local changes.</p></div>'+button('Reset demo','reset','refresh')+'</div></section>';
}
function simulatorView() {
  const date=state.month+'-13';
  const suggested=roster().allocations.find(a=>a.date===date &&
    state.data.assignments.filter(x=>x.processId===a.processId&&x.kind==='primary').length===1)?.employeeId;
  return heading('Leave simulator','Preview the effect of an approved leave before applying it.')+
    '<section class="panel form-panel"><div class="panel-head"><div><h2>What-if scenario</h2><p>The current roster stays unchanged until you apply the preview.</p></div></div>'+
    '<form id="scenario-form"><label>Employee<select name="employeeId" required>'+state.data.employees.map(e=>option(e.id,e.name,suggested)).join('')+'</select></label>'+
    '<label>Leave date<input type="date" name="date" min="'+monthDates(state.month)[0]+'" max="'+monthDates(state.month).at(-1)+'" value="'+date+'" required></label>'+
    '<button class="button primary" type="submit">'+icon('flask',17)+' Preview impact</button></form></section>'+
    (scenario?'<section class="panel form-panel"><h2>Preview results</h2><p>Coverage changes from '+scenario.before.percent+'% to '+scenario.after.validation.percent+'%. '+scenario.newIssues.length+' new blocking issues.</p>'+
      scenario.newIssues.map(i=>'<div class="issue-row"><span class="metric-icon amber">'+icon('alert',18)+'</span><strong>'+escape(i.message)+'</strong></div>').join('')+
      '<div class="panel-foot">'+button('Discard','discard')+button('Apply leave to draft','apply-scenario','check','primary')+'</div></section>':'');
}
function render() {
  const v=result();
  const content=page==='overview'?overview(v):page==='roster'?rosterView(v):page==='coverage'?coverageView(v):
    page==='conflicts'?conflictsView(v):page==='team'?teamView():simulatorView();
  const markup=shell(content,v);
  if(window.podsyncRender) window.podsyncRender(markup,page);
  else app.innerHTML=markup;
}
function dialog(title,body,footer='') {
  modal.innerHTML='<div class="dialog-head"><h2>'+escape(title)+'</h2><button class="icon-button" data-action="close" aria-label="Close dialog">'+icon('close',18)+'</button></div>'+
    '<div class="dialog-body">'+body+'</div>'+(footer?'<div class="dialog-foot">'+footer+'</div>':'');
  if(!modal.open) modal.showModal();
}
function close() {if(modal.open) modal.close();}
function editDay(id,date) {
  const e=emp(id), status=dayStatus(state.data,roster(),id,date);
  const assigned=roster().allocations.filter(a=>a.employeeId===id && a.date===date).map(a=>a.processId);
  const eligible=state.data.processes.filter(p=>state.data.assignments.some(a=>a.employeeId===id && a.processId===p.id));
  dialog(e.name+' · '+shortDate(date),'<form id="day-form" data-employee="'+id+'" data-date="'+date+'"><label>Day status<select name="status">'+
    [['W','Working'],['WO','Weekly off'],['L','Leave'],['CO','Comp-off']].map(([v,l])=>option(v,l,status)).join('')+'</select></label>'+
    '<h3>Process allocations</h3><p>Daily capacity '+e.capacity+' process units. Selecting a non-working status clears allocations.</p>'+
    '<div class="check-list">'+eligible.map(p=>'<label class="check-option"><input type="checkbox" name="process" value="'+p.id+'" '+(assigned.includes(p.id)?'checked':'')+'> '+escape(processLabel(p.id))+'</label>').join('')+'</div>'+
    '<button type="submit" class="button primary">Save day</button></form>');
}
function recordFields(tab,r={}) {
  const input=(name,label,type='text',val=r[name]??'')=>'<label>'+label+'<input name="'+name+'" type="'+type+'" value="'+escape(val)+'" required></label>';
  const select=(name,label,items,selected=r[name])=>'<label>'+label+'<select name="'+name+'" required>'+items.map(([v,l])=>option(v,l,selected)).join('')+'</select></label>';
  const refs=(name,label,records,labelFn=x=>x.name)=>select(name,label,records.map(x=>[x.id,labelFn(x)]));
  if(tab==='employees') return input('name','Name')+refs('podId','Pod',state.data.pods)+select('role','Role',[['Agent','Agent'],['Lead','Lead'],['Floater','Floater']])+input('capacity','Daily capacity','number',r.capacity??3)+
    select('offDay','Preferred weekly off',[[0,'Sunday'],[1,'Monday'],[2,'Tuesday'],[3,'Wednesday'],[4,'Thursday'],[5,'Friday'],[6,'Saturday']].map(([a,b])=>[String(a),b]),String(r.offDay??0));
  if(tab==='pods') return input('name','Pod name')+refs('leadId','Pod lead',state.data.employees);
  if(tab==='brands') return input('name','Brand name')+refs('podId','Pod',state.data.pods);
  if(tab==='processes') return input('type','Process name')+refs('brandId','Brand',state.data.brands)+
    select('calendar','Operating calendar',[['ALL_365','Every day'],['DAILY_EXCL_PH','Daily except holidays'],['EXCL_SUN_PH','Except Sundays and holidays']])+input('min','Minimum staffing','number',r.min??1)+
    '<label>Coverage overrides (JSON)<textarea name="overrides" rows="3">'+escape(JSON.stringify(r.overrides||{},null,2))+'</textarea></label><p>Use weekday numbers (0 = Sunday) or dates as keys, for example {"6":2}.</p>';
  if(tab==='assignments') return refs('employeeId','Employee',state.data.employees)+refs('processId','Process',state.data.processes,x=>processLabel(x.id))+
    select('kind','Assignment type',[['primary','Primary'],['backup','Backup']]);
  if(tab==='holidays') return input('name','Holiday name')+input('date','Date','date');
  return refs('employeeId','Employee',state.data.employees)+input('date','Date','date')+select('type','Absence type',[['L','Leave'],['CO','Comp-off']]);
}
function editRecord(index) {
  const r=index===null?{}:state.data[teamTab][index];
  dialog((index===null?'Add ':'Edit ')+collectionLabels[teamTab].toLowerCase(),'<form id="record-form" data-index="'+(index??'new')+'">'+recordFields(teamTab,r)+
    '<div class="form-actions">'+(index===null?'':'<button type="button" class="button danger" data-action="delete-record">Delete</button>')+
    '<button class="button primary" type="submit">Save record</button></div></form>');
}
function exportCSV() {
  const quote=s=>'"'+String(s??'').replaceAll('"','""')+'"';
  const rows=[['Date','Employee','Status','Brand','Process']];
  for(const d of monthDates(state.month)) for(const e of state.data.employees) {
    const a=roster().allocations.filter(x=>x.date===d && x.employeeId===e.id);
    if(!a.length) rows.push([d,e.name,dayStatus(state.data,roster(),e.id,d),'','']);
    else for(const x of a) {const p=proc(x.processId);rows.push([d,e.name,'W',brand(p?.brandId)?.name,p?.type]);}
  }
  const url=URL.createObjectURL(new Blob([rows.map(r=>r.map(quote).join(',')).join('\n')],{type:'text/csv'}));
  const a=document.createElement('a'); a.href=url;a.download='roster-'+state.month+'.csv';a.click();URL.revokeObjectURL(url);
}
function commit() {save();scenario=null;render();}
function draft() {roster().status='Draft';}
function navigate(next) {page=next;scenario=null;render();window.scrollTo(0,0);}
document.addEventListener('click',e=>{
  const el=e.target.closest('button'); if(!el) return;
  if(el.dataset.nav) return navigate(el.dataset.nav);
  if(el.dataset.perspective) {perspective=el.dataset.perspective;rosterFilter='all';return render();}
  if(el.dataset.tab) {teamTab=el.dataset.tab;return render();}
  if(el.dataset.day) {const [id,date]=el.dataset.day.split('|');return editDay(id,date);}
  if(el.dataset.edit!==undefined) return editRecord(Number(el.dataset.edit));
  if(el.dataset.heat) {
    const [id,date]=el.dataset.heat.split('|'), c=result().coverage.find(x=>x.processId===id&&x.date===date);
    const staff=roster().allocations.filter(a=>a.processId===id&&a.date===date).map(a=>emp(a.employeeId)?.name).filter(Boolean);
    return dialog(processLabel(id),'<p>'+shortDate(date)+' · '+(c?.required||0)+' required · '+(c?.staffed||0)+' staffed</p><h3>Assigned employees</h3>'+
      (staff.length?'<p>'+staff.map(escape).join(', ')+'</p>':'<p>No allocations for this day.</p>'));
  }
  if(el.dataset.coverage) {
    const [ids,date]=el.dataset.coverage.split('|');
    const v=result();
    return dialog('Daily coverage · '+shortDate(date),ids.split(',').map(id=>{
      const c=v.coverage.find(x=>x.processId===id&&x.date===date);
      const names=roster().allocations.filter(a=>a.processId===id&&a.date===date).map(a=>emp(a.employeeId)?.name).filter(Boolean);
      return '<h3>'+escape(processLabel(id))+'</h3><p>'+(c?.staffed||0)+' / '+(c?.required||0)+' staffed · '+escape(names.join(', ')||'No allocations')+'</p>';
    }).join(''));
  }
  if(el.dataset.fix!==undefined) {
    const issue=result().issues[Number(el.dataset.fix)], fixes=recommendations(state.data,roster(),issue);
    return dialog('Review suggested coverage','<p>'+escape(issue.message)+'</p>'+(fixes.length?'<div class="check-list">'+fixes.map((f,i)=>
      '<button class="record-row fix-option" data-apply-fix="'+escape([f.employeeId,f.processId,f.date].join('|'))+'"><strong>'+escape(emp(f.employeeId)?.name)+'</strong><span>Assign</span></button>').join('')+'</div>':'<p>No eligible employee has spare capacity on this date. Review assignments or move a weekly off in the roster.</p>'));
  }
  if(el.dataset.applyFix) {
    const [employeeId,processId,date]=el.dataset.applyFix.split('|');
    const possible=recommendations(state.data,roster(),{type:'coverage',processId,date});
    const fix=possible.find(f=>f.employeeId===employeeId);
    if(fix) {roster().allocations.push(fix);draft();close();commit();toast('Coverage updated and validated.');}
    return;
  }
  switch(el.dataset.action) {
    case 'theme': state.theme=state.theme==='light'?'dark':'light';save();return render();
    case 'theme-dark':case 'theme-light': state.theme=el.dataset.action==='theme-dark'?'dark':'light';save();return render();
    case 'reset':return dialog('Reset demo workspace','<p>This replaces all locally saved rosters and configuration with the original sample data.</p>',
      button('Cancel','close')+button('Reset demo','confirm-reset','refresh','danger'));
    case 'confirm-reset':state=initial();brandFilter='all';rosterFilter='all';close();commit();toast('Demo workspace restored.');return;
    case 'go-conflicts':return navigate('conflicts');
    case 'go-coverage':return navigate('coverage');
    case 'go-roster':return navigate('roster');
    case 'more-issues':issueLimit+=50;return render();
    case 'generate':return dialog('Generate monthly roster','<p>Generate a new draft for '+monthName(state.month)+'? This replaces the current month’s manual edits.</p>',
      button('Cancel','close')+button('Generate','confirm-generate','refresh','primary'));
    case 'confirm-generate':state.rosters[state.month]=generate(state.data,state.month);close();commit();toast('Monthly draft generated.');return;
    case 'close':return close();
    case 'add':return editRecord(null);
    case 'export':return exportCSV();
    case 'publish':
      if(!result().issues.length) {roster().status='Published';commit();toast('Roster published locally.');} return;
    case 'discard':scenario=null;return render();
    case 'apply-scenario':
      if(scenario) {state.data=scenario.after.data;state.rosters[state.month]=scenario.after.roster;Object.values(state.rosters).forEach(r=>r.status='Draft');commit();toast('Leave applied to draft.');} return;
    case 'delete-record': {
      const index=Number(modal.querySelector('#record-form').dataset.index), record=state.data[teamTab][index];
      const referenced=record.id && (
        state.data.employees.some(x=>x.podId===record.id) || state.data.pods.some(x=>x.leadId===record.id) ||
        state.data.brands.some(x=>x.podId===record.id) || state.data.processes.some(x=>x.brandId===record.id) ||
        state.data.assignments.some(x=>x.employeeId===record.id||x.processId===record.id) ||
        state.data.absences.some(x=>x.employeeId===record.id) ||
        Object.values(state.rosters).some(r=>r.allocations.some(x=>x.employeeId===record.id||x.processId===record.id)));
      if(referenced) {toast('This record is referenced. Remove its dependent records first.');return;}
      if(!confirm('Delete this record?')) return;
      state.data[teamTab].splice(index,1);Object.values(state.rosters).forEach(r=>r.status='Draft');close();commit();toast('Record deleted.');return;
    }
  }
});
app.addEventListener('change',e=>{
  const el=e.target;
  if(el.id==='month' && /^\d{4}-\d{2}$/.test(el.value)) {
    state.month=el.value; if(!state.rosters[state.month]) state.rosters[state.month]=generate(state.data,state.month);
    scenario=null;save();return render();
  }
  if(el.id==='brand-filter') {brandFilter=el.value;return render();}
  if(el.id==='roster-filter') {rosterFilter=el.value;return render();}
});
document.addEventListener('submit',e=>{
  const form=e.target; if(!['day-form','record-form','scenario-form'].includes(form.id)) return;
  e.preventDefault();const f=new FormData(form);
  if(form.id==='scenario-form') {
    const employeeId=f.get('employeeId'),date=f.get('date'),before=result();
    const after=simulateLeave(state.data,roster(),employeeId,date);
    const issueKey=i=>[i.type,i.date,i.processId,i.employeeId].join('|');
    const old=new Set(before.issues.map(issueKey));
    scenario={before,after,newIssues:after.validation.issues.filter(i=>!old.has(issueKey(i)))};
    return render();
  }
  if(form.id==='day-form') {
    const id=form.dataset.employee,date=form.dataset.date,status=f.get('status');
    const selected=f.getAll('process');
    state.data.absences=state.data.absences.filter(a=>!(a.employeeId===id&&a.date===date));
    const offs=roster().offDates[id]||[];
    if(status==='WO') roster().offDates[id]=[...offs.filter(d=>weekStart(d)!==weekStart(date)),date];
    else roster().offDates[id]=offs.filter(d=>d!==date);
    if(status==='L'||status==='CO') state.data.absences.push({employeeId:id,date,type:status});
    roster().allocations=roster().allocations.filter(a=>!(a.employeeId===id&&a.date===date));
    if(status==='W') for(const processId of selected) roster().allocations.push({employeeId:id,date,processId,source:'manual'});
    Object.values(state.rosters).forEach(r=>r.status='Draft');close();commit();toast('Day saved. Roster revalidated.');return;
  }
  if(form.id==='record-form') {
    const index=form.dataset.index, old=index==='new'?{}:state.data[teamTab][Number(index)];
    const record={...old,...Object.fromEntries(f.entries())};
    if(teamTab==='processes') {
      try {
        record.overrides=JSON.parse(record.overrides||'{}');
        if(!record.overrides || Array.isArray(record.overrides) || typeof record.overrides!=='object' ||
          Object.entries(record.overrides).some(([k,v])=>!(/^[0-6]$|^\d{4}-\d{2}-\d{2}$/.test(k)) || !Number.isInteger(v) || v<0)) throw Error();
      } catch {toast('Enter valid override keys and non-negative integer staffing values.');return;}
    }
    for(const n of ['capacity','min','offDay']) if(n in record) record[n]=Number(record[n]);
    if(('capacity' in record && (!Number.isInteger(record.capacity)||record.capacity<1)) || ('min' in record && (!Number.isInteger(record.min)||record.min<0))) {toast('Enter a valid non-negative staffing value and positive capacity.');return;}
    if(teamTab==='assignments' && state.data.assignments.some((a,i)=>String(i)!==index&&a.employeeId===record.employeeId&&a.processId===record.processId)) {toast('This assignment already exists.');return;}
    if(teamTab==='absences' && state.data.absences.some((a,i)=>String(i)!==index&&a.employeeId===record.employeeId&&a.date===record.date)) {toast('An absence already exists on that date.');return;}
    if(teamTab==='holidays' && state.data.holidays.some((a,i)=>String(i)!==index&&a.date===record.date)) {toast('A holiday already exists on that date.');return;}
    if(index==='new') {if(['employees','pods','brands','processes'].includes(teamTab)) record.id=crypto.randomUUID();state.data[teamTab].push(record);}
    else state.data[teamTab][Number(index)]=record;
    Object.values(state.rosters).forEach(r=>r.status='Draft');close();commit();toast('Record saved. Review roster validation.');return;
  }
});
if (typeof window !== 'undefined') window.podsyncAssistant = {
  context() {
    const now=new Date();
    const today=[now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-');
    return {month:state.month,today,employees:state.data.employees.map(({id,name})=>({id,name})),
      processes:state.data.processes.map(p=>({id:p.id,label:processLabel(p.id)}))};
  },
  preview(action) {
    const {summary,issues}=prepareAction(state,action);
    return {summary,issues};
  },
  apply(action) {
    const proposal=prepareAction(state,action);
    if(action.type==='conflicts') {navigate('conflicts');return;}
    state=proposal.next;commit();toast('Assistant action applied.');
  }
};
render();

export const dateKey = d => d.toISOString().slice(0,10);
export const dayDate = s => new Date(s+'T12:00:00Z');
export function addDays(s,n) { const d=dayDate(s); d.setUTCDate(d.getUTCDate()+n); return dateKey(d); }
export function monthDates(month) {
  const start=month+'-01', result=[];
  for(let d=start;d.slice(0,7)===month;d=addDays(d,1)) result.push(d);
  return result;
}
export const weekday = d => dayDate(d).getUTCDay();
export const weekStart = d => addDays(d,-((weekday(d)+6)%7));
export function required(process,date,holidays) {
  const holiday=holidays.some(h=>h.date===date), day=weekday(date);
  if(process.calendar==='DAILY_EXCL_PH' && holiday) return 0;
  if(process.calendar==='EXCL_SUN_PH' && (holiday || day===0)) return 0;
  return Math.max(0,Number(process.overrides?.[date] ?? process.overrides?.[String(day)] ?? process.min));
}
export function dayStatus(data,roster,employeeId,date) {
  const absence=data.absences.find(a=>a.employeeId===employeeId && a.date===date);
  if(absence) return absence.type;
  return roster.offDates[employeeId]?.includes(date)?'WO':'W';
}
const eligible = (data,e,p) => data.assignments.some(a=>a.employeeId===e && a.processId===p);
function indexes(data) {
  const employees=new Map(data.employees.map(e=>[e.id,e])), byProcess=new Map(), kinds=new Map();
  for(const a of data.assignments) {
    if(!byProcess.has(a.processId)) byProcess.set(a.processId,[]);
    if(employees.has(a.employeeId)) byProcess.get(a.processId).push(employees.get(a.employeeId));
    kinds.set(a.employeeId+'|'+a.processId,a.kind);
  }
  return {byProcess,kinds};
}
export function generate(data,month) {
  const dates=monthDates(month), offDates={}, allocations=[];
  const roster={month,offDates,allocations,status:'Draft'};
  const index=indexes(data);
  const weeks=[...new Set(dates.map(weekStart))];
  for(const e of data.employees) {
    offDates[e.id]=[];
    for(const week of weeks) {
      const preferred=Number(e.offDay ?? 0);
      const days=Array.from({length:7},(_,i)=>addDays(week,i));
      const ordered=[...days].sort((a,b)=>Number(weekday(b)===preferred)-Number(weekday(a)===preferred));
      const chosen=ordered.find(d=>!data.absences.some(a=>a.employeeId===e.id && a.date===d));
      if(chosen) offDates[e.id].push(chosen);
    }
  }
  for(const date of dates) fillDate(data,roster,date,index);
  // Try moving a weekly off when it blocks coverage. Only keep changes that
  // reduce total shortfall across the affected dates.
  const dateSet=new Set(dates);
  const shortfall=date=>{
    if(!dateSet.has(date)) return 0;
    let n=0;
    for(const p of data.processes) {
      const staffed=roster.allocations.filter(a=>a.date===date && a.processId===p.id).length;
      n+=Math.max(0,required(p,date,data.holidays)-staffed);
    }
    return n;
  };
  const refill=date=>{
    if(!dateSet.has(date)) return;
    roster.allocations=roster.allocations.filter(a=>a.date!==date);
    fillDate(data,roster,date,index);
  };
  let attempts=0;
  for(let pass=0;pass<2 && attempts<40;pass++) {
    let improved=false;
    for(const date of dates) {
      if(!shortfall(date)) continue;
      for(const e of data.employees) {
        if(!offDates[e.id].includes(date)) continue;
        const useful=data.assignments.some(a=>a.employeeId===e.id &&
          required(data.processes.find(p=>p.id===a.processId),date,data.holidays)>0);
        if(!useful) continue;
        const week=weekStart(date);
        for(let i=0;i<7;i++) {
          const target=addDays(week,i);
          if(attempts>=40) break;
          if(target===date || !dateSet.has(target) || data.absences.some(a=>a.employeeId===e.id && a.date===target)) continue;
          attempts++;
          const before=shortfall(date)+shortfall(target);
          const oldAllocations=roster.allocations.slice();
          offDates[e.id]=offDates[e.id].map(d=>d===date?target:d);
          refill(date);refill(target);
          if(shortfall(date)+shortfall(target)<before) {improved=true;break;}
          offDates[e.id]=offDates[e.id].map(d=>d===target?date:d);
          roster.allocations=oldAllocations;
        }
        if(!shortfall(date)) break;
      }
    }
    if(!improved) break;
  }
  return roster;
}
function fillDate(data,roster,date,index) {
  const used=new Map(data.employees.map(e=>[e.id,0]));
  const counts=new Map();
  for(const a of roster.allocations.filter(a=>a.date===date)) {
    used.set(a.employeeId,(used.get(a.employeeId)||0)+1);
    counts.set(a.processId,(counts.get(a.processId)||0)+1);
  }
  const candidates=p=>(index.byProcess.get(p.id)||[]).filter(e=>dayStatus(data,roster,e.id,date)==='W');
  const processes=data.processes.filter(p=>required(p,date,data.holidays)>0)
    .sort((a,b)=>candidates(a).length-candidates(b).length);
  for(const p of processes) {
    const options=candidates(p).sort((a,b)=>{
      const rank=e=>(index.kinds.get(e.id+'|'+p.id)==='backup'?100:0)+(used.get(e.id)||0);
      return rank(a)-rank(b) || a.name.localeCompare(b.name);
    });
    for(const e of options) {
      if((counts.get(p.id)||0)>=required(p,date,data.holidays)) break;
      if((used.get(e.id)||0)>=e.capacity) continue;
      if(roster.allocations.some(a=>a.date===date && a.employeeId===e.id && a.processId===p.id)) continue;
      roster.allocations.push({date,employeeId:e.id,processId:p.id,source:'auto'});
      used.set(e.id,(used.get(e.id)||0)+1); counts.set(p.id,(counts.get(p.id)||0)+1);
    }
  }
}
export function validate(data,roster) {
  const issues=[], coverage=[], dates=monthDates(roster.month);
  const dateSet=new Set(dates), assignmentSet=new Set(data.assignments.map(a=>a.employeeId+'|'+a.processId));
  const employeeMap=new Map(data.employees.map(e=>[e.id,e]));
  const processMap=new Map(data.processes.map(p=>[p.id,p]));
  const byProcess=new Map(), byEmployee=new Map(), seen=new Set();
  for(const a of roster.allocations) {
    const key=[a.date,a.employeeId,a.processId].join('|');
    const e=employeeMap.get(a.employeeId), p=processMap.get(a.processId);
    if(!e || !p || !dateSet.has(a.date) || !assignmentSet.has(a.employeeId+'|'+a.processId) || dayStatus(data,roster,a.employeeId,a.date)!=='W' || seen.has(key)) {
      issues.push({type:'invalid',date:a.date,employeeId:a.employeeId,processId:a.processId,message:'Invalid or duplicate allocation'}); continue;
    }
    seen.add(key);
    const pk=a.date+'|'+a.processId, ek=a.date+'|'+a.employeeId;
    byProcess.set(pk,(byProcess.get(pk)||0)+1); byEmployee.set(ek,(byEmployee.get(ek)||0)+1);
  }
  for(const [key,n] of byEmployee) {
    const [date,id]=key.split('|'), e=employeeMap.get(id);
    if(n>e.capacity) issues.push({type:'capacity',date,employeeId:id,message:e.name+' exceeds daily capacity'});
  }
  for(const date of dates) for(const p of data.processes) {
    const need=required(p,date,data.holidays), staffed=byProcess.get(date+'|'+p.id)||0;
    coverage.push({date,processId:p.id,required:need,staffed});
    if(staffed<need) {
      const brand=data.brands.find(b=>b.id===p.brandId)?.name || 'Unknown brand';
      issues.push({type:'coverage',date,processId:p.id,message:brand+' · '+p.type+' needs '+need+', has '+staffed,shortfall:need-staffed});
    }
    if(staffed && !need) issues.push({type:'closed',date,processId:p.id,message:'Allocation on a closed process'});
  }
  for(const e of data.employees) for(const week of new Set(dates.map(weekStart))) {
    const n=(roster.offDates[e.id]||[]).filter(d=>weekStart(d)===week && !data.absences.some(a=>a.employeeId===e.id && a.date===d)).length;
    if(n!==1) issues.push({type:'weekly',date:week,employeeId:e.id,message:e.name+' needs one weekly off for week of '+week});
  }
  const demand=coverage.reduce((s,c)=>s+c.required,0);
  const fulfilled=coverage.reduce((s,c)=>s+Math.min(c.required,c.staffed),0);
  return {issues,coverage,demand,fulfilled,percent:demand?Math.round(1000*fulfilled/demand)/10:100};
}
export function recommendations(data,roster,issue) {
  if(issue.type!=='coverage') return [];
  return data.employees.filter(e=>eligible(data,e.id,issue.processId) && dayStatus(data,roster,e.id,issue.date)==='W'
    && !roster.allocations.some(a=>a.date===issue.date && a.employeeId===e.id && a.processId===issue.processId)
    && roster.allocations.filter(a=>a.date===issue.date && a.employeeId===e.id).length<e.capacity)
    .sort((a,b)=>(data.assignments.find(x=>x.employeeId===a.id && x.processId===issue.processId)?.kind==='backup'?1:0)
      -(data.assignments.find(x=>x.employeeId===b.id && x.processId===issue.processId)?.kind==='backup'?1:0))
    .map(e=>({date:issue.date,processId:issue.processId,employeeId:e.id,source:'manual'}));
}
export function simulateLeave(data,roster,employeeId,date) {
  const nextData=structuredClone(data), nextRoster=structuredClone(roster);
  nextData.absences=nextData.absences.filter(a=>!(a.employeeId===employeeId && a.date===date));
  nextData.absences.push({employeeId,date,type:'L'});
  nextRoster.allocations=nextRoster.allocations.filter(a=>!(a.employeeId===employeeId && a.date===date));
  nextRoster.status='Draft';
  return {data:nextData,roster:nextRoster,validation:validate(nextData,nextRoster)};
}

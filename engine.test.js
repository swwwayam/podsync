import test from 'node:test';
import assert from 'node:assert/strict';
import {createSeed} from './seed.js';
import {monthDates,weekStart,required,generate,validate,simulateLeave,recommendations,dayStatus} from './engine.js';

test('month and week calculations include boundary dates',()=>{
  assert.equal(monthDates('2027-01').length,31);
  assert.equal(monthDates('2028-02').length,29);
  assert.equal(weekStart('2027-01-01'),'2026-12-28');
});
test('operating calendars and date overrides determine demand',()=>{
  const holidays=[{date:'2027-01-26'}];
  const p={calendar:'ALL_365',min:1,overrides:{'6':2,'2027-01-26':3}};
  assert.equal(required(p,'2027-01-26',holidays),3);
  assert.equal(required({...p,calendar:'DAILY_EXCL_PH'},'2027-01-26',holidays),0);
  assert.equal(required({...p,calendar:'EXCL_SUN_PH'},'2027-01-03',holidays),0);
  assert.equal(required(p,'2027-01-09',holidays),2);
});
test('seed demonstrates staffing patterns and generates a valid month',()=>{
  const data=createSeed(), roster=generate(data,'2027-01'), v=validate(data,roster);
  assert.equal(data.employees.length,35);
  const counts=data.brands.map(b=>new Set(data.assignments.filter(a=>a.kind==='primary' &&
    data.processes.some(p=>p.id===a.processId && p.brandId===b.id)).map(a=>a.employeeId)).size);
  assert.equal(counts.filter(n=>n===1).length,16);
  assert.equal(v.percent,100);
  assert.deepEqual(v.issues,[]);
  assert.deepEqual(generate(data,'2027-01'),roster);
});
test('validator catches capacity, duplicates and ineligible allocations',()=>{
  const data=createSeed(), roster=generate(data,'2027-01');
  const a=roster.allocations[0];
  roster.allocations.push({...a},{...a,employeeId:'missing'});
  assert.equal(validate(data,roster).issues.filter(i=>i.type==='invalid').length,2);
  data.employees.find(e=>e.id===a.employeeId).capacity=0;
  assert.ok(validate(data,roster).issues.some(i=>i.type==='capacity'));
});
test('leave preview is isolated and exposes coverage gaps and eligible fixes',()=>{
  const data=createSeed(), roster=generate(data,'2027-01');
  const a=roster.allocations.find(x=>x.employeeId==='e5' && x.date==='2027-01-13');
  assert.ok(a);
  const before=JSON.stringify({data,roster});
  const after=simulateLeave(data,roster,a.employeeId,a.date);
  assert.equal(JSON.stringify({data,roster}),before);
  const gap=after.validation.issues.find(i=>i.type==='coverage' && i.processId===a.processId && i.date===a.date);
  assert.ok(gap);
  const fixes=recommendations(after.data,after.roster,gap);
  assert.ok(fixes.length);
  after.roster.allocations.push(fixes[0]);
  assert.ok(!validate(after.data,after.roster).issues.some(i=>i.type==='coverage'&&i.processId===a.processId&&i.date===a.date));
  assert.equal(dayStatus(after.data,after.roster,a.employeeId,a.date),'L');
});
test('closed processes and weekly-off violations are reported',()=>{
  const data=createSeed(), roster=generate(data,'2027-01');
  const p=data.processes.find(p=>p.calendar==='EXCL_SUN_PH');
  const a=data.assignments.find(a=>a.processId===p.id && a.kind==='primary');
  const date='2027-01-03';
  if(dayStatus(data,roster,a.employeeId,date)!=='W') {
    roster.offDates[a.employeeId]=roster.offDates[a.employeeId].filter(d=>d!==date);
  }
  roster.allocations.push({employeeId:a.employeeId,processId:p.id,date,source:'manual'});
  const issues=validate(data,roster).issues;
  assert.ok(issues.some(i=>i.type==='closed'));
  roster.offDates[a.employeeId]=[];
  assert.ok(validate(data,roster).issues.some(i=>i.type==='weekly'));
});
test('insufficient staffing remains visible in a draft',()=>{
  const data=createSeed();
  data.assignments=data.assignments.filter(a=>a.processId!=='p0');
  const roster=generate(data,'2027-01'), v=validate(data,roster);
  assert.equal(roster.status,'Draft');
  assert.ok(v.issues.some(i=>i.type==='coverage'&&i.processId==='p0'));
  assert.ok(v.percent<100);
});

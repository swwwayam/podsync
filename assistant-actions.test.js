import test from 'node:test';
import assert from 'node:assert/strict';
import {createSeed} from './seed.js';
import {generate} from './engine.js';
import {prepareAction} from './assistant-actions.js';

function workspace() {
  const data=createSeed(), month='2027-01';
  return {data,month,rosters:{[month]:generate(data,month)},theme:'dark'};
}

test('leave is previewed on a copy and removes that day’s work',()=>{
  const state=workspace(), employeeId=state.data.employees[5].id, date='2027-01-12';
  const result=prepareAction(state,{type:'leave',employeeId,date});
  assert.equal(state.data.absences.some(a=>a.employeeId===employeeId && a.date===date),false);
  assert.ok(result.next.data.absences.some(a=>a.employeeId===employeeId && a.date===date && a.type==='L'));
  assert.ok(!result.next.rosters[state.month].allocations.some(a=>a.employeeId===employeeId && a.date===date));
});
test('rejects invalid dates, unknown people and blocked publication',()=>{
  const state=workspace();
  assert.throws(()=>prepareAction(state,{type:'leave',employeeId:'missing',date:'2027-01-12'}));
  assert.throws(()=>prepareAction(state,{type:'leave',employeeId:state.data.employees[0].id,date:'2027-01-32'}));
  state.rosters[state.month].allocations=[];
  assert.throws(()=>prepareAction(state,{type:'publish'}),/blocking/);
});
test('conflict navigation does not mutate the workspace',()=>{
  const state=workspace();
  assert.equal(prepareAction(state,{type:'conflicts'}).next,null);
});

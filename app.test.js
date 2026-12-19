import test from 'node:test';
import assert from 'node:assert/strict';

test('workspace renders navigation and opens editing dialogs',async()=>{
  const handlers={}, elements={
    '#app':{innerHTML:'',addEventListener:(t,f)=>handlers['app:'+t]=f},
    '#modal':{innerHTML:'',open:false,showModal(){this.open=true;},close(){this.open=false;}},
    '#toast':{classList:{add(){},remove(){}},textContent:''}
  };
  globalThis.document={
    documentElement:{dataset:{}},
    querySelector:s=>elements[s],
    addEventListener:(t,f)=>handlers[t]=f
  };
  const store=new Map();
  globalThis.localStorage={getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v)};
  globalThis.window={scrollTo(){}};
  await import('./app.js');
  const context=window.podsyncAssistant.context();
  assert.ok(context.employees.length>=30);
  assert.ok(context.processes.length>0);
  assert.ok(context.processes.every(p=>typeof p.id==='string' && typeof p.label==='string'));
  assert.match(elements['#app'].innerHTML,/Dashboard/);
  assert.match(elements['#app'].innerHTML,/Dashboard — Podsync/);
  assert.match(elements['#app'].innerHTML,/January 2027/);
  assert.match(elements['#app'].innerHTML,/Coverage heatmap/);
  assert.match(elements['#app'].innerHTML,/Validation passed/);
  assert.match(elements['#app'].innerHTML,/--days:31/);
  assert.match(elements['#app'].innerHTML,/class="heat-cell good"[^>]*><.button>/);
  assert.ok(elements['#app'].innerHTML.includes('staffed, 1 required'));
  assert.match(elements['#app'].innerHTML,/2027-01-31/);
  const click=dataset=>handlers.click({target:{closest:()=>({dataset})}});
  for(const [nav,heading] of [['roster','Monthly roster'],['coverage','Coverage heatmap'],['conflicts','Validation results'],['team','Team & rules'],['simulator','What-if scenario']]) {
    click({nav});
    assert.ok(elements['#app'].innerHTML.includes(heading),nav+' renders');
  }
  click({nav:'roster'});
  click({day:'e5|2027-01-13'});
  assert.equal(elements['#modal'].open,true);
  assert.match(elements['#modal'].innerHTML,/Process allocations/);
  click({action:'close'});
  click({perspective:'Brand'});
  assert.match(elements['#app'].innerHTML,/Daily staffing by brand/);
  click({perspective:'Process'});
  assert.match(elements['#app'].innerHTML,/Daily staffing by process/);
  click({action:'theme-dark'});
  assert.equal(document.documentElement.dataset.theme,'dark');
  assert.ok(store.size);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import assistant from './api/assistant.js';

test('passes conversational context to Groq and accepts a resolved reference',async t=>{
  const action={type:'leave',employeeId:'e1',processId:'',date:'2027-01-12',message:'Shall I record leave for Ansh on January 12?'};
  t.mock.method(globalThis,'fetch',async(_url,options)=>{
    const payload=JSON.parse(options.body);
    assert.ok(payload.messages.some(m=>m.role==='user' && m.content==='Ansh needs a day off'));
    return {ok:true,json:async()=>({choices:[{message:{content:JSON.stringify(action)}}]})};
  });
  const res=response();
  await assistant({method:'POST',body:{prompt:'Make it January 12',messages:[{role:'user',content:'Ansh needs a day off'}],
    context:{month:'2027-01',employees:[{id:'e1',name:'Ansh Mehta'}]}}},res,{GROQ_API_KEY:'test-value'});
  assert.equal(res.statusCode,200);
  assert.deepEqual(res.body.action,action);
});

function response() {
  return {headers:{},setHeader(k,v){this.headers[k]=v;},end(body){this.body=JSON.parse(body);}};
}
test('reports missing server configuration',async()=>{
  const res=response();
  await assistant({method:'POST'},res,{});
  assert.equal(res.statusCode,503);
  assert.match(res.body.error,/GROQ_API_KEY/);
});
test('requests a structured Groq action and returns it',async t=>{
  const action={type:'conflicts',employeeId:'',processId:'',date:'',message:'Open conflicts'};
  t.mock.method(globalThis,'fetch',async(url,options)=>{
    assert.equal(url,'https://api.groq.com/openai/v1/chat/completions');
    const payload=JSON.parse(options.body);
    assert.equal(payload.model,'openai/gpt-oss-20b');
    assert.equal(payload.response_format.json_schema.strict,true);
    return {ok:true,json:async()=>({choices:[{message:{content:JSON.stringify(action)}}]})};
  });
  const res=response();
  await assistant({method:'POST',body:{prompt:'Show conflicts',context:{month:'2027-01'}}},res,{GROQ_API_KEY:'test-value'});
  assert.equal(res.statusCode,200);
  assert.deepEqual(res.body.action,action);
});

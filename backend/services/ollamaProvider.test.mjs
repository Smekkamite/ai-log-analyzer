import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const source=readFileSync(new URL('./ollamaProvider.js',import.meta.url),'utf8');
function load(post){
  const module={exports:{}};
  vm.runInNewContext(source,{module,exports:module.exports,require:id=>{
    if(id==='axios')return {post};throw Error('unexpected dependency: '+id);
  },process:{env:{}},console:{error(){}}});
  return module.exports.analyzeLogWithOllama;
}
const valid=JSON.stringify({severity:'high',summary:'DB timeout',issues:[{type:'error',message:'DB timeout',possibleCause:'network',suggestedFix:'Check DB'}],recommendedActions:['Check DB']});
test('valid analysis is structured',async()=>{
  const result=await load(async()=>({data:{response:valid}}))('ERROR db');
  assert.equal(result.severity,'high');
  assert.equal(result.issues[0].type,'error');
});
test('malformed JSON is rejected safely',async()=>{
  await assert.rejects(load(async()=>({data:{response:'not-json secret'}}))('ERROR'),/json|invalid|output|format/i);
});
test('invalid schema is rejected',async()=>{
  await assert.rejects(load(async()=>({data:{response:'{"severity":"alien"}'}}))('ERROR'),/schema|invalid|output|format/i);
});
test('redacts secrets and enforces timeout',async()=>{
  let args;
  await load(async(...x)=>{args=x;return {data:{response:valid}}})('password=hunter2 Authorization: Bearer SECRETXYZ ERROR db');
  assert(!JSON.stringify(args).includes('hunter2'));
  assert(!JSON.stringify(args).includes('SECRETXYZ'));
  assert(args[2].timeout>0);
  assert.equal(args[1].stream,false);
});
test('network errors do not expose provider details',async()=>{
  await assert.rejects(load(async()=>{throw Error('private axios failure')})('ERROR'),error=>!String(error.message).includes('private axios failure'));
});

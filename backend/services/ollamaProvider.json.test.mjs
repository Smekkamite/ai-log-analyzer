import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const source=readFileSync(new URL('./ollamaProvider.js',import.meta.url),'utf8');
function load(post){
 const module={exports:{}};
 vm.runInNewContext(source,{module,exports:module.exports,require:id=>{
  if(id==='axios')return {post};throw Error(id);
 },process:{env:{}},console:{error(){}}});
 return module.exports.analyzeLogWithOllama;
}
const valid=JSON.stringify({severity:'high',summary:'DB timeout',issues:[{type:'error',message:'DB timeout',possibleCause:'network',suggestedFix:'Check DB'}],recommendedActions:['Check DB']});
test('accepts valid schema',async()=>{
 const value=await load(async()=>({data:{response:valid}}))('ERROR db');
 assert.equal(value.severity,'high');
 assert.equal(value.issues[0].type,'error');
});
test('rejects non-JSON',async()=>{
 await assert.rejects(load(async()=>({data:{response:'NOT JSON'}}))('ERROR'),/json|invalid|output/i);
});
test('rejects invalid structure',async()=>{
 await assert.rejects(load(async()=>({data:{response:'{"severity":"alien"}'}}))('ERROR'),/schema|invalid|output/i);
});
test('rejects unsupported severity with otherwise valid data',async()=>{
 const bad=JSON.stringify({...JSON.parse(valid),severity:'alien'});
 await assert.rejects(load(async()=>({data:{response:bad}}))('ERROR'),/invalid|schema|severity|output/i);
});
test('rejects malformed nested issues',async()=>{
 const bad=JSON.stringify({...JSON.parse(valid),issues:[{type:'error',message:42,possibleCause:'network',suggestedFix:'Check DB'}]});
 await assert.rejects(load(async()=>({data:{response:bad}}))('ERROR'),/invalid|schema|issue|output/i);
});
test('rejects nonstring actions',async()=>{
 const bad=JSON.stringify({...JSON.parse(valid),recommendedActions:[42]});
 await assert.rejects(load(async()=>({data:{response:bad}}))('ERROR'),/invalid|schema|action|output/i);
});

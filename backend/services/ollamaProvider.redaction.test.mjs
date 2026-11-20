import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const code=readFileSync(new URL('./ollamaProvider.js',import.meta.url),'utf8');
const reply=JSON.stringify({severity:'low',summary:'ok',issues:[],recommendedActions:[]});
test('redacts password and bearer without deleting the log',async()=>{
 let sent='';
 const module={exports:{}};
 vm.runInNewContext(code,{module,exports:module.exports,process:{env:{}},console:{error(){}},require:id=>{
  if(id!=='axios')throw Error(id);
  return {post:async(url,body)=>{sent=body.prompt;return {data:{response:reply}};}};
 }});
 await module.exports.analyzeLogWithOllama('2026-05-01 ERROR db password=hunter2 Authorization: Bearer SECRETXYZ Retry failed');
 assert(!sent.includes('hunter2'));
 assert(!sent.includes('SECRETXYZ'));
 assert(sent.includes('2026-05-01 ERROR db'));
 assert(sent.includes('Retry failed'));
});

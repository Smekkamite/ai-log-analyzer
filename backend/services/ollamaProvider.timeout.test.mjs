import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const code=readFileSync(new URL('./ollamaProvider.js',import.meta.url),'utf8');
const answer=JSON.stringify({severity:'low',summary:'ok',issues:[],recommendedActions:[]});
function load(env, post) {
 const module={exports:{}};
 vm.runInNewContext(code,{module,exports:module.exports,process:{env},console:{error(){}},require:id=>{
   if(id!=='axios')throw Error('Unexpected dependency');
   return {post};
 }});
 return module.exports;
}
test('sets the default Axios network timeout and requests a structured schema',async()=>{
 let config,payload;
 const provider=load({},async(url,body,options)=>{payload=body;config=options;return {data:{response:answer}};});
 await provider.analyzeLogWithOllama('WARN sample');
 assert.equal(config.timeout,120000);
 assert.equal(payload.timeout,undefined);
 assert.equal(payload.think,undefined);
 assert.equal(payload.format.type,'object');
 assert.equal(payload.format.properties.issues.items.properties.type.enum.join(','),'error,warning,info');
 assert.equal(payload.format.required.join(','),'severity,summary,issues,recommendedActions');
});
test('honors valid timeout configuration and rejects values outside the supported range',async()=>{
 let timeout;
 const provider=load({OLLAMA_TIMEOUT_MS:'180000'},async(url,body,options)=>{timeout=options.timeout;return {data:{response:answer}};});
 await provider.analyzeLogWithOllama('WARN sample');
 assert.equal(provider.getTimeoutMs(),180000);
 assert.equal(timeout,180000);
 for(const value of ['0','300001','NaN','1.5']) assert.equal(load({OLLAMA_TIMEOUT_MS:value},async()=>{}).getTimeoutMs(),120000);
});
test('Qwen3 thinking defaults off and can be explicitly enabled',async()=>{
 for(const env of [{OLLAMA_MODEL:'qwen3.5:4b'},{OLLAMA_MODEL:'qwen3.5:4b',OLLAMA_THINK:'true'},{OLLAMA_MODEL:'llama3.1:8b',OLLAMA_THINK:'false'}]){
  let payload;
  await load(env,async(url,body)=>{payload=body;return {data:{response:answer}};}).analyzeLogWithOllama('WARN sample');
  assert.equal(payload.think,env.OLLAMA_THINK==='true');
 }
});
test('distinguishes a timeout from a network error without leaking provider details',async()=>{
 for(const [code,expected] of [['ECONNABORTED','OLLAMA_TIMEOUT'],['ETIMEDOUT','OLLAMA_TIMEOUT'],['ECONNREFUSED','OLLAMA_UNAVAILABLE']]){
  const provider=load({},async()=>{const error=Error('private provider diagnostic');error.code=code;throw error;});
  await assert.rejects(provider.analyzeLogWithOllama('WARN sample'),error=>error.code===expected&&!error.message.includes('private'));
 }
});

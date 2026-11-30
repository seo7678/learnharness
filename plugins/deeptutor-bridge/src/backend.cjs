const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const BASE = 'http://127.0.0.1:8001';
const DOWN = "자료 엔진(DeepTutor)이 꺼져 있습니다 — 바탕 화면의 '공부앱 실행'을 눌러 주세요";
function basename(value) { return String(value || '자료').split(/[\/]/).pop(); }
function formatSources(sources) {
  if (!Array.isArray(sources) || !sources.length) return '관련 자료를 찾지 못했습니다.';
  return sources.map(s => `[${basename(s.title || s.source)} p.${s.page || '?'}] ${String(s.evidence_text || s.content || '').replace(/\s+/g,' ').trim().slice(0,300)}`).join('\n');
}
async function request(route, options = {}, signal) {
  const timeout = AbortSignal.timeout(30000);
  const combined = signal ? AbortSignal.any([signal, timeout]) : timeout;
  let response;
  try { response = await fetch(BASE + route, {...options, signal: combined}); }
  catch (e) { if (signal?.aborted) throw signal.reason || e; throw new Error(DOWN); }
  if (!response.ok) throw new Error(`자료 엔진 오류 (${response.status}): ${(await response.text()).slice(0,300)}`);
  const result = await response.json();
  if (result && result.error_type) throw new Error(`자료 검색 오류: ${result.error_type}`);
  return result;
}
function validateName(name) { if (typeof name !== 'string' || !name.trim() || name.length > 100 || /[\/\u0000-\u001f]/.test(name) || name === '.' || name === '..') throw new Error('올바른 자료함 이름을 입력해 주세요.'); return name.trim(); }
function activate(ctx) {
  const file = path.join(ctx.dataDirectory, 'settings.json');
  function getDefault() { try { const x=JSON.parse(fs.readFileSync(file,'utf8')); return validateName(x.defaultKb); } catch(e) { if (e.code === 'ENOENT') return 'v2g'; throw e; } }
  function setDefault(name) { name=validateName(name); fs.mkdirSync(ctx.dataDirectory,{recursive:true}); const tmp=file+'.'+crypto.randomUUID()+'.tmp'; try { fs.writeFileSync(tmp,JSON.stringify({defaultKb:name}),{flag:'wx',mode:0o600}); fs.renameSync(tmp,file); } finally { try { fs.unlinkSync(tmp); } catch(e) { if(e.code !== 'ENOENT') throw e; } } return {defaultKb:name}; }
  ctx.registerInstructions({agents:['teacher','practice'],text:'강의 슬라이드, 강의 PDF, 보고서 등 학습자 자료에서 가져온 수치·가정·사실을 말하기 전에 search_materials를 호출하세요.\n각 근거는 [파일 p.N] 형식으로 인용하세요. 관련 자료가 없으면 추측하지 말고 찾지 못했다고 말하세요.\n일반적인 교과서 지식은 인용 없이 가르쳐도 됩니다.'});
  ctx.registerTools({agents:['teacher','practice','prober'],create:()=>[{name:'search_materials',label:'자료 검색',description:'학습자의 강의 자료에서 근거를 검색합니다.',parameters:{type:'object',properties:{query:{type:'string',minLength:1},kb:{type:'string'},top_k:{type:'integer',minimum:1,maximum:8,default:5}},required:['query'],additionalProperties:false},execute:async(_id,input,signal)=>{ try { const kb=validateName(input.kb || getDefault()); if(typeof input.query!=='string'||!input.query.trim() || (input.top_k !== undefined && (!Number.isInteger(input.top_k)||input.top_k<1||input.top_k>8))) throw new Error('검색 입력이 올바르지 않습니다.'); const data=await request(`/api/knowledge-bases/${encodeURIComponent(kb)}/search`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({query:input.query,top_k:input.top_k ?? 5})},signal); return {content:[{type:'text',text:formatSources(data.sources)}],details:{}}; } catch(e) { if(signal?.aborted) throw e; return {content:[{type:'text',text:e.message}],details:{},isError:true}; } }}]});
  ctx.handle('status',async()=>{try { await request('/health/ready',{},ctx.signal); return {up:true}; } catch(e) { if(ctx.signal?.aborted) throw e; return {up:false,message:e.message}; }});
  ctx.handle('list',async()=>({defaultKb:getDefault(),knowledgeBases:(await request('/api/knowledge-bases',{},ctx.signal)).map(k=>({name:k.name,documents:k.statistics?.raw_documents ?? 0,status:k.status}))}));
  ctx.handle('set-default',async input=>setDefault(input?.kb));
  ctx.handle('create',async input=>{const name=validateName(input?.kb); const body=new FormData(); body.append('name',name); return request('/api/knowledge-bases',{method:'POST',body},ctx.signal);});
  ctx.handle('progress',async input=>request(`/api/knowledge-bases/${encodeURIComponent(validateName(input?.kb))}/progress`,{},ctx.signal));
  ctx.handle('upload',async input=>{const kb=validateName(input?.kb), name=basename(input?.name); if(!/\.(pdf|pptx|docx)$/i.test(name) || typeof input?.base64 !== 'string' || input.base64.length > 70_000_000 || !/^[A-Za-z0-9+/]*={0,2}$/.test(input.base64)) throw new Error('PDF, PPTX, DOCX 파일만 업로드할 수 있습니다 (최대 50MB).'); const body=new FormData(); body.append('files',new Blob([Buffer.from(input.base64,'base64')]),name); return request(`/api/knowledge-bases/${encodeURIComponent(kb)}/upload`,{method:'POST',body},ctx.signal);});
}
module.exports={activate,formatSources,request,DOWN};

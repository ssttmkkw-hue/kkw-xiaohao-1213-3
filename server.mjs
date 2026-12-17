import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {buildMessages,parseReply} from './persona.mjs';
import {synthesize,ttsAvailable,VOICE} from './tts.mjs';

// Settings come from the environment or from a .env file next to this script (never committed).
const envFile=fileURLToPath(new URL('.env',import.meta.url));
if(existsSync(envFile))process.loadEnvFile(envFile);
const env=process.env,PORT=env.PORT||5176;
// Two kinds of chat backend:
//   MIAN_GATEWAY  a self-hosted gateway: POST {model,messages,...} -> {reply}, no key
//   MIAN_URL      any Chat Completions endpoint (+ MIAN_KEY if it needs one)
const gateway=(env.MIAN_GATEWAY||'').replace(/\/$/,'');
const endpoint=env.MIAN_URL||'';
// Models are tried in this order. Free models first; qwen-flash and qwen-plus are paid, so they come last.
const GATEWAY_MODELS=['deepseek-v4.1-flash-1017','kimi-k3.1-pro','glm-5.4','deepseek-v4.1-flash-1214','deepseek-v4.1-flash',
  'qwen4-max','qwen3.8-max-0902','qwen-flash','qwen-plus'];
const models=(env.MIAN_MODELS||env.MIAN_MODEL||(gateway?GATEWAY_MODELS.join(','):'')).split(',').map(s=>s.trim()).filter(Boolean);
const online=!!(gateway||endpoint)&&models.length>0;
let lastModel=models[0]||null;
const ttsDir=fileURLToPath(new URL('.cache/tts/',import.meta.url));

const allowed=['index.html','style.css','art.js','rig.js','cat.js','app.js','chat.js','voice.js','screen.js','sw.js','manifest.webmanifest',
  'assets/mian.webp','assets/smile.webp','assets/icons.webp','assets/room.webp','assets/kitty.webp','assets/purr.webp',
  'assets/nap.webp','assets/bed.webp','assets/catch.webp','assets/toys.webp','assets/icon-192.png','assets/icon-512.png',
  'assets/voice/index.json','dev/meow.html'];
const isVoice=f=>/^assets\/voice\/[0-9a-f]{12}\.mp3$/.test(f);
// Optional recorded cat calls (see voice.js).
const isMeow=f=>/^assets\/meow\/([a-z0-9_-]+\.(mp3|ogg|wav)|index\.json)$/i.test(f);
const mime={html:'text/html; charset=utf-8',css:'text/css; charset=utf-8',js:'text/javascript; charset=utf-8',
  webp:'image/webp',png:'image/png',mp3:'audio/mpeg',ogg:'audio/ogg',wav:'audio/wav',json:'application/json; charset=utf-8',webmanifest:'application/manifest+json'};

async function ask(messages,use,timeout){
  if(gateway){
    const r=await fetch(gateway+'/',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({model:use,messages,temperature:.85,max_tokens:200}),signal:AbortSignal.timeout(timeout)});
    const j=await r.json().catch(()=>({}));
    if(!r.ok||typeof j.reply!=='string')throw Error('gateway '+r.status+' '+(j.err||''));
    return j.reply;
  }
  const r=await fetch(endpoint,{method:'POST',redirect:'error',headers:{'Content-Type':'application/json',...(env.MIAN_KEY?{Authorization:'Bearer '+env.MIAN_KEY}:{})},
    body:JSON.stringify({model:use,messages,temperature:.85,max_tokens:200}),signal:AbortSignal.timeout(timeout)});
  if(!r.ok)throw Error('upstream '+r.status);
  return (await r.json())?.choices?.[0]?.message?.content??'';
}
// Walk the model list. A model that fails is skipped for COOLDOWN so later messages do not wait on it again.
// If the current model is slow, the next one is started alongside it and the first good answer wins.
const COOLDOWN=10*60e3,HEDGE=4500,DEADLINE=16000;
const downUntil=new Map();
function chat(messages,cat){
  const started=Date.now(),errors=[];
  const ready=models.filter(m=>!(downUntil.get(m)>started));
  const queue=ready.length?ready:models.slice();   // everything cooling down: try them all again
  return new Promise((resolve,reject)=>{
    let done=false,running=0;
    const next=()=>{
      if(done)return;
      const use=queue.shift();
      if(!use||Date.now()-started>DEADLINE){if(!running)reject(Error(errors.join('; ')||'no model'));return}
      running++;
      const hedge=setTimeout(next,HEDGE);
      ask(messages,use,Math.max(3000,DEADLINE+1000-(Date.now()-started))).then(text=>{
        const out=parseReply(text,cat);
        if(!out)throw Error('empty reply');
        downUntil.delete(use);
        if(!done){done=true;lastModel=use;resolve({...out,model:use})}
      }).catch(e=>{
        errors.push(use+': '+e.message);
        downUntil.set(use,Date.now()+COOLDOWN);
        running--;clearTimeout(hedge);next();
      }).finally(()=>clearTimeout(hedge));
    };
    next();
  });
}

const server=createServer(async(req,res)=>{
  const json=(obj,status=200)=>{res.writeHead(status,{'Content-Type':'application/json;charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(obj))};
  const body=async(limit)=>{
    const parts=[];let len=0;
    for await(const chunk of req){if((len+=chunk.length)>limit)throw Object.assign(Error('too large'),{status:413});parts.push(chunk)}
    return JSON.parse(Buffer.concat(parts).toString());
  };
  const sameOrigin=()=>req.method==='POST'&&req.headers.origin==='http://'+req.headers.host&&req.headers['content-type']==='application/json';
  try{
    const path=decodeURIComponent(req.url.split('?')[0]);
    if(!['localhost:'+PORT,'127.0.0.1:'+PORT].includes(req.headers.host))return json({},403);
    if(path==='/api/status')return json({online,model:online?lastModel:null,tts:await ttsAvailable()});
    if(path==='/api/chat'){
      if(!online)return json({},503);
      if(!sameOrigin())return json({},403);
      const request=await body(32768);
      const log=Array.isArray(request.log)?request.log:[];
      if(!log.length)return json({},400);
      const t0=Date.now();
      try{
        const out=await chat(buildMessages({cat:!!request.cat,log,memory:request.memory||{}}),!!request.cat);
        console.log('[chat]',out.model,Date.now()-t0+'ms',out.reply);
        return json(out);
      }catch(e){console.warn('[chat] failed',Date.now()-t0+'ms',e.message);return json({},502)}
    }
    if(path==='/api/tts'){
      if(!sameOrigin())return json({},403);
      if(!await ttsAvailable())return json({},503);
      const text=String((await body(4096)).text||'').trim().slice(0,200);
      if(!text)return json({},400);
      const buf=await readFile(await synthesize(text,ttsDir));
      res.writeHead(200,{'Content-Type':'audio/mpeg','Cache-Control':'private, max-age=86400'});
      return res.end(buf);
    }
    const f=path==='/'?'index.html':path.slice(1);
    if(!allowed.includes(f)&&!isVoice(f)&&!isMeow(f))return json({},404);
    const file=new URL(f,import.meta.url),info=await stat(file);
    // Revalidate code on every load. Images and voice clips may be reused for a day, then checked by ETag.
    const etag='"'+info.size.toString(36)+'-'+Math.round(info.mtimeMs).toString(36)+'"';
    const ext=f.split('.').pop();
    const headers={'Content-Type':mime[ext],'ETag':etag,'Cache-Control':/^(webp|png|mp3|ogg|wav)$/.test(ext)?'public, max-age=86400':'no-cache'};
    if(req.headers['if-none-match']===etag){res.writeHead(304,headers);return res.end()}
    res.writeHead(200,headers);res.end(await readFile(file));
  }catch(e){
    if(e.code==='ENOENT')return json({},404);
    console.warn('[error]',e.message);
    json({},e.status||500);
  }
});
server.listen(Number(PORT),'127.0.0.1',()=>{
  console.log('http://127.0.0.1:'+PORT);
  console.log(online?'对话：在线 '+(gateway?'网关':'Chat Completions')+'，模型顺序 '+models.join(' > '):'对话：本地预设（未配置在线模型）');
  ttsAvailable().then(ok=>console.log(ok?'语音：edge-tts '+VOICE.name:'语音：未找到 edge-tts，网页会退回浏览器自带朗读'));
});

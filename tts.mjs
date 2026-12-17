// Speech synthesis for the human form. Shared by server.mjs (live replies) and tools/prebake-voice.mjs (fixed lines).
// Provider is chosen by MIAN_TTS. Only 'edge' (edge-tts, pip install edge-tts, no key) is implemented for now;
// to add Alibaba CosyVoice or Doubao, write a function with the same shape as edgeSynth (text, output .mp3 path)
// and register it in PROVIDERS. Changing provider or voice changes every voiceKey, so rerun the prebake script.
import {spawn} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdir,readFile,writeFile,rename,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

export const VOICE={
  provider:process.env.MIAN_TTS||'edge',
  name:process.env.MIAN_VOICE||'zh-CN-XiaoyiNeural',
  rate:process.env.MIAN_VOICE_RATE||'+4%',
  pitch:process.env.MIAN_VOICE_PITCH||'+6Hz'
};
const PY=process.env.MIAN_PYTHON||'python';

// What the bubble shows and what the voice reads differ slightly: drop hearts, turn tildes into pauses.
export function speakable(text){
  return String(text).replace(/♡/g,'').replace(/～(?=[，。！？…!?,.]|$)/g,'').replace(/～/g,'，').replace(/\s+/g,' ').trim();
}
export function voiceKey(text){
  return createHash('sha1').update(VOICE.provider+'|'+VOICE.name+'|'+VOICE.rate+'|'+VOICE.pitch+'|'+speakable(text)).digest('hex').slice(0,12);
}

function run(args){
  return new Promise((resolve,reject)=>{
    const p=spawn(PY,args,{stdio:['ignore','ignore','pipe'],windowsHide:true});
    let err='';p.stderr.on('data',d=>err+=d);
    const timer=setTimeout(()=>{p.kill();reject(Error('edge-tts timeout'))},20000);
    p.on('error',e=>{clearTimeout(timer);reject(e)});
    p.on('close',code=>{clearTimeout(timer);code===0?resolve():reject(Error(err.trim().split('\n').pop()||'edge-tts exit '+code))});
  });
}

async function edgeSynth(text,out){
  const src=out+'.txt';
  try{
    await writeFile(src,text,'utf8');
    await run(['-m','edge_tts','--voice',VOICE.name,'--rate='+VOICE.rate,'--pitch='+VOICE.pitch,'-f',src,'--write-media',out]);
  }finally{rm(src,{force:true})}
}
const PROVIDERS={
  edge:{synth:edgeSynth,check:()=>run(['-m','edge_tts','--version'])}
  // cosyvoice:{synth:async(text,out)=>{...},check:async()=>{...}},
  // doubao:{synth:async(text,out)=>{...},check:async()=>{...}}
};
let available=null;
export function ttsAvailable(){
  const p=PROVIDERS[VOICE.provider];
  return available??=p?p.check().then(()=>true,()=>false):Promise.resolve(false);
}

// Synthesize into dir/<key>.mp3 unless it is already there. Returns the file path.
const pending=new Map();
let active=0;const queue=[];
const slot=()=>active<2?(active++,Promise.resolve()):new Promise(r=>queue.push(r));
const free=()=>{active--;const next=queue.shift();if(next){active++;next()}};
export async function synthesize(text,dir){
  const key=voiceKey(text),file=join(dir,key+'.mp3');
  try{await readFile(file);return file}catch{}
  if(pending.has(key))return pending.get(key);
  const job=(async()=>{
    await mkdir(dir,{recursive:true});
    await slot();
    const tmp=join(tmpdir(),'mian-'+key+'-'+process.pid+'.mp3');
    try{
      await PROVIDERS[VOICE.provider].synth(speakable(text),tmp);
      await rename(tmp,file).catch(async()=>{await writeFile(file,await readFile(tmp))});
      return file;
    }finally{free();rm(tmp,{force:true})}
  })();
  pending.set(key,job);
  try{return await job}finally{pending.delete(key)}
}

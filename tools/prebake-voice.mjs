// Pre-record the human form's fixed lines with edge-tts, so they play without a server (GitHub Pages, offline).
// Run from the project root after editing lines in app.js or chat.js:  node tools/prebake-voice.mjs
// Writes assets/voice/<key>.mp3 and assets/voice/index.json ({line text: file}). Removes clips no longer used.
// Lines built at run time (with the nickname, the favourite, model replies) are synthesized live by server.mjs.
import {readFileSync,writeFileSync,readdirSync,rmSync,statSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {synthesize,voiceKey,VOICE,ttsAvailable} from '../tts.mjs';
const root=new URL('../',import.meta.url),dir=new URL('assets/voice/',root);
const read=f=>readFileSync(new URL(f,root),'utf8');

// The parts of the code that hold the human form's spoken lines.
function between(src,from,to){
  const a=src.indexOf(from);if(a<0)throw Error('marker not found: '+from);
  const b=src.indexOf(to,a+from.length);if(b<0)throw Error('marker not found: '+to);
  return src.slice(a,b);
}
const app=read('app.js'),chat=read('chat.js');
const regions=[
  between(app,"human:{\n      morning:","cat:{"),                 // greetings
  between(app,'const lines={','const counts={};'),                 // touch lines and the Lv.2 extras
  between(app,'const gifts=[','];'),                               // gift thank-yous
  "'今天已经收到过啦～ 不过你记得送我，我就很开心。' '变回来啦，手心还暖着呢。' '你来啦～ 我是绵绵，以后这间小屋就是我们俩的啦。'",
  between(chat,"if(learned==='nick')","// What the online model")      // local chat replies
];
// Whole string literals with Chinese text. Pieces glued to variables with + are skipped:
// those lines change per user and go through live TTS instead.
const lines=new Set();
for(const src of regions){
  for(const m of src.matchAll(/'([^'\\\n]*[一-鿿][^'\\\n]*)'/g)){
    const before=src.slice(0,m.index).trimEnd().slice(-1),after=src.slice(m.index+m[0].length).trimStart()[0];
    if(before==='+'||after==='+')continue;
    if(/喵|呼噜/.test(m[1]))continue;           // cat-only replies
    if(m[1].length<4||/^[^一-鿿]*$/.test(m[1]))continue;
    lines.add(m[1]);
  }
}
// A few gift names and labels share the regions; keep only sentences.
for(const s of lines)if(s.length<6&&!/[。！？～…]/.test(s))lines.delete(s);

if(process.argv.includes('--list')){console.log([...lines].join('\n'));console.log(lines.size+' lines');process.exit(0)}
if(!await ttsAvailable()){console.error('edge-tts not found. pip install edge-tts');process.exit(1)}
console.log(lines.size+' lines, voice '+VOICE.name+' '+VOICE.rate+' '+VOICE.pitch);
const index={};let made=0,i=0;
await Promise.all([...lines].map(async text=>{
  const key=voiceKey(text),file=new URL(key+'.mp3',dir);
  let fresh=false;try{statSync(file)}catch{fresh=true}
  await synthesize(text,fileURLToPath(dir));
  index[text]=key+'.mp3';if(fresh)made++;
  if(++i%20===0)console.log(i+'/'+lines.size);
}));
const sorted=Object.fromEntries(Object.entries(index).sort(([a],[b])=>a.localeCompare(b,'zh')));
writeFileSync(new URL('index.json',dir),JSON.stringify(sorted,null,1)+'\n');
const keep=new Set(Object.values(index));
let removed=0;
for(const f of readdirSync(dir))if(f.endsWith('.mp3')&&!keep.has(f)){rmSync(new URL(f,dir));removed++}
let bytes=0;for(const f of keep)bytes+=statSync(new URL(f,dir)).size;
console.log('done: '+keep.size+' clips ('+(bytes/1048576).toFixed(1)+' MB), '+made+' new, '+removed+' removed');

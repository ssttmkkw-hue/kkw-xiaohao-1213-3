import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
const {MIAN_MODEL:model,MIAN_URL:endpoint,MIAN_KEY:key,PORT=5176}=process.env;
const online=!!(model&&endpoint);
const allowed=['index.html','style.css','art.js','rig.js','cat.js','app.js','chat.js','sw.js','manifest.webmanifest',
  'assets/mian.webp','assets/smile.webp','assets/icons.webp','assets/room.webp','assets/kitty.webp','assets/purr.webp',
  'assets/nap.webp','assets/bed.webp','assets/catch.webp','assets/toys.webp','assets/icon-192.png','assets/icon-512.png'];
const mime={html:'text/html; charset=utf-8',css:'text/css; charset=utf-8',js:'text/javascript; charset=utf-8',
  webp:'image/webp',png:'image/png',webmanifest:'application/manifest+json'};
const clip=(v,n)=>String(v??'').replace(/[\r\n]/g,' ').slice(0,n);
// Turn the client's memory into a short, sanitised context line for the system prompt.
function context(m={}){
  const bits=[];
  if(m.nickname)bits.push('用户希望你叫TA「'+clip(m.nickname,12)+'」');
  if(m.favorite)bits.push('用户说过喜欢'+clip(m.favorite,16));
  const days=Math.max(1,Math.min(9999,Number(m.days)||1)),level=Math.max(1,Math.min(99,Number(m.level)||1));
  bits.push('你们相识第'+days+'天，亲密度等级'+level+(level<3?'，还在慢慢熟悉':level<6?'，已经很亲近':'，彼此非常依恋'));
  const h=Number(m.hour);
  if(h>=0&&h<24)bits.push('现在是用户当地'+h+'点'+(h<5||h>=23?'，已经很晚了':''));
  return bits.join('；')+'。';
}
const server=createServer(async(req,res)=>{
  const json=(obj,status=200)=>{res.writeHead(status,{'Content-Type':'application/json;charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(obj))};
  try{
    const path=req.url.split('?')[0];
    if(!['localhost:'+PORT,'127.0.0.1:'+PORT].includes(req.headers.host))return json({},403);
    if(path==='/api/status')return json({online});
    if(path==='/api/chat'){
      if(!online)return json({},503);
      if(req.method!=='POST'||req.headers.origin!=='http://'+req.headers.host||req.headers['content-type']!=='application/json')return json({},403);
      const parts=[];let len=0;
      for await(const chunk of req){if((len+=chunk.length)>32768)return json({},413);parts.push(chunk)}
      const request=JSON.parse(Buffer.concat(parts).toString());
      const log=Array.isArray(request)?request:Array.isArray(request.log)?request.log:[];
      if(!log.length)return json({},400);
      const form=request.cat?'你现在变成了银白小猫，仍能说人话，可以自然地提及猫爪、毛线球和呼噜声。':'你现在是人形，能变成银白小猫。';
      const messages=[{role:'system',content:form+'你叫绵绵，24岁的虚构猫耳女生，和用户在星月小屋聊天。用中文，温柔亲近，偶尔俏皮。认真回应细节，像恋人日常相处，避免重复和说教，不写动作旁白。仅回复一到两句，尽量不超过50字。'+context(request.memory)},...log.slice(-16).map(m=>({role:m.role==='assistant'?'assistant':'user',content:String(m.text).slice(0,300)}))];
      const r=await fetch(endpoint,{method:'POST',redirect:'error',headers:{'Content-Type':'application/json',...(key?{Authorization:'Bearer '+key}:{})},body:JSON.stringify({model,messages}),signal:AbortSignal.timeout(16500)});
      if(!r.ok)return json({},502);
      const reply=(await r.json())?.choices?.[0]?.message?.content?.trim().slice(0,300);
      return reply?json({reply}):json({},502);
    }
    const f=path==='/'?'index.html':path.slice(1);
    if(!allowed.includes(f))return json({},404);
    const file=new URL(f,import.meta.url),info=await stat(file);
    // Revalidate code on every load. Images may be reused for a day, then checked by ETag.
    const etag='"'+info.size.toString(36)+'-'+Math.round(info.mtimeMs).toString(36)+'"';
    const ext=f.split('.').pop();
    const headers={'Content-Type':mime[ext],'ETag':etag,'Cache-Control':/^(webp|png)$/.test(ext)?'public, max-age=86400':'no-cache'};
    if(req.headers['if-none-match']===etag){res.writeHead(304,headers);return res.end()}
    res.writeHead(200,headers);res.end(await readFile(file));
  }catch{json({},500)}
});
server.listen(Number(PORT),'127.0.0.1',()=>console.log('http://127.0.0.1:'+PORT));

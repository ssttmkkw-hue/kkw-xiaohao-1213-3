import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
const {MIAN_MODEL:model,MIAN_URL:endpoint,MIAN_KEY:key,PORT=5176}=process.env;
const online=!!(model&&endpoint);
const allowed=['index.html','style.css','app.js','chat.js','rig.js','assets/mian.png','assets/smile.png','assets/icons.png','assets/room.png','cat.js','assets/kitty.png','assets/purr.png','assets/nap.png','assets/bed.png','assets/catch.png','assets/toys.png'];
const mime={html:'text/html; charset=utf-8',css:'text/css',js:'text/javascript',png:'image/png'};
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
      const log=Array.isArray(request)?request:request.log;
      const form=request.cat?'你现在变成了银白小猫，仍能说人话，可以自然地提及猫爪、毛线球和呼噜声。':'你现在是人形，能变成银白小猫。';
      const messages=[{role:'system',content:form+'你叫绵绵，24岁的虚构猫耳女生，和用户在星月小屋聊天。用中文，温柔亲近，偶尔俏皮。认真回应细节，像恋人日常相处，避免重复和说教，不写动作旁白。仅回复一到两句，尽量不超过50字。'},...log.slice(-16).map(m=>({role:m.role==='assistant'?'assistant':'user',content:String(m.text).slice(0,300)}))];
      const r=await fetch(endpoint,{method:'POST',redirect:'error',headers:{'Content-Type':'application/json',...(key?{Authorization:'Bearer '+key}:{})},body:JSON.stringify({model,messages}),signal:AbortSignal.timeout(16500)});
      if(!r.ok)return json({},502);
      const reply=(await r.json()).choices[0].message.content.trim().slice(0,300);
      return json({reply});
    }
    const f=path==='/'?'index.html':path.slice(1);
    if(!allowed.includes(f))return json({},404);
    const buf=await readFile(new URL(f,import.meta.url));
    res.writeHead(200,{'Content-Type':mime[f.split('.').pop()]});res.end(buf);
  }catch{json({},500)}
});
server.listen(Number(PORT),'127.0.0.1',()=>console.log('http://127.0.0.1:'+PORT));

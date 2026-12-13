'use strict';
const $=s=>document.querySelector(s),all=s=>document.querySelectorAll(s);
const icons={
  heart:'<path fill="currentColor" stroke="none" d="M12 21S1 15 1 8.2C1 2 8 .5 12 6c4-5.5 11-4 11 2.2C23 15 12 21 12 21"/>',
  music:'<path d="M9 17V5l12-2v12M9 9l12-2"/><ellipse cx="6" cy="17.7" rx="3" ry="2.6" fill="currentColor"/><ellipse cx="18" cy="15.6" rx="3" ry="2.6" fill="currentColor"/>',
  menu:'<rect x="3" y="3" width="7" height="7" rx="2.3"/><rect x="14" y="3" width="7" height="7" rx="2.3"/><rect x="3" y="14" width="7" height="7" rx="2.3"/><rect x="14" y="14" width="7" height="7" rx="2.3"/>',
  expand:'<path d="M4 9V6q0-2 2-2h3m6 0h3q2 0 2 2v3m0 6v3q0 2-2 2h-3m-6 0H6q-2 0-2-2v-3"/>',
  shrink:'<path d="M3 9h6V3m6 0v6h6m0 6h-6v6M9 21v-6H3"/>',
  voice:'<path stroke-width="2.7" d="M3 10v4m4.5-7v10M12 3v18m4.5-14v10m4.5-7v4"/>',
  chat:'<path d="M5 18C-1 13 2 3 12 3c12 0 14 17 0 17q-2 0-4-.6l-4 1.4z"/><path stroke-width="2.7" d="M8 11.7h.1m3.9 0h.1m3.9 0h.1"/>',
  send:'<path d="M2 10.5 21 3l-7 19-3.6-8.4z" fill="currentColor"/><path d="m10 14 6.8-6.7" stroke="#f584a3" stroke-width="1.45"/>',
  close:'<path d="M6 6l12 12M6 18 18 6"/>',
  star:'<path fill="#ffdfa4" stroke="#dfa063" d="m12 2 3.3 6.5 7.2 1-5.2 5 1.2 7-6.5-3.3-6.5 3.3 1.2-7-5.2-5 7.2-1Z"/>',
  flower:'<path fill="#ffbbcb" d="M8.2 7a4 4 0 1 1 7.6 0c5.6-2 8.8 5.6 3.1 7.4 3.4 5.2-3.9 9.1-6.9 4-3 5.1-10.3 1.2-6.9-4C-.6 12.6 2.6 5 8.2 7Z"/><circle cx="12" cy="12" r="3" fill="#ffedb5"/>',
  moon:'<path fill="#ddcdff" stroke="#ad89d3" d="M20.9 15A9.6 9.6 0 0 1 9 3.1 9.6 9.6 0 1 0 20.9 15Z"/>'
};
const svg=k=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[k]+'</svg>';
all('[data-i]').forEach(i=>i.innerHTML=svg(i.dataset.i));
const rig=character(),home=$('#home'),details=$('#details'),veil=$('.veil'),touch=$('#touch'),field=$('#message');
const intro=$('#words').textContent;
const data={points:36,history:[],since:Date.now(),sound:true,read:false,dust:true,night:false,gifts:[0,0,0],nickname:'',favorite:''};
try{Object.assign(data,JSON.parse(localStorage.getItem('mian.v1')))}catch{}
function save(){try{localStorage.setItem('mian.v1',JSON.stringify(data))}catch{}}
function level(){return 1+Math.floor(data.points/100)}
function render(){
  $('#level').textContent=level();
  $('.meter span').style.width=data.points%100+'%';
  $('#dust').hidden=!data.dust;
  document.body.classList.toggle('night',!!data.night);
  save();
}
render();
let timer;
function toast(s,ms=1700){
  const el=$('#toast');el.textContent=s;el.classList.add('show');
  clearTimeout(timer);timer=setTimeout(()=>el.classList.remove('show'),ms);
}
for(let i=0;i<38;i++){
  const el=document.createElement('span');
  const star=i%4===0;
  if(star)el.className='star';
  el.style.cssText='left:'+(i%2?Math.random()*25:75+Math.random()*25)+'%;top:'+Math.random()*82+'%;--size:'+(star?2+Math.random()*2:.35+Math.random()*.8)+'cqw;--period:'+(3+Math.random()*4)+'s;--delay:-'+Math.random()*8+'s';
  $('#dust').append(el);
}
function hearts(x=82,y=39){
  if(x>31&&x<68&&y>23&&y<52)x=x<50?23:77;
  for(let i=0;i<9;i++){
    const el=document.createElement('span');
    el.textContent=i%3?'♥':'✦';
    el.style.cssText='left:'+x+'%;top:'+y+'%;color:'+(i%3?'#ff90af':'#ffe083');
    $('#effects').append(el);
    const dx=Math.random()*32-16;
    el.animate([{transform:'scale(.1)',opacity:0},{opacity:1,offset:.16},{transform:'translate('+dx+'cqw,-'+(9+Math.random()*11)+'cqh) rotate('+dx*2+'deg) scale('+(Math.random()+.35)+')',opacity:0}],{duration:1000+Math.random()*700,delay:i*38,fill:'both',easing:'ease-out'}).onfinish=()=>el.remove();
  }
}
let ctx,musicTimer,beat=0,music=false;
function audio(){
  if(!window.AudioContext)return;
  ctx??=new AudioContext();
  if(ctx.state==='suspended')ctx.resume();
}
function note(n,delay=0,length=.55,vol=.055){
  if(!ctx)return;
  const t=ctx.currentTime+delay;
  const osc=ctx.createOscillator(),gain=ctx.createGain();
  osc.frequency.value=440*2**((n-69)/12);
  osc.connect(gain).connect(ctx.destination);
  gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(vol,t+.025);gain.gain.exponentialRampToValueAtTime(.00001,t+length);
  osc.start(t);osc.stop(t+length+.1);
}
function chime(seq=[76,81]){if(data.sound){audio();seq.forEach((n,i)=>note(n,.09*i))}}
function play(){
  if(document.hidden)return;
  const chords=[[48,55,64,71],[43,50,59,62],[45,52,60,67],[41,48,57,64]];
  const tune=[76,0,79,83,0,81,79,0,74,0,71,74,79,0,0,0,72,76,0,79,83,0,81,76,77,0,76,72,0,0,74,0];
  const c=chords[Math.floor(beat/8)%4],n=tune[beat%32];
  if(beat%2===0)note(c[(beat%8)/2],0,3.6,.048);
  if(n){note(n,0,2.4,.027);note(n,.35,2.7,.008)}
  beat++;
}
$('#music').onclick=()=>{
  audio();if(!ctx)return toast('当前浏览器无法播放音乐');
  music=!music;$('#music').setAttribute('aria-pressed',music);
  if(music){play();musicTimer=setInterval(play,465)}else clearInterval(musicTimer);
  toast(music?'正在播放 · 星星慢慢睡':'音乐已关闭');
};
let utter;
function quiet(){
  if(utter){utter.onend=utter.onerror=null;speechSynthesis.cancel();utter=null}
  $('#speak').classList.remove('active');rig.speak(0);
}
function read(){
  if(utter)return quiet();
  if(!window.speechSynthesis)return toast('浏览器暂不支持朗读');
  const u=utter=new SpeechSynthesisUtterance($('#words').textContent.replace(/[♡～]/g,' '));
  u.lang='zh-CN';u.rate=1.04;u.pitch=1.16;
  const voices=speechSynthesis.getVoices().filter(v=>/^zh[-_]CN/i.test(v.lang));
  u.voice=voices.find(v=>/Xiaoxiao|Xiaoyi|Huihui|Tingting|女/i.test(v.name))||voices[0]||null;
  u.onstart=()=>rig.speak(50);
  u.onend=()=>quiet();u.onerror=()=>{quiet();toast('没有可用的中文语音')};
  $('#speak').classList.add('active');speechSynthesis.speak(u);
}
$('#speak').onclick=read;
function addLog(role,text){data.history.push({role,text});data.history=data.history.slice(-100);save()}
function say(text,act='talk',points=1,x,y){
  quiet();
  $('#words').textContent=text;$('#words').scrollTop=0;
  $('.bubble').animate([{transform:'translateY(5px) scale(.97)'},{transform:'none'}],{duration:280});
  rig.react(act,act==='hug'?3:act==='talk'?1:2.2);
  rig.speak(Math.min(3.4,text.length*.115));
  if(data.read)read();
  if(points){
    const before=level();
    data.points+=points;
    render();
    if(points>1)hearts(x,y);
    if(before<level())toast('亲密度升级啦！ Lv.'+level());
    else if(points>1)toast('♡  亲密度 +'+points,1050);
  }
  addLog('assistant',text);
}
const lines={
  bell:['叮～ 这是我们俩的暗号。','铃铛响一下，我就靠近你一点。','听见了吗？刚刚是铃铛在说喜欢你。'],
  pet:['呜噜呜噜……再摸一会儿嘛。','你的手好暖，借我当一下枕头？','嗯，就这里～ 耳朵也想被摸摸。'],
  ear:['呀！耳朵会痒的……再来一下？','听见啦，两只耳朵都在听你说话。','嘘，靠近点，我告诉你一个秘密。'],
  cheek:['戳到一只软绵绵的我啦！','脸红才不是因为热呢……','不许偷笑，该我捏捏你的脸啦～'],
  feed:['啊呜～ 草莓尖尖留给你。','嘴角有奶油？帮我擦一下嘛。','这个好好吃！明天我们一起做吧？'],
  hug:['抱紧一点，今天就这样充充电吧。','抓到你啦，数到十才放开。','让我靠一会儿……好喜欢这一刻。']
};
const counts={};
function next(k,list){let n=counts[k]||0;counts[k]=n+1;return list[n%list.length]}
function act(k,x=81,y=36){
  chime(k==='bell'?[88,95,100,95]:k==='hug'?[64,71,76]:k==='ear'?[86,88]:[76,81]);
  say(next(k,lines[k]),k,k==='hug'?5:3,x,y);
  if(k==='feed'){
    let cake=document.createElement('div');cake.className='item cake';cake.style.cssText='position:absolute;left:32%;top:79%';
    $('#effects').append(cake);
    cake.animate([{transform:'scale(1.4)'},{transform:'translate(9cqw,-32cqh) scale(.85)',offset:.65},{transform:'translate(10cqw,-33cqh) scale(.08)',opacity:0}],{duration:900,easing:'ease-in-out'}).onfinish=()=>cake.remove();
  }
}
all('[data-act]').forEach(b=>b.onclick=()=>act(b.dataset.act));
let drag=null;
touch.onpointerdown=e=>{
  touch.setPointerCapture(e.pointerId);
  drag={x:e.clientX,y:e.clientY,rub:false};
};
touch.onpointermove=e=>{
  if(!drag||Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<16)return;
  if(!drag.rub){rig.react('pet',4);drag.rub=true}
};
touch.onpointercancel=()=>drag=null;
touch.onpointerup=e=>{
  if(!drag)return;
  const b=home.getBoundingClientRect(),m=$('#model').getBoundingClientRect();
  const px=(e.clientX-m.left)/m.width,py=(e.clientY-m.top)/m.height;
  act(drag.rub?'pet':py<.165&&Math.abs(px-.5)>.15?'ear':py<.265?'pet':py<.43?'cheek':Math.abs(px-.545)<.092&&Math.abs(py-.495)<.06?'bell':'hug',(e.clientX-b.left)/b.width*100,(e.clientY-b.top)/b.height*100);
  drag=null;
};
touch.onclick=e=>{if(e.detail===0)act('pet')};
function pure(on){
  home.classList.toggle('pure',on);$('#back').hidden=!on;
  $('header').inert=$('#dock').inert=on;
  (on?$('#back'):$('#clean')).focus({preventScroll:true});
}
$('#clean').onclick=()=>pure(true);$('#back').onclick=()=>pure(false);
const gifts=[['flower','樱花','你送的花，我想夹进最喜欢的书里。'],['star','星星','收到一颗星星！那我许愿，明天也能见到你。'],['moon','月亮','今晚的月亮归我，我的晚安归你 ♡']];
const settings={sound:'互动音效',read:'自动朗读',dust:'星光粒子',night:'月光模式'};
let returnFocus,remote=false;
function closeSheet(){
  veil.hidden=true;
  for(const el of [$('header'),$('#dock'),touch])el.inert=false;
  returnFocus?.focus({preventScroll:true});
}
function sheet(page){
  returnFocus=document.activeElement;
  for(const el of [$('header'),$('#dock'),touch])el.inert=true;
  $('#heading').textContent={profile:'我和绵绵',history:'对话记录',gifts:'送她一份礼物',settings:'小屋设置'}[page];
  veil.hidden=false;details.replaceChildren();
  if(page==='settings'){
    for(const [k,name] of Object.entries(settings)){
      const row=document.createElement('div');row.className='row';
      row.innerHTML='<span>'+name+'</span><button class="switch" role="switch" aria-label="'+name+'" aria-checked="'+data[k]+'"></button>';
      row.lastChild.onclick=()=>{data[k]=!data[k];row.lastChild.setAttribute('aria-checked',data[k]);render();if(k==='sound')chime();if(k==='read')data[k]?read():quiet()};
      details.append(row);
    }
    details.insertAdjacentHTML('beforeend','<p class="note">轻点耳朵、脸颊和铃铛，或滑动摸摸头。<br>对话模式 · '+(remote?'在线模型':'本地互动')+'　记录保存在本机</p>');
  }
  if(page==='history'){
    for(const msg of data.history.length?data.history:[{text:intro}]){
      const el=document.createElement('div');el.className='log'+(msg.role==='user'?' you':'');el.textContent=msg.text;details.append(el);
    }
  }
  if(page==='gifts'){
    details.innerHTML='<div class="choices">'+gifts.map(([icon,name],i)=>'<button>'+svg(icon)+name+'<small>已送 '+data.gifts[i]+' 次</small></button>').join('')+'</div><p class="note">每份礼物都会增加 8 点亲密度 ♡</p>';
    all('.choices button').forEach((b,i)=>b.onclick=()=>{data.gifts[i]++;closeSheet();chime([72,76,79,84]);say(gifts[i][2],'gift',8)});
  }
  if(page==='profile'){
    const days=Math.max(1,Math.floor((Date.now()-data.since)/86400000)+1);
    details.innerHTML='<div class="bio"><div class="avatar"></div><div>绵绵　♡ Lv.'+level()+'<br>我们相遇的第 '+days+' 天</div></div><p>亲密度　'+data.points%100+' / 100</p><div class="meter"><span style="width:'+data.points%100+'%"></span></div><p class="note">喜欢草莓蛋糕、雨天的被窝，还有你摸我耳朵时，故意放轻的手。<br>收到的礼物　'+data.gifts.reduce((a,b)=>a+b,0)+' 份</p>';
  }
  $('#close').focus({preventScroll:true});details.scrollTop=page==='history'?details.scrollHeight:0;
}
all('[data-page]').forEach(b=>b.onclick=()=>sheet(b.dataset.page));
$('#close').onclick=closeSheet;veil.onclick=e=>{if(e.target===veil)closeSheet()};
document.onkeydown=e=>{
  if(e.key==='Escape'){if(!veil.hidden)closeSheet();else if(home.classList.contains('pure'))pure(false)}
  if(e.key==='Tab'&&!veil.hidden){
    const list=all('#sheet button'),first=list[0],last=list[list.length-1];
    if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}
    else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}
  }
};

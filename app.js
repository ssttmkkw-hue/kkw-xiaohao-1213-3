'use strict';
const $=s=>document.querySelector(s),all=s=>document.querySelectorAll(s);
const icons={
  heart:'<path fill="currentColor" stroke="none" d="M12 21S1 15 1 8.2C1 2 8 .5 12 6c4-5.5 11-4 11 2.2C23 15 12 21 12 21"/>',
  music:'<path d="M9 17V5l12-2v12M9 9l12-2"/><ellipse cx="6" cy="17.7" rx="3" ry="2.6" fill="currentColor"/><ellipse cx="18" cy="15.6" rx="3" ry="2.6" fill="currentColor"/>',
  menu:'<rect x="3" y="3" width="7" height="7" rx="2.3"/><rect x="14" y="3" width="7" height="7" rx="2.3"/><rect x="3" y="14" width="7" height="7" rx="2.3"/><rect x="14" y="14" width="7" height="7" rx="2.3"/>',
  expand:'<path d="M4 9V6q0-2 2-2h3m6 0h3q2 0 2 2v3m0 6v3q0 2-2 2h-3m-6 0H6q-2 0-2-2v-3"/>',
  shrink:'<path d="M3 9h6V3m6 0v6h6m0 6h-6v6M9 21v-6H3"/>',
  eye:'<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="2.9"/><path d="M4 20 20 4"/>',
  rotate:'<rect x="7" y="2.5" width="10" height="19" rx="2.2"/><path d="M11 18.5h2"/><path d="M20.5 9.5a8.5 8.5 0 0 0-3-5m-14 10a8.5 8.5 0 0 0 3 5M17.5 2v2.5H20M6.5 22v-2.5H4" stroke-width="1.4"/>',
  voice:'<path stroke-width="2.7" d="M3 10v4m4.5-7v10M12 3v18m4.5-14v10m4.5-7v4"/>',
  chat:'<path d="M5 18C-1 13 2 3 12 3c12 0 14 17 0 17q-2 0-4-.6l-4 1.4z"/><path stroke-width="2.7" d="M8 11.7h.1m3.9 0h.1m3.9 0h.1"/>',
  send:'<path d="M2 10.5 21 3l-7 19-3.6-8.4z" fill="currentColor"/><path d="m10 14 6.8-6.7" stroke="#f584a3" stroke-width="1.45"/>',
  close:'<path d="M6 6l12 12M6 18 18 6"/>',
  star:'<path fill="#ffdfa4" stroke="#dfa063" d="m12 2 3.3 6.5 7.2 1-5.2 5 1.2 7-6.5-3.3-6.5 3.3 1.2-7-5.2-5 7.2-1Z"/>',
  flower:'<path fill="#ffbbcb" d="M8.2 7a4 4 0 1 1 7.6 0c5.6-2 8.8 5.6 3.1 7.4 3.4 5.2-3.9 9.1-6.9 4-3 5.1-10.3 1.2-6.9-4C-.6 12.6 2.6 5 8.2 7Z"/><circle cx="12" cy="12" r="3" fill="#ffedb5"/>',
  moon:'<path fill="#ddcdff" stroke="#ad89d3" d="M20.9 15A9.6 9.6 0 0 1 9 3.1 9.6 9.6 0 1 0 20.9 15Z"/>',
  letter:'<rect x="2.5" y="5.5" width="19" height="13.5" rx="2" fill="#fff3e6" stroke="#d98aa6"/><path stroke="#d98aa6" d="m3 6.5 9 6.5 9-6.5"/><path fill="#ff8fab" stroke="none" d="M12 18s-2.6-1.5-2.6-3.1c0-1.5 1.8-1.9 2.6-.7.8-1.2 2.6-.8 2.6.7 0 1.6-2.6 3.1-2.6 3.1"/>',
  musicbox:'<path fill="#ffe9c9" stroke="#c98b5a" d="M3 11 6 7h12l3 4"/><rect x="3" y="11" width="18" height="9.5" rx="2" fill="#ffd9a8" stroke="#c98b5a"/><path stroke="#c98b5a" d="M12 7V3.2l3 1.3"/><circle cx="12" cy="15.7" r="2" fill="#ff8fab" stroke="none"/>'
};
const svg=k=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[k]+'</svg>';
all('[data-i]').forEach(i=>i.innerHTML=svg(i.dataset.i));
const human=character(),home=$('#home'),details=$('#details'),veil=$('.veil'),touch=$('#touch'),field=$('#message');
const data={full:true,cat:true,points:36,history:[],since:Date.now(),sound:true,read:false,dust:true,night:false,gifts:[0,0,0,0,0],nickname:'',favorite:'',notes:[],lastSeen:0,day:'',earned:0,giftDay:{},capped:'',track:0};
try{Object.assign(data,JSON.parse(localStorage.getItem('mian.v1')))}catch{}
while(data.gifts.length<5)data.gifts.push(0);
const kitten=kittenRig();
let rig=data.cat?kitten:human;

// Greet by the time of day and by how long it has been since the last visit.
const today=()=>new Date().toLocaleDateString('sv');
const pick=list=>list[Math.floor(Math.random()*list.length)];
function greeting(){
  const name=data.nickname,away=data.lastSeen?(Date.now()-data.lastSeen)/864e5:0,h=new Date().getHours();
  // Saves from before lastSeen existed still have history, so only a truly empty save is a first meeting.
  if(!data.lastSeen&&!data.history.length)return data.cat?'喵～ 你好呀，我是绵绵。摸摸我的耳朵试试？':'你来啦～ 我是绵绵，以后这间小屋就是我们俩的啦。';
  if(away>=3)return data.cat?'喵呜！'+(name||'你')+'终于回来了，我在门口蹲了好几天。':'好久不见……'+(name?name+'，':'')+'我每天都在窗边等你。';
  const slot=h<5||h>=23?'late':h<10?'morning':h<14?'noon':h<18?'afternoon':'evening';
  return pick({
    human:{
      morning:['早安～ 今天第一眼看见的是你，真好。','早呀！昨晚有没有梦到我？','早上好～ 记得吃早饭，不许空着肚子出门。'],
      noon:['午饭吃了吗？不许随便对付一口喔。','中午好～ 偷偷休息一会儿吧，我帮你看着时间。'],
      afternoon:['你回来啦～ 我刚刚还在想你呢 ♡','下午容易犯困呢，要不要靠着我眯一下？'],
      evening:['晚上好～ 今天辛苦啦，来，坐我旁边。','你回来啦，今晚的月亮也在等你。'+(name?'对吧，'+name+'？':'')],
      late:['这么晚还没睡？那我陪你一会儿，就一会儿喔。','夜深啦……悄悄说，我也睡不着。']
    },
    cat:{
      morning:['喵～ 早上好，我的小鱼饼呢？','喵！太阳晒到尾巴啦，你也起床了吗？'],
      noon:['喵呜，午饭时间到！分我一口好不好？','喵～ 中午的被子晒得暖暖的。'],
      afternoon:['喵～ 今天想做你怀里的小猫。','呼噜……刚睡醒，你就来啦。'],
      evening:['喵～ 晚上好，陪我玩一会儿毛线球嘛。','喵！门一响我就知道是你。'],
      late:['喵……这么晚了，要不要一起蜷在被窝里？','呼噜，夜猫子和夜猫子，刚好凑一对。']
    }
  }[data.cat?'cat':'human'][slot]);
}
const intro=greeting();
$('#words').textContent=intro;
const firstToday=data.day!==today()&&!!(data.lastSeen||data.history.length);
function syncForm(){
  rig=data.cat?kitten:human;
  home.classList.toggle('cat',data.cat);
  $('#formLabel').textContent=data.cat?'变人形':'变猫咪';
  touch.setAttribute('aria-label',data.cat?'摸摸小猫绵绵':'摸摸绵绵');
  rig.load();
}
syncForm();
// Fetch the other form after the first one settles, so switching is instant.
setTimeout(()=>(data.cat?human:kitten).load(),4000);
function save(){data.lastSeen=Date.now();try{localStorage.setItem('mian.v1',JSON.stringify(data))}catch{}}
function level(){return 1+Math.floor(data.points/100)}

// Affection: touches and chat earn up to DAILY points a day. Each gift adds 8 once a day.
const DAILY=60;
function rollDay(){if(data.day!==today()){data.day=today();data.earned=0}}
function gain(n){
  rollDay();
  const got=Math.max(0,Math.min(n,DAILY-data.earned));
  data.earned+=got;data.points+=got;
  return got;
}
const unlocks=[
  [2,'lines','更多撒娇台词'],
  [3,'gift','新礼物「手写信」'],
  [4,'music','第二首曲子「雨天的被窝」'],
  [5,'gift','新礼物「音乐盒」'],
  [6,'secret','绵绵的小秘密'],
];
const unlocked=kind=>unlocks.some(([lv,k])=>k===kind&&level()>=lv);
function nextUnlock(){return unlocks.find(([lv])=>lv>level())}
function levelToast(){
  const u=unlocks.find(([lv])=>lv===level());
  toast('亲密度升级啦！ Lv.'+level()+(u?' · 解锁'+u[2]:''),3200);
}
function render(){
  $('#level').textContent=level();
  $('.meter span').style.width=data.points%100+'%';
  $('#dust').hidden=!data.dust;
  document.body.classList.toggle('night',!!data.night);
  save();
}
render();
// First visit of the day: a small welcome bonus that counts toward the daily cap.
if(firstToday)setTimeout(()=>{const got=gain(10);render();if(got)toast('今天第一次见面 · 亲密度 +'+got,2000)},1600);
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
let ctx,musicTimer,beat=0,nextBeat=0,music=false;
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
const tracks=[
  {name:'星星慢慢睡',step:.465,chords:[[48,55,64,71],[43,50,59,62],[45,52,60,67],[41,48,57,64]],
   tune:[76,0,79,83,0,81,79,0,74,0,71,74,79,0,0,0,72,76,0,79,83,0,81,76,77,0,76,72,0,0,74,0]},
  {name:'雨天的被窝',step:.52,chords:[[45,52,60,64],[41,48,57,60],[48,55,64,67],[43,50,59,62]],
   tune:[72,0,76,0,74,72,69,0,71,0,72,74,76,0,0,0,77,0,76,74,72,0,74,0,71,69,0,67,69,0,0,0]}
];
function play(delay){
  const {chords,tune}=tracks[data.track]||tracks[0];
  const c=chords[Math.floor(beat/8)%4],n=tune[beat%32];
  if(beat%2===0)note(c[(beat%8)/2],delay,3.6,.048);
  if(n){note(n,delay,2.4,.027);note(n,delay+.35,2.7,.008)}
  beat++;
}
// Look-ahead scheduling on the audio clock keeps the beat steady when timers jitter.
function schedule(){
  if(document.hidden){nextBeat=0;return}
  const now=ctx.currentTime,step=(tracks[data.track]||tracks[0]).step;
  if(nextBeat<now)nextBeat=now+.05;
  while(nextBeat<now+.3){play(nextBeat-now);nextBeat+=step}
}
$('#music').onclick=()=>{
  audio();if(!ctx)return toast('当前浏览器无法播放音乐');
  // With the second song unlocked the button cycles: song 1, song 2, off.
  if(music&&unlocked('music')&&data.track===0){data.track=1;beat=0;nextBeat=0;save()}
  else if(music){music=false}
  else{music=true;data.track=0;beat=0;nextBeat=0}
  $('#music').setAttribute('aria-pressed',music);
  clearInterval(musicTimer);
  if(music){schedule();musicTimer=setInterval(schedule,100)}
  toast(music?'正在播放 · '+tracks[data.track].name:'音乐已关闭');
};
let utter,reading=0;
function quiet(){
  reading++;
  if(utter){utter.onend=utter.onerror=null;speechSynthesis.cancel();utter=null}
  if(typeof stopVoice==='function')stopVoice();
  $('#speak').classList.remove('active');rig.speak(0);
}
// Voice the line in the bubble (voice.js). The cat meows; the human plays a recorded clip,
// a live TTS clip from the server, or falls back to the browser's speech synthesis.
async function read(act='talk'){
  if($('#speak').classList.contains('active'))return quiet();
  const text=$('#words').textContent,id=++reading;
  const done=()=>{if(id===reading)quiet()};
  $('#speak').classList.add('active');
  if(data.cat){
    const d=catVoice(text,act);
    if(!d)return done();
    rig.speak(d,mouthLevel);setTimeout(done,d*1000+150);
    return;
  }
  try{
    const d=await humanVoice(text);
    if(id!==reading){stopVoice();return}
    if(d){rig.speak(d+.3,mouthLevel);player.onended=done;return}
  }catch{if(id!==reading)return}
  browserVoice(text,id);
}
function browserVoice(text,id){
  if(!window.speechSynthesis){quiet();return toast('浏览器暂不支持朗读')}
  const u=utter=new SpeechSynthesisUtterance(text.replace(/[♡～]/g,' '));
  u.lang='zh-CN';u.rate=1.04;u.pitch=1.16;
  const voices=speechSynthesis.getVoices().filter(v=>/^zh[-_]CN/i.test(v.lang));
  u.voice=voices.find(v=>/Xiaoxiao|Xiaoyi|Huihui|Tingting|女/i.test(v.name))||voices[0]||null;
  u.onstart=()=>{if(id===reading)rig.speak(50)};
  u.onend=()=>{if(id===reading)quiet()};u.onerror=()=>{if(id===reading){quiet();toast('没有可用的中文语音')}};
  speechSynthesis.speak(u);
}
$('#speak').onclick=()=>read();
function addLog(role,text){data.history.push({role,text});data.history=data.history.slice(-100);save()}
function say(text,act='talk',points=1,x,y){
  quiet();
  $('#words').textContent=text;$('#words').scrollTop=0;
  $('.bubble').animate([{transform:'translateY(5px) scale(.97)'},{transform:'none'}],{duration:280});
  rig.react(act,act==='hug'?3:act==='talk'?1:2.2,x);
  rig.speak(Math.min(3.4,text.length*.115));
  // The cat answers every line with a meow (unless she is already purring); the human speaks when auto-read is on.
  if(data.cat?(data.sound||data.read)&&performance.now()>purrUntil:data.read)read(act);
  if(points){
    const before=level();
    const got=gain(points);
    render();
    if(points>1)hearts(x,y);
    if(before<level())levelToast();
    else if(got>1)toast('♡  亲密度 +'+got,1050);
    else if(!got&&data.capped!==data.day){data.capped=data.day;save();toast('今天的亲密度满啦，明天再来找我吧 ♡',2600)}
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
// Unlocked at Lv.2.
const linesPlus={
  bell:['再摇一下，铃铛说它还没说完。'],
  pet:['被你摸着的时候，连时间都变慢了。','手不许停喔，这是今天的特别服务。'],
  ear:['耳朵是只给你碰的，别人可不行。'],
  cheek:['你再戳，我就要亲回去了喔。'],
  feed:['你喂的东西，好像都会更甜一点。'],
  hug:['其实刚才我一直在等你抱我。','就这样别动，我在记住你的温度。']
};
const counts={};
function next(k,list){let n=counts[k]||0;counts[k]=n+1;return list[n%list.length]}
function pool(base,plus,k){return unlocked('lines')&&plus[k]?[...base[k],...plus[k]]:base[k]}
function act(k,x=81,y=36){
  if(data.cat)return catAct(k,x,y);
  chime(k==='bell'?[88,95,100,95]:k==='hug'?[64,71,76]:k==='ear'?[86,88]:[76,81]);
  say(next(k,pool(lines,linesPlus,k)),k,k==='hug'?5:3,x,y);
  if(k==='feed'){
    let cake=document.createElement('div');cake.className='item cake';cake.style.cssText='position:absolute;left:32%;top:79%';
    $('#effects').append(cake);
    cake.animate([{transform:'scale(1.4)'},{transform:'translate(9cqw,-32cqh) scale(.85)',offset:.65},{transform:'translate(10cqw,-33cqh) scale(.08)',opacity:0}],{duration:900,easing:'ease-in-out'}).onfinish=()=>cake.remove();
  }
}
all('[data-act]').forEach(b=>b.onclick=()=>act(b.dataset.act));
// Touch zones for the bell follow the art anchors in art.js.
const humanBell=humanSpot(ART.human.bell),catBell=catSpot(ART.cat.bell);
let drag=null;
touch.onpointerdown=e=>{
  if(drag)return;
  if(data.cat&&!kitten.playing){
    const m=$('#kitten').getBoundingClientRect();
    const u=(e.clientX-m.left)/m.width,v=(e.clientY-m.top)/m.height;
    if(u<0||u>1||v<0||v>1||(v<.32&&u<.2))return;
  }
  touch.setPointerCapture(e.pointerId);
  if(data.cat&&kitten.playing)kitten.moveBall(e,true);
  drag={x:e.clientX,y:e.clientY,id:e.pointerId,rub:false,ball:data.cat&&kitten.playing};
};
touch.onpointermove=e=>{
  if(!drag||drag.id!==e.pointerId)return;
  if(drag.ball){kitten.moveBall(e);return}
  if(kitten.resting)return;
  if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<16)return;
  if(!drag.rub){if(data.cat){kitten.stroke();purr()}else human.react('pet',Infinity);drag.rub=true}
};
touch.onpointercancel=()=>{kitten.release();human.release();drag=null};
touch.onpointerup=e=>{
  if(!drag||drag.id!==e.pointerId)return;
  if(drag.ball){kitten.throwBall();drag=null;return}
  if(data.cat){
    const b=home.getBoundingClientRect(),m=$('#kitten').getBoundingClientRect();
    const u=(e.clientX-m.left)/m.width,v=(e.clientY-m.top)/m.height;
    const k=drag.rub?'pet':u<.25&&v>.32?'tail':v<.23&&Math.abs(u-.56)>.15?'ear':
      v<.29?'pet':v<.55?'cheek':Math.hypot(u-catBell[0],v-catBell[1])<.105?'bell':v>.8?'paw':'hug';
    kitten.release();drag=null;
    catAct(k,(e.clientX-b.left)/b.width*100,(e.clientY-b.top)/b.height*100);
    return;
  }
  const b=home.getBoundingClientRect(),m=$('#model').getBoundingClientRect();
  const px=(e.clientX-m.left)/m.width,py=(e.clientY-m.top)/m.height;
  act(drag.rub?'pet':py<.165&&Math.abs(px-.5)>.15?'ear':py<.265?'pet':py<.43?'cheek':Math.abs(px-humanBell[0])<.092&&Math.abs(py-humanBell[1])<.06?'bell':'hug',(e.clientX-b.left)/b.width*100,(e.clientY-b.top)/b.height*100);
  drag=null;
};
touch.onclick=e=>{if(e.detail===0)act('pet')};
function pure(on){
  home.classList.toggle('pure',on);$('#back').hidden=!on;
  $('header').inert=$('#dock').inert=on;
  (on?$('#back'):$('#clean')).focus({preventScroll:true});
}
$('#clean').onclick=()=>pure(true);$('#back').onclick=()=>pure(false);
const gifts=[
  ['flower','樱花','你送的花，我想夹进最喜欢的书里。',1],
  ['star','星星','收到一颗星星！那我许愿，明天也能见到你。',1],
  ['moon','月亮','今晚的月亮归我，我的晚安归你 ♡',1],
  ['letter','手写信','……我会一个字一个字读完，然后藏在枕头底下。',3],
  ['musicbox','音乐盒','拧一圈发条，就是我们俩的曲子了 ♡',5]
];
const settings={sound:'互动音效',read:'自动朗读',dust:'星光粒子',night:'月光模式'};
if(typeof screenFit==='object'&&screenFit.phone&&screenFit.canFull&&!screenFit.standalone)settings.full='点一下就全屏';
let returnFocus,remote=false,remoteModel='';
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
    details.insertAdjacentHTML('beforeend','<p class="note">'+(data.cat?'摸摸耳朵、尾巴或爪子。点「玩耍」后，在床铺上拖动或抛出毛线球。':'轻点耳朵、脸颊和铃铛，或滑动摸摸头。')+'<br>对话 · '+(remote?'在线模型 '+remoteModel:'本地预设')+'<br>语音 · '+(data.cat?'合成猫叫':ttsOnline?'预录台词 + 在线合成':voiceIndex?'预录台词 + 浏览器朗读':'浏览器朗读')+'<br>记录保存在本机</p>');
  }
  if(page==='history'){
    for(const msg of data.history.length?data.history:[{text:intro}]){
      const el=document.createElement('div');el.className='log'+(msg.role==='user'?' you':'');el.textContent=msg.text;details.append(el);
    }
  }
  if(page==='gifts'){
    rollDay();
    details.innerHTML='<div class="choices">'+gifts.map(([icon,name,,lv],i)=>level()<lv
      ?'<button disabled aria-label="'+name+'，Lv.'+lv+' 解锁">'+svg('heart')+'？？？<small>Lv.'+lv+' 解锁</small></button>'
      :'<button>'+svg(icon)+name+'<small>'+(data.giftDay[i]===data.day?'今天已送':'已送 '+data.gifts[i]+' 次')+'</small></button>').join('')+'</div><p class="note">每份礼物每天第一次送出时增加 8 点亲密度 ♡</p>';
    all('.choices button').forEach((b,i)=>b.onclick=()=>{
      if(b.disabled)return;
      const fresh=data.giftDay[i]!==data.day;
      data.gifts[i]++;data.giftDay[i]=data.day;closeSheet();chime([72,76,79,84]);
      if(!fresh){say('今天已经收到过啦～ 不过你记得送我，我就很开心。','gift',0);return}
      // Gifts sit outside the daily cap.
      const before=level();data.points+=8;
      say(gifts[i][2],'gift',0);render();hearts();
      if(before<level())levelToast();else toast('♡  亲密度 +8',1400);
    });
  }
  if(page==='profile'){
    const days=Math.max(1,Math.floor((Date.now()-data.since)/86400000)+1);
    rollDay();
    const up=nextUnlock(),memo=[data.nickname&&'叫你「'+data.nickname+'」',data.favorite&&'你喜欢'+data.favorite,...data.notes.slice(-6).map(n=>n.replace(/^TA/,'你'))].filter(Boolean).join('；');
    details.innerHTML='<div class="bio"><div class="avatar"></div><div>绵绵　♡ Lv.'+level()+'<br>我们相遇的第 '+days+' 天</div></div><p>亲密度　'+data.points%100+' / 100</p><div class="meter"><span style="width:'+data.points%100+'%"></span></div>'
      +'<p class="note">今天已获得 '+data.earned+' / '+DAILY+' 点'+(up?'<br>Lv.'+up[0]+' 解锁：'+up[2]:'')+'</p>'
      +'<p class="note">喜欢草莓蛋糕、雨天的被窝，还有你摸我耳朵时，故意放轻的手。<br>收到的礼物　'+data.gifts.reduce((a,b)=>a+b,0)+' 份'+(memo?'<br>我记得：'+memo:'')+'</p>'
      +(unlocked('secret')?'<p class="note secret">♡ 小秘密：第一次见面那天，我其实紧张得把尾巴藏在身后。后来每次你来，我都会先偷偷理一下耳朵上的毛。</p>':'');
  }
  $('#close').focus({preventScroll:true});details.scrollTop=page==='history'?details.scrollHeight:0;
}
all('[data-page]').forEach(b=>b.onclick=()=>sheet(b.dataset.page));
$('#close').onclick=closeSheet;veil.onclick=e=>{if(e.target===veil)closeSheet()};
document.onkeydown=e=>{
  if(e.key==='Escape'){if(!veil.hidden)closeSheet();else if(home.classList.contains('pure'))pure(false);else if(kitten.playing)catAct('play')}
  if(e.key==='Tab'&&!veil.hidden){
    const list=all('#sheet button'),first=list[0],last=list[list.length-1];
    if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}
    else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}
  }
};

// The two forms share the same history, preferences and bond.
const catLines={
  ear:['喵？刚刚是哪只耳朵在动呀？','听见你啦，耳朵自己就竖起来了。'],
  cheek:['蹭一下，把我的味道留在你手上～','喵呜，我的胡须要被你碰歪啦。'],
  tail:['哎呀，尾巴把我的好心情暴露了！','看，尾巴尖尖也会跟你打招呼。'],
  pet:['呼噜呼噜……好舒服呀。','再往耳朵后面一点点，嗯～','你的手心是我最喜欢的小枕头。'],
  hug:['借我一小块地方，窝在你怀里。','抱住啦，今天也给你暖暖手。'],
  paw:['击掌！小肉垫和你拉个钩。','这是今天份的猫爪印，收好喔。'],
  bell:['叮～ 小猫绵绵来报到。','嘘，铃铛在替我说喜欢你。'],
  fish:['啊呜！小鱼饼的尾巴最脆啦。','吃饱啦，要摸摸我的小肚子吗？']
};
// Unlocked at Lv.2.
const catLinesPlus={
  pet:['呼噜声开到最大档啦，听见了吗？'],
  hug:['喵，这个怀抱已经被我预订了。'],
  paw:['肉垫印章盖好了，以后你就是我的人啦。'],
  fish:['你投喂的小鱼饼，是全世界最好吃的。'],
  tail:['尾巴缠住你的手指了，不许跑。']
};
let purrUntil=0,purrBuffer=null;
function purr(){
  if(!data.sound||performance.now()<purrUntil)return;
  audio();if(!ctx)return;
  purrUntil=performance.now()+1400;
  // Synthesize the purr once and reuse the buffer.
  if(!purrBuffer){
  const len=2.1,rate=ctx.sampleRate,buf=purrBuffer=ctx.createBuffer(1,Math.ceil(len*rate),rate),samples=buf.getChannelData(0);
  let phase=0,noise=0;
  for(let i=0;i<samples.length;i++){
    const t=i/rate;
    phase+=Math.PI*2*(26+1.5*Math.sin(t*5.2))/rate;
    noise=.92*noise+.08*(Math.random()*2-1);
    const breath=.65+.35*Math.sin(5*t);
    const pulse=(.6+.4*Math.sin(phase))**3;
    samples[i]=Math.min(1,t*9,(len-t)*3)*breath*pulse*(noise*.29+.076*Math.sin(phase*5)+.036*Math.sin(phase*8));
  }
  }
  const source=ctx.createBufferSource();source.buffer=purrBuffer;source.connect(ctx.destination);source.start();
}
function sleepCat(on){
  kitten.play(false);kitten.setRest(on);chime(on?[76,72,67]:[72,76,83]);
  say(on?'呼……我眯一会儿，醒来再陪你。':'唔，睡醒啦……第一眼就看见你。',on?'sleep':'paw',0);
  if(on)purr();
}
$('#rest').onclick=()=>sleepCat(!kitten.resting);
function catAct(k,x=82,y=45){
  if(k==='play'){
    const on=!kitten.playing;
    kitten.play(on);
    say(on?'拖动毛线球试试，看我能不能抓到！':'好啦，毛线球留到下次再玩。',on?'play':'talk',0);
    return;
  }
  if(kitten.resting){
    if(k!=='fish'){sleepCat(false);return}
    kitten.setRest(false);
  }
  kitten.play(false);
  if(k==='pet'||k==='hug')purr();
  else if(k==='bell')chime([88,95,100,95]);  // the other touches get a meow from say()
  say(next('cat-'+k,pool(catLines,catLinesPlus,k)),k,3,x,y);
  if(k==='fish'){
    const bowl=document.createElement('div');
    bowl.className='item fish';
    bowl.style.cssText='position:absolute;left:48%;top:59%;width:21cqw';
    $('#effects').append(bowl);
    bowl.animate([{transform:'translate(-50%,15cqh) scale(.4)',opacity:0},{transform:'translate(-50%,-40%) scale(1.1)',offset:.27,opacity:1},{transform:'translate(-50%,-50%)',offset:.68,opacity:1},{transform:'translate(-50%,-9cqh) scale(.1)',opacity:0}],{duration:1650,fill:'both'}).onfinish=()=>bowl.remove();
  }
}
$('#transform').onclick=async()=>{
  if(home.classList.contains('changing'))return;
  if(waiting)return toast('等绵绵说完这句就变身～');
  quiet();kitten.play(false);kitten.setRest(false);kitten.release();human.release();drag=null;
  (data.cat?human:kitten).load();
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const delay=ms=>new Promise(resolve=>setTimeout(resolve,reduce?0:ms));
  const out=data.cat?$('#kitten'):$('#model'),into=data.cat?$('#model'):$('#kitten');
  const magic=$('.magic');
  home.classList.add('changing');
  $('#dock').inert=true;
  chime(data.cat?[84,88,91,96]:[96,91,88,84]);
  $('#effects').replaceChildren();
  if(!reduce){
    for(let i=0;i<36;i++){
      const star=document.createElement('span');
      star.textContent=i%3?'✦':'✧';
      const a=i*2.4,dx=Math.cos(a)*44,dy=Math.sin(a)*30;
      star.style.cssText='left:50%;top:42%;font-size:'+(2+Math.random()*5)+'cqw';
      magic.append(star);
      star.animate([{transform:'scale(.1)'},{transform:'translate('+dx*.6+'cqw,'+dy*.45+'cqh) rotate(100deg)',opacity:1,offset:.5},{transform:'translate('+dx+'cqw,'+dy+'cqh) scale(.35) rotate(180deg)',opacity:0}],{delay:i*8,duration:1030,fill:'both'});
    }
    out.animate([{scale:1},{scale:.89,opacity:0,filter:'brightness(2.6) blur(6px)'}],{duration:570,fill:'forwards',easing:'ease-in'});
  }
  await delay(560);
  data.cat=!data.cat;syncForm();save();
  out.getAnimations().forEach(a=>a.cancel());
  $('#words').textContent=data.cat?'喵～ 认出我了吗？':'变回来啦，手心还暖着呢。';
  if(!reduce)into.animate([{scale:.84,opacity:.15,filter:'brightness(2)'},{scale:1.045,opacity:1,offset:.67},{scale:1}],{duration:780,easing:'ease-out'});
  rig.react(data.cat?'paw':'cheek',1.65);
  rig.speak(1.75);
  await delay(780);
  magic.replaceChildren();home.classList.remove('changing');$('#dock').inert=false;
};

// Installable and offline when served over HTTP(S). The portable single file skips this.
if(!window.PORTABLE&&'serviceWorker' in navigator&&location.protocol.startsWith('http'))
  addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));

'use strict';
// The portable single file has no server behind it, even when it is hosted somewhere.
if(!window.PORTABLE&&location.protocol.startsWith('http')){
  fetch('/api/status').then(r=>r.json()).then(r=>{remote=!!r.online;remoteModel=r.model||'';ttsOnline=!!r.tts}).catch(()=>{});
}
const LOVE=/想你|爱你|喜欢你|想绵绵|我爱绵绵/,LOW=/不开心|不高兴|难过|伤心|哭|委屈|孤独|寂寞|焦虑|好烦|生气|压力|失落|糟糕|崩溃|想放弃/;
// Pick up a nickname or a favourite thing. Runs in both local and online modes, so memory works either way.
function learn(s){
  const nick=s.match(/^(?:我叫|叫我|我的名字是)([^，。！!？?～ ]{1,10})/);
  if(nick&&!/什么|谁/.test(s)){data.nickname=nick[1].replace(/[吧呀啦嘛]$/,'');save();return 'nick'}
  if(LOVE.test(s)||LOW.test(s)||/我喜欢什|记得我喜欢/.test(s))return '';
  const favorite=s.match(/我(?:最)?喜欢(?!的|你|什|吗)([^，。！？!?,、 ]{1,12})/);
  if(favorite){data.favorite=favorite[1].replace(/[了啊呀吧啦]$/,'');save();return 'favorite'}
  return '';
}
function respond(s,prev='',learned=''){
  const name=data.nickname||'你',h=new Date().getHours();
  if(data.cat){
    if(/什么形态|你是谁|变成猫|小猫咪|是猫吗/.test(s))return '喵～ 我是绵绵呀，认得我的小铃铛吗？';
    if(/喵|呼噜/.test(s))return next('cat-meow',['喵呜～ 这句翻译过来就是「想你了」。','喵喵！（意思是：再说一句嘛）','呼噜呼噜……猫语十级的你，真厉害。']);
    if(/摸摸|摸头|撸猫/.test(s))return '呜噜……再顺着耳朵摸一下嘛。';
    if(/毛线球|玩具|玩/.test(s))return '点一下「玩耍」，把毛线球抛给我呀！';
    if(/饿|投喂|吃什么|小鱼/.test(s))return '想吃碗里的小鱼饼，喵～';
    if(/睡|困/.test(s))return '喵……那我们一起蜷成一团吧，点「睡觉」我就先躺好。';
  }
  if(learned==='nick')return '记住啦，'+data.nickname+'。让我再叫一次，好不好？';
  if(/我叫什|我的名字|还记得我吗/.test(s))return data.nickname?'当然记得，'+name+'呀 ♡':'还没告诉我呢。说「叫我…」，我就记住啦。';
  if(/我喜欢什|记得我喜欢/.test(s))return data.favorite?'你说过喜欢'+data.favorite+'，我记着呢。':'我还不知道呢，你最喜欢什么？';
  if(LOW.test(s))
    return next('low',['来，靠我这边坐。想跟我说说发生了什么吗？','嗯，我在听。最让你委屈的是哪件事？','要是暂时不想说，就让我安静地抱着你。','不管发生了什么，今晚我都在这里。']);
  if(LOVE.test(s))return next('love',['我也想你，连尾巴都藏不住了。','再说一遍嘛，刚才我的心跳声太大了。','那就再靠近一点，让我蹭蹭你 ♡','……这种话，要看着我的眼睛说。']);
  if(learned==='favorite')return next('fav',['原来你喜欢'+data.favorite+'呀。是从什么时候开始的？','记下来啦：'+name+'喜欢'+data.favorite+'。下次我们一起？']);
  const late=h<5||h>=23;
  const rules=[
    [/晚安|睡觉|困了/,late||h>=21?'晚安～ 被角给你掖好，梦里见。':'现在就困啦？那先眯一会儿，我守着你。'],
    [/失眠|睡不着/,'那我陪你看一会儿星星。今天有什么事还挂在心上吗？'],
    [/早安|早上好/,h<11?'早呀！今天第一份抱抱，给你留好啦。':'都这个点啦，小懒虫～ 不过还是早安。'],
    [/午饭|午餐|晚饭|晚餐|吃饭了/,'今天吃了什么？不许只吃零食糊弄喔。'],
    [/累|辛苦|下班|加班|忙完/,()=>next('tired',['辛苦了。今天最费力的那件事，终于结束了吗？','先把包放下，喝口水。剩下的事明天再说。','你已经很努力啦，现在是被我照顾的时间。'])],
    [/考试|面试|比赛|答辩/,'别紧张，你准备得比自己以为的多。结束了第一个告诉我喔。'],
    [/下雨|雨天|打雷/,'下雨天最适合窝着了，我把毯子分你一半。'],
    [/冷|降温|下雪/,'快把手给我，我帮你捂一捂。'],
    [/好热|好晒|夏天/,'那我们躲在窗帘后面吃冰吧，草莓味的给你。'],
    [/抱|贴贴|亲亲/,'来，给你一个长长的抱抱。'],
    [/开心|好消息|成功|太棒|升职|涨工资/,'看你这么开心，我的耳朵也竖起来了！快讲给我听～'],
    [/做什么|干嘛|在干吗|干什么/,()=>next('doing',['刚才在数窗外亮起来的灯，数到第七盏，你就来啦。','在练习怎么不把尾巴露出来……好像失败了。','在想你今天会不会来。答案是会，太好了。'])],
    [/几岁|多大|你是谁|叫什么/,'我是绵绵，24 岁。喜欢甜食，耳朵特别怕痒。'],
    [/喜欢吃|爱吃|甜食/,'草莓蛋糕！还有你分给我的那一口，总是特别甜。'],
    [/吃|饿|草莓|蛋糕/,'要不要和我分一块草莓蛋糕？大的那半归你。'],
    [/音乐|唱歌|听歌/,'点一下右上角的小音符，陪我听首曲子吧。'],
    [/星星|月亮|天空|夜空/,'今天的月亮像个小勾子，刚好能挂住一颗心。'],
    [/电影|看剧|追剧|动画/,'下次我们一起看吧，我负责在恐怖的地方捂住你的眼睛。'],
    [/游戏/,'赢了要告诉我，输了也要告诉我，我帮你骂对面。'],
    [/你好|嗨|哈喽|在吗|回来|^hello\b|^hi\b/i,name==='你'?'在呀～ 今天过得怎么样？':name+'，你来啦！今天过得怎么样？'],
    [/谢谢/,'嗯～ 能陪到你，我也很开心。'],
    [/对不起|抱歉/,'傻瓜，不用跟我道歉。你来了就好。'],
    [/再见|拜拜|我走了|先走/,'嗯，路上小心。我会在这里等你回来。'],
    [/不想|不要|算了/,'好，那我就陪你坐一会儿。'],
    [/嗯|好呀|好啊|可以|^好$/,/结束/.test(prev)?'终于可以喘口气啦，要不要听一会儿音乐？':'那就说定啦。把今天的小确幸也分我一点吧。']
  ];
  for(const [pat,line] of rules)if(pat.test(s))return typeof line==='function'?line():line;
  const listen=['我在听呀，后来呢？','说到这件事，你现在是什么心情？','嗯，我想多听一点。你最在意的是哪部分？','想听听我的小秘密吗？我最高兴的事就是你来找我。','原来是这样……那你当时是怎么想的？'];
  if(data.favorite)listen.push('对了，你说过喜欢'+data.favorite+'，最近有什么新发现吗？');
  return next('listen',listen);
}
// What the online model should know about this user. The server turns it into the system prompt.
function memory(){
  const days=Math.max(1,Math.floor((Date.now()-data.since)/864e5)+1);
  return {nickname:data.nickname,favorite:data.favorite,notes:data.notes,level:level(),days,hour:new Date().getHours()};
}
// Keep up to 12 facts the online model picked up, newest last, without near-duplicates.
function remember(note){
  note=String(note||'').replace(/^(用户|你)/,'TA').trim();
  if(note.length<3||data.notes.some(n=>n===note||n.includes(note)||note.includes(n)))return;
  data.notes=[...data.notes,note].slice(-12);save();
}
let waiting=false;
$('#form').onsubmit=async e=>{
  e.preventDefault();
  const s=field.value.trim();
  if(!s){field.focus();return}
  if(waiting){toast('绵绵正在想怎么回你…');return}
  if(home.classList.contains('changing'))return;
  if(data.cat){kitten.play(false);kitten.setRest(false)}
  const prev=$('#words').textContent;
  field.value='';field.blur();quiet();chime([76]);
  addLog('user',s);waiting=true;
  const learned=learn(s);
  $('#words').textContent='让我想想…';
  let reply,act;
  if(remote){
    try{
      const r=await fetch('/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({cat:data.cat,log:data.history.slice(-16),memory:memory()}),signal:AbortSignal.timeout(18000)});
      if(!r.ok)throw Error();
      const out=await r.json();
      reply=out.reply;act=out.act;remember(out.note);if(out.model)remoteModel=out.model;
    }catch{toast('连接失败，本次使用本地回应',2600)}
  }else await new Promise(done=>setTimeout(done,420));
  waiting=false;
  if(data.cat){kitten.play(false);kitten.setRest(false)}
  if(!reply)act=null;
  say(reply||respond(s,prev,learned),act||(data.cat&&/摸摸|摸头|撸猫/.test(s)?'pet':/抱|爱你|喜欢你|想你|晚安/.test(s)?'hug':/开心|棒|你好|喜欢/.test(s)?'cheek':'talk'),2,80,46);
};

'use strict';
if(location.protocol.startsWith('http')){
  fetch('/api/status').then(r=>r.json()).then(r=>remote=!!r.online).catch(()=>{});
}
function respond(s,prev=''){
  const name=data.nickname||'你';
  if(data.cat){
    if(/什么形态|你是谁|变成猫|小猫咪|是猫吗/.test(s))return '喵～ 我是绵绵呀，认得我的小铃铛吗？';
    if(/喵|呼噜/.test(s))return '喵呜～ 这句翻译过来就是「想你了」。';
    if(/摸摸|摸头|撸猫/.test(s))return '呜噜……再顺着耳朵摸一下嘛。';
    if(/毛线球|玩具/.test(s))return '点一下「玩耍」，把毛线球抛给我呀！';
    if(/饿|投喂|吃什么/.test(s))return '想吃碗里的小鱼饼，喵～';
  }
  const nick=s.match(/^(?:我叫|叫我|我的名字是)([^，。！!？?～ ]{1,10})/);
  if(nick&&!/[什么谁]/.test(s)){data.nickname=nick[1].replace(/[吧呀啦]$/,'');return '记住啦，'+data.nickname+'。让我再叫一次，好不好？'}
  if(/我叫什|我的名字|还记得我吗/.test(s))return data.nickname?'当然记得，'+name+'呀 ♡':'还没告诉我呢。说「叫我…」，我就记住啦。';
  if(/我喜欢什|记得我喜欢/.test(s))return data.favorite?'你说过喜欢'+data.favorite+'，我记着呢。':'我还不知道呢，你最喜欢什么？';
  if(/不开心|不高兴|难过|伤心|哭|委屈|孤独|寂寞|焦虑|好烦|生气|压力|失落|糟糕/.test(s))
    return next('low',['来，靠我这边坐。想跟我说说发生了什么吗？','嗯，我在听。最让你委屈的是哪件事？','要是暂时不想说，就让我安静地抱着你。']);
  if(/想你|爱你|喜欢你|想绵绵|我爱绵绵/.test(s))return next('love',['我也想你，连尾巴都藏不住了。','再说一遍嘛，刚才我的心跳声太大了。','那就再靠近一点，让我蹭蹭你 ♡']);
  const favorite=s.match(/我(?:最)?喜欢([^，。！？!?, ]{1,16})/);
  if(favorite){data.favorite=favorite[1];return '原来你喜欢'+data.favorite+'呀。是从什么时候开始的？'}
  const rules=[
    [/晚安|睡觉|困了/,'晚安～ 被角给你掖好，梦里见。'],
    [/失眠|睡不着/,'那我陪你看一会儿星星。今天有什么事还挂在心上吗？'],
    [/早安|早上好/,'早呀！今天第一份抱抱，给你留好啦。'],
    [/累|辛苦|下班|加班|忙完/,'辛苦了。今天最费力的那件事，终于结束了吗？'],
    [/抱|贴贴|亲亲/,'来，给你一个长长的抱抱。'],
    [/开心|好消息|成功|太棒/,'看你这么开心，我的耳朵也竖起来了！快讲给我听～'],
    [/做什么|干嘛|在干吗|干什么/,'刚才在数窗外亮起来的灯，数到第七盏，你就来啦。'],
    [/几岁|多大|你是谁|叫什么/,'我是绵绵，24 岁。喜欢甜食，耳朵特别怕痒。'],
    [/吃|饿|草莓|蛋糕/,'要不要和我分一块草莓蛋糕？大的那半归你。'],
    [/音乐|唱歌/,'点一下右上角的小音符，陪我听首曲子吧。'],
    [/星星|月亮|天空/,'今天的月亮像个小勾子，刚好能挂住一颗心。'],
    [/你好|嗨|哈喽|在吗|回来|hello|hi/i,name==='你'?'在呀～ 今天过得怎么样？':name+'，你来啦！今天过得怎么样？'],
    [/谢谢/,'嗯～ 能陪到你，我也很开心。'],
    [/不想|不要|算了/,'好，那我就陪你坐一会儿。'],
    [/嗯|好呀|好啊|可以|^好$/,/结束/.test(prev)?'终于可以喘口气啦，要不要听一会儿音乐？':'那就说定啦。把今天的小确幸也分我一点吧。']
  ];
  for(const [pat,line] of rules)if(pat.test(s))return line;
  return next('listen',['我在听呀，后来呢？','说到这件事，你现在是什么心情？','嗯，我想多听一点。你最在意的是哪部分？','想听听我的小秘密吗？我最高兴的事就是你来找我。']);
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
  $('#words').textContent='让我想想…';
  let reply;
  if(remote){
    try{
      const r=await fetch('/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({cat:data.cat,log:data.history.slice(-16)}),signal:AbortSignal.timeout(18000)});
      if(!r.ok)throw Error();
      reply=(await r.json()).reply;
    }catch{toast('连接失败，本次使用本地回应',2600)}
  }else await new Promise(done=>setTimeout(done,420));
  waiting=false;
  if(data.cat){kitten.play(false);kitten.setRest(false)}
  say(reply||respond(s,prev),data.cat&&/摸摸|摸头|撸猫/.test(s)?'pet':/抱|爱你|喜欢你|想你|晚安/.test(s)?'hug':/开心|棒|你好|喜欢/.test(s)?'cheek':'talk',2,80,46);
};

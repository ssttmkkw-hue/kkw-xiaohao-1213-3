'use strict';
// Texture coordinates in the 1254px sitting pose. Additional canvas margin for ears and jumps.
const CAT_ART=ART.cat;
const catVertex=`
precision highp float;
attribute vec2 pos;
varying vec2 uv;
uniform vec4 pose,hair,motion,mood;
uniform float time;
float weight(vec2 r){return exp(-dot(r,r));}
mat2 rotation(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
void main(){
  uv=pos;
  vec2 p=pos;
  float breath=motion.x;
  if(mood.w>.5){
    p.y=1254.-(1254.-p.y)*.667;
    float ribs=weight((p-${glslVec(CAT_ART.napBody)})/vec2(410.,348.));
    float tip=weight((p-${glslVec(CAT_ART.napTailTip)})/vec2(100.,152.));
    p.y-=10.*ribs*breath;
    p+=tip*vec2(-18.,12.)*hair.x;
    p.y-=3.*breath*weight((p-${glslVec(CAT_ART.napHead)})/vec2(369.,243.));
  }else{
    float side=sign(p.x-715.);
    float tail=(1.-smoothstep(220.,337.,p.x)) * smoothstep(330.,459.,p.y);
    float head=(1.-smoothstep(615.,892.,p.y))*(1.-tail);
    float ears=(1.-smoothstep(0.,292.,p.y))*smoothstep(150.,347.,abs(p.x-710.));
    float twitch=(side<0.?hair.x:hair.y)*ears;
    vec3 v=vec3(p-${glslVec(CAT_ART.neck)},0.);
    v.z=224.*weight((p-vec2(721.,411.))/vec2(395.,329.))+65.*weight((p-vec2(725.,526.))/vec2(85.,72.));
    float z0=v.z;
    v.xz=rotation(-pose.x*head)*v.xz;
    v.yz=rotation(-pose.y*head)*v.yz;
    v.xy=rotation(pose.z*head)*v.xy;
    p=${glslVec(CAT_ART.neck)}+v.xy*2600./(2600.-(v.z-z0));
    // Keep the paws planted. Carry the head and ruff together on each breath.
    p.y+=head*pose.w-4.8*breath*(1.-smoothstep(725.,1140.,pos.y))*(1.-tail);
    p+=vec2(side*66.,49.)*twitch;
    // Articulated plume. Each point follows the base with a delay proportional to arclength.
    float u=clamp((1190.-pos.y)/760.,0.,1.);
    float angle=(hair.z+.052*sin(time*2.4-u*2.))*tail*u;
    p=${glslVec(CAT_ART.tailBase)}+rotation(angle)*(p-${glslVec(CAT_ART.tailBase)});
    p.y+=tail*u*20.*hair.z;
    float bell=weight((pos-${glslVec(CAT_ART.bell)})/vec2(122.,111.));
    p+=vec2(hair.w,-.12*abs(hair.w))*bell;
    p.x+=hair.w*.53*weight((pos-${glslVec(CAT_ART.bow)})/vec2(54.,112.));
    p+=vec2(24.,-28.)*motion.z*weight((pos-${glslVec(CAT_ART.swatPaw)})/vec2(150.,170.));
    p.y-=20.*(max(0.,motion.w)*weight((pos-${glslVec(CAT_ART.pawR)})/vec2(72.,148.))
             +max(0.,-motion.w)*weight((pos-${glslVec(CAT_ART.pawL)})/vec2(72.,148.)));
  }
  gl_Position=vec4((p.x-627.)/777.48,(627.-p.y)/777.48,0.,1.);
}`;
const catFragment=`
precision highp float;
varying vec2 uv;
uniform sampler2D neutral,happy,reach,asleep;
uniform vec4 face,mood;
uniform float time;
const float size=1254.;
float region(vec2 d,vec2 radius){return 1.-smoothstep(.68,1.,length(d/radius));}
void main(){
  vec4 col;
  if(mood.w>.5){
    col=texture2D(asleep,uv/size);
  }else{
    bool left=uv.x<${CAT_ART.eyeSplit.toFixed(1)};
    vec2 d=uv-(left?${glslVec(CAT_ART.eyeL)}:${glslVec(CAT_ART.eyeR)});
    float blink=left?face.z:face.w;
    float lid=region(d,vec2(171.,135.));
    float gaze=region(d,vec2(78.,73.));
    vec2 p=uv-face.xy*gaze*(1.-blink);
    p.y+=lid*blink*(d.y*.72-10.);
    col=texture2D(neutral,p/size);
    if(mood.z>.001)col=mix(col,texture2D(reach,p/size),mood.z);
    if(lid>0.){
      vec4 shut=texture2D(happy,uv/size);
      col=mix(col,shut,lid*smoothstep(.24,.88,blink));
      float gleam=region(d-face.xy-vec2(15.,-32.),vec2(23.));
      col.rgb+=vec3(.13,.18,.22)*gleam*(1.-blink)*(.55+.45*sin(time*4.));
    }
    vec2 lips=uv-${glslVec(CAT_ART.mouth)};
    if(abs(lips.x)<84. && abs(lips.y)<87. && mood.x>.01 && mood.z<.05){
      vec2 q=uv;
      q.y+=max(-5.,lips.y)*min(2.,1./max(.05,mood.x)-1.);
      float open=region(q-${glslVec(CAT_ART.mouthOpen)},vec2(80.,71.))*smoothstep(.04,.25,mood.x);
      col=mix(col,texture2D(happy,q/size),open);
    }
    vec2 cheek=(d-vec2(left?-20.:20.,102.))/vec2(80.,37.);
    col.rgb=mix(col.rgb,vec3(1.,.39,.49),exp(-dot(cheek,cheek))*mood.y*.2);
  }
  gl_FragColor=vec4(col.rgb,smoothstep(.04,.948,col.a));
}`;

function kittenRig(){
  const el=$('#kitten'), canvas=$('#catCanvas'),still=$('.catStill'),shadow=$('.ground'),ball=$('#ball');
  const urls=['assets/kitty.webp','assets/purr.webp','assets/catch.webp','assets/nap.webp'];
  const images=urls.map(()=>new Image());
  const now=()=>performance.now()/1000,sin=Math.sin,clamp=(x,a=0,b=1)=>Math.max(a,Math.min(x,b));
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const states={};
  let dt=0,draw,prev=0,lookX=0,lookY=0,attention=0,action='',started=-5,until=-4,voice=0,voiceMeter=null;
  let blink=now()+2,ear=now()+2.8,side=1,touchSide=-1,resting=false,playing=false,holding=false,idle=now(),rub=false;
  let x=.22,y=.43,vx=0,vy=0,hit=-10,throws=0,lastMove=0,windup=0;
  let pawX=.3,pawY=.38;
  const config={images,vertex:catVertex,fragment:catFragment};
  still.src=urls[0];
  function init(){
    try{draw=makeRenderer(canvas,null,null,config)}catch(e){console.warn(e)}
    still.hidden=!!draw;canvas.hidden=!draw;
  }
  // Load the poses only when the cat form is first needed.
  let ready=null;
  function load(){
    if(!ready){
      images.forEach((img,i)=>img.src=urls[i]);
      ready=Promise.all(images.map(img=>img.decode())).then(()=>{init();requestAnimationFrame(frame)}).catch(()=>toast('猫咪素材加载失败，请刷新重试'));
    }
    return ready;
  }
  function size(){
    if(!el.offsetWidth)return;
    canvas.width=canvas.height=Math.min(1296,Math.round(el.offsetWidth*1.24*Math.max(2,devicePixelRatio)));
    pawX=.49-.255*el.offsetWidth/home.clientWidth;
    pawY=.626-.56*el.offsetWidth/home.clientHeight;
  }
  new ResizeObserver(size).observe(el);
  // A lost context leaves a blank canvas on top of the still image: hide it until the context comes back.
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();draw=null;still.hidden=false;canvas.hidden=true});
  canvas.addEventListener('webglcontextrestored',init);
  function spring(k,target,w=10,d=.75){
    const s=states[k]??={x:0,v:0};
    for(let i=0;i<4;i++){
      s.v+=((target-s.x)*w*w-2*d*w*s.v)*dt*.25;
      s.x+=s.v*dt*.25;
    }
    return s.x;
  }
  function react(k,duration=2,x){
    touchSide=x==null?side:(x>54?1:-1);
    action=k;started=now();until=started+duration;idle=started;
  }
  function aim(u,v){
    lookX=clamp((u-.54)*2.35,-1,1);lookY=clamp((v-.38)*3.2,-1,1);
    attention=now()+2.4;
  }
  home.addEventListener('pointermove',e=>{
    if(!data.cat||resting||playing||!veil.hidden||e.target.closest('header,#dock,#back'))return;
    const box=home.getBoundingClientRect();
    aim((e.clientX-box.left)/box.width,(e.clientY-box.top)/box.height);
  });
  function setRest(on){
    if(resting===on)return;
    resting=on;idle=now();rub=false;
    home.classList.toggle('asleep',on);
    $('#restLabel').textContent=on?'唤醒':'睡觉';
    $('#rest .item').className='item '+(on?'sun':'moon');
    if(!reduced)el.animate([{translate:'-50% 1.2cqh',opacity:.3},{translate:'-50% 0',opacity:1}],{duration:360,easing:'ease-out'});
  }
  function play(on){
    if(on===playing)return;
    playing=on;holding=false;ball.hidden=!on;idle=now();
    home.classList.toggle('playing',on);
    $('#playLabel').textContent=on?'收起':'玩耍';
    if(on){
      setRest(false);x=.18;y=.23;vx=.28;vy=-.08;hit=-10;throws=0;windup=0;
    }
  }
  function moveBall(e,first=false){
    const b=home.getBoundingClientRect();
    const u=clamp((e.clientX-b.left)/b.width,.09,.91),v=clamp((e.clientY-b.top)/b.height,.16,.6);
    const elapsed=Math.max(.016,now()-lastMove);
    vx=first?0:clamp((u-x)/elapsed,-1.25,1.25);
    vy=first?0:clamp((v-y)/elapsed,-1.2,1.2);
    x=u;y=v;lastMove=now();holding=true;idle=lastMove;
  }
  function release(){
    if(holding&&now()-lastMove>.09)vx=vy=0;
    holding=false;rub=false;
  }
  function physics(t){
    if(!holding){
      vy+=dt*2.35;
      x+=vx*dt;y+=vy*dt;
      if(x>.91||x<.09){vx*=-.74;x=clamp(x,.09,.91)}
      if(y>.598){y=.598;vy=-Math.abs(vy)*.47;vx*=.95}
      if(y<.15){y=.15;vy=Math.abs(vy)*.5}
      // A swat starts a short arc. Rest after a few volleys until the next throw.
      if(throws<4 && t-hit>.82 && !reduced){
        // Guide each return toward the lifted paw. The user's throw stays free until it lands.
        if(y>.57 && vy<0 && Math.abs(x-pawX)>.10){
          vx=clamp((pawX-x)*2.6,-1.2,1.2);vy=-.93;
        }
        if(y>pawY-.14 && vy>0)windup=clamp(1-Math.abs(x-pawX)/.36)*clamp(1-Math.abs(y-pawY)/.2);
      }
      if(y>pawY-.025 && vy>0 && Math.abs(x-pawX)<.138 && t-hit>.82 && throws<4){
        windup=0;
        hit=t;throws++;
        vy=-.88-Math.random()*.19;vx=.68+Math.random()*.16;
        chime([81,88]);
      }
      if(t-idle>24){play(false);if(!waiting)$('#words').textContent='玩累啦，陪我歇一会儿吧。';}
    }else if(Math.abs(x-pawX)<.17&&Math.abs(y-pawY)<.1&&t-hit>1.2){
      hit=t;chime([84]);
    }
    aim(x,y);
    ball.style.left=x*100+'%';ball.style.top=y*100+'%';
    ball.style.transform='translate(-50%,-50%) rotate('+x*610+'deg)';
  }
  function frame(ms){
    requestAnimationFrame(frame);
    if(!data.cat||document.hidden)return;
    // Full rate while playing, being touched or talking. Half rate when resting or idle.
    const sec=ms*.001,busy=!resting&&(playing||rub||sec<until+1.5||sec<voice+.6||sec<attention);
    if(ms-prev<(busy?15.8:32))return;
    dt=Math.min((ms-prev)/1000,.045);prev=ms;
    const t=ms*.001,age=t-started,r=reduced?0:1;
    windup=0;
    if(playing)physics(t);
    if(!playing&&!resting&&!rub&&veil.hidden&&!waiting&&t-idle>18&&t>voice&&t>attention){
      react(Math.random()<.55?'ear':'paw',1.2+Math.random()*.65);
      idle+=Math.random()*17;
    }
    const strength=clamp(age*6)*clamp((until-t)*2.8);
    const val=k=>action===k?strength:0;
    const pet=rub?1:val('pet'),love=clamp(pet+val('hug')),feed=val('fish'),tickle=val('ear'),wink=val('cheek');
    const swat=playing?clamp((t-hit)*20+.4)*clamp((hit+.55-t)*8):val('paw');
    const crouch=playing&&!holding?windup:0;
    const watching=clamp((attention-t)*2);
    const focus=watching*(1-.74*love);
    const glance=clamp((sin(t*.81)-.76)*5)*(1-focus)*r;
    const gx=lookX*focus+glance*.77*sin(t*.53),gy=lookY*focus-glance*.37;
    const lid=blinkAmountAt(t-blink);
    if(t>blink+.18)blink=t+2.2+Math.random()*3.2;
    if(t>ear+.6){side*=-1;ear=t+2.1+Math.random()*3.4}
    const flick=clamp(1-Math.abs(t-ear)*5.5);
    const blinkAmount=clamp(Math.max(lid,love*1.4,feed*1.15,val('sleep')*1.5));
    const breath=breathing(t,resting?1.45:2.05)*r;
    const leap=playing?clamp((t-hit)/.48):0;
    const jump=4*leap*(1-leap)*r;
    const lean=spring('roll',r*(.012*sin(t*1.12)+.065*gx-.08*wink*touchSide-.095*love-.06*tickle*touchSide),9,.86);
    const pitch=spring('pitch',r*(gy*.139+feed*.08+love*.066),10);
    const tilt=spring('yaw',r*gx*.219,9);
    const ring=spring('bell',r*(-lean*135+(age<1.7?sin(age*21)*Math.exp(-age*2.3)*(action==='bell'?44:12):0)),20,.43);
    const happy=clamp(love+feed+tickle+wink);
    const open=spring('open',Math.max(t<voice?(voiceMeter?Math.min(.85,voiceMeter()):.19+.58*Math.abs(sin(t*12))):0,love*.55,feed*(.45+.46*sin(age*10)),val('talk')*.32),28);
    const earL=(side<0?flick:0)+tickle*(touchSide<0?1:.22)+.45*love;
    const earR=(side>0?flick:0)+tickle*(touchSide>0?1:.22)+.4*love;
    const state={
      pose:[tilt,pitch,lean,spring('bob',r*(feed*15*sin(age*9)+pet*17+wink*9-12*swat),12,.86)],
      hair:[spring('L',r*earL,21,.34),spring('R',r*earR,18,.36),spring('tail',r*(.071*sin(t*1.96)+.045*gx+val('tail')*.115*sin(age*9)-swat*.078),8,.58),ring],
      motion:[breath,0,swat*sin(t*13)*r,love*sin(t*7)*r],
      face:[spring('irisX',gx*15,24),spring('irisY',gy*11,23),touchSide<0?clamp(blinkAmount+wink*1.5):blinkAmount,touchSide>0?clamp(blinkAmount+wink*1.5):blinkAmount],
      mood:[open,happy,swat,resting?1:0]
    };
    const leanX=playing?spring('hop',clamp((x-.46)*.34,-.11,.11),9,.58):spring('hop',0);
    const lift=jump*.068;
    const scale=1+spring('approach',r*(.022*love+.009*wink),9,.95);
    const transform='translate('+leanX*100*r+'%,'+(-lift*100)+'%) scale('+scale+','+(scale-.022*jump-.036*crouch)+')';
    shadow.style.transform='translateX('+leanX*100*r+'%) scale('+(1-.29*jump)+')';
    if(draw){canvas.style.transform=transform;draw(t*r,state)}
    else{
      const src=images[resting?3:swat>.5?2:blinkAmount>.55?1:0].src;
      if(still.src!==src)still.src=src;
      still.style.transform=transform+' rotate('+(resting?0:lean)+'rad)';
    }
  }
  return {load,react,play,setRest,moveBall,release,
    get playing(){return playing},get resting(){return resting},
    stroke(){rub=true;idle=now()},
    throwBall(){throws=0;release()},
    speak(s,meter=null){voice=now()+s;voiceMeter=meter}
  };
}

// 绵绵 · depth mesh + pose springs. Coordinates are in 1024 x 1536 portrait space.
'use strict';
function makeRenderer(canvas,base,smile) {
  const gl=canvas.getContext("webgl",{alpha:true,antialias:false,premultipliedAlpha:false});
  if(!gl) return null;
  const prog=gl.createProgram();
  function compile(type,src){
    const s=gl.createShader(type);
    gl.shaderSource(s,src);gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
    gl.attachShader(prog,s);
  }
  compile(gl.VERTEX_SHADER,`
  precision highp float;
  attribute vec2 pos;
  varying vec2 uv;
  uniform vec4 pose, hair, motion;
  uniform float time;
  float bell(vec2 p,vec2 c,vec2 r){
    vec2 d=(p-c)/r;
    return exp(-dot(d,d));
  }
  void main(){
    vec2 p=pos;
    uv=p;
    float side=sign(p.x-512.);
    float x=abs(p.x-512.);
    float top=1.-smoothstep(540.,825.,p.y);
    float head=top*(1.-.52*smoothstep(260.,500.,x));
    float lock=smoothstep(155.,340.,x)*smoothstep(175.,610.,p.y);
    float torso=smoothstep(620.,920.,p.y)*(1.-smoothstep(950.,1450.,p.y));
    float tips=(1.-smoothstep(0.,238.,p.y))*smoothstep(130.,300.,x);
    float twitch=(side>0.?hair.z:hair.w)*tips;
    float breath=motion.x;
    // Ellipsoid relief and a smaller ridge for the bridge of the nose.
    float z=150.*bell(p,vec2(522.,416.),vec2(241.,307.))+
      39.*bell(p,vec2(535.,500.),vec2(70.,88.))-38.*lock;
    vec3 v=vec3(p-vec2(530.,645.),z);
    float yaw=pose.x*head,pitch=pose.y*head,roll=pose.z*head;
    v.xz=mat2(cos(yaw),-sin(yaw),sin(yaw),cos(yaw))*v.xz;
    v.yz=mat2(cos(pitch),-sin(pitch),sin(pitch),cos(pitch))*v.yz;
    v.xy=mat2(cos(roll),sin(roll),-sin(roll),cos(roll))*v.xy;
    p=v.xy+vec2(530.,645.);
    p+=vec2(pose.w*head,head*(motion.y-7.*breath));
    p+=torso*vec2(side*3.1*breath,-10.*breath+motion.y*.26);
    p+=twitch*vec2(side*44.,24.);
    float wave=sin(time*1.9-pos.y*.007+side*1.5);
    p.x+=lock*(hair.x+wave*9.+4.*sin(time*1.7+pos.x*.031));
    p.y+=lock*(hair.y+4.*wave);
    // Front locks, the charm on the bow, and the bell each have their own pivot.
    p.x+=bell(pos,vec2(452.,330.),vec2(130.,130.))*(hair.x*.32+2.*wave);
    p.x+=bell(pos,vec2(817.,414.),vec2(41.,103.))*(hair.x*.73+5.*sin(time*2.6));
    p.x+=bell(pos,vec2(557.,775.),vec2(52.,65.))*motion.z;
    p.y+=bell(pos,vec2(557.,775.),vec2(52.,65.))*abs(motion.z)*-.16;
    float perspective=2100./(2100.-(v.z-z));
    p=(p-vec2(512.,498.))*perspective+vec2(512.,498.);
    gl_Position=vec4(p.x/512.-1.,1.-p.y/768.,0.,1.);
  }`);
  compile(gl.FRAGMENT_SHADER,`
  precision highp float;
  varying vec2 uv;
  uniform sampler2D neutral, happy;
  uniform vec4 face;
  uniform vec4 mood;
  uniform float time;
  const vec2 size=vec2(1024.,1536.);
  float oval(vec2 d,vec2 r){
    return 1.-smoothstep(.62,1.,length(d/r));
  }
  void main(){
    bool left=uv.x<516.;
    vec2 iris=left?vec2(420.,446.):vec2(624.,416.);
    vec2 d=uv-iris;
    d.y+=d.x*.15;
    float blink=left?face.z:face.w;
    float eye=oval(d,vec2(117.,76.));
    vec2 p=uv;
    // Lid occlusion while closing. Limit pupil motion to inside the lashes.
    p.y+=eye*blink*(d.y*.65-10.);
    float gaze=oval(d,vec2(58.,29.));
    p-=face.xy*gaze*(1.-blink);
    vec4 col=texture2D(neutral,p/size);
    if(eye>.0){
      vec2 lid=uv;
      lid.y+=eye*8.*(1.-blink);
      col=mix(col,texture2D(happy,lid/size),eye*smoothstep(.23,.86,blink));
      vec2 spark=d-face.xy-vec2(8.,-9.);
      col.rgb+=vec3(1.,.94,.97)*oval(spark,vec2(4.3))*(1.-blink)*(.22+.17*sin(time*3.5));
    }
    vec2 mouth=uv-vec2(541.,569.);
    mouth.y+=mouth.x*.135;
    float lips=oval(mouth,vec2(72.,54.));
    if(lips>0. && mood.x>.015){
      vec2 q=uv;
      q.y+=mouth.y*min(1.9,1./max(.2,mood.x)-1.);
      q.x+=mouth.x*(1.-mood.x)*.23;
      float open=oval(vec2(mouth.x,q.y-569.+mouth.x*.135),vec2(71.,52.));
      col=mix(col,texture2D(happy,q/size),open*smoothstep(.02,.26,mood.x));
    }
    vec2 cheek=(d-vec2(left?-9.:9.,62.))/vec2(53.,30.);
    float flush=exp(-dot(cheek,cheek));
    col.rgb=mix(col.rgb,vec3(1.,.32,.41),flush*mood.y*.165);
    col.rgb+=vec3(1.,.84,.45)*mood.z*oval(uv-vec2(549.,741.),vec2(20.));
    gl_FragColor=vec4(col.rgb,smoothstep(.025,.965,col.a));
  }`);
  gl.linkProgram(prog);
  if(!gl.getProgramParameter(prog,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(prog));
  gl.useProgram(prog);
  const locations={};
  for(const k of ["time","pose","hair","motion","face","mood","neutral","happy"])
    locations[k]=gl.getUniformLocation(prog,k);
  [base,smile].forEach((image,i)=>{
    gl.activeTexture(gl.TEXTURE0+i);
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
    gl.uniform1i(i?locations.happy:locations.neutral,i);
  });
  const verts=[],tri=[];
  for(let j=0;j<=144;j++)for(let i=0;i<=96;i++){
    verts.push(i*1024/96,j*1536/144);
    const k=j*97+i;
    if(i*j)tri.push(k-98,k-97,k,k-98,k,k-1);
  }
  for(const [type,data] of [[gl.ARRAY_BUFFER,new Float32Array(verts)],[gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(tri)]]){
    gl.bindBuffer(type,gl.createBuffer());gl.bufferData(type,data,gl.STATIC_DRAW);
  }
  const loc=gl.getAttribLocation(prog,"pos");
  gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
  return (t,a)=>{
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1f(locations.time,t);
    for(const k in a)gl.uniform4fv(locations[k],a[k]);
    gl.drawElements(gl.TRIANGLES,tri.length,gl.UNSIGNED_SHORT,0);
  };
}

function character(){
  const model=document.querySelector('#model'),canvas=model.querySelector('canvas'),base=model.querySelector('img'),smile=new Image();
  const room=document.querySelector('.room'),home=document.querySelector('main');
  smile.src='assets/smile.png';
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let draw,then=0,tx=0,ty=0,lastLook=0,act='',start=-10,end=-10,speech=0,blinkAt=performance.now()/1000+2,earAt=performance.now()/1000+1.6,earSide=1;
  const sin=Math.sin,now=()=>performance.now()/1000,clamp=(x,l=0,h=1)=>Math.min(h,Math.max(x,l));
  const springs={};
  let dt=0;
  function spring(key,target,w=11,damping=.78){
    const s=springs[key]??={x:0,v:0};
    for(let i=0;i<4;i++){
      s.v+=((target-s.x)*w*w-2*damping*w*s.v)*dt/4;
      s.x+=s.v*dt/4;
    }
    return s.x;
  }
  function frame(ms){
    requestAnimationFrame(frame);
    if(document.hidden||ms-then<15.8)return;
    dt=Math.min(.045,(ms-then)/1000); then=ms;
    const t=ms*.001,age=t-start,rest=reduce?0:1;
    const strength=clamp(age*6)*clamp((end-t)*1.9);
    const active=k=>act===k?strength:0;
    const pet=active('pet'),hug=active('hug'),joy=active('gift'),feed=active('feed'),ear=active('ear'),cheek=active('cheek');
    const feeling=clamp(pet+hug+joy+feed+ear+cheek);
    const idle=rest*(1-feeling),follow=clamp(3.4-(t-lastLook))*rest*(1-.65*feeling);
    const glance=clamp((sin(t*.84)-.77)*6)*idle*(1-follow);
    const lookX=tx*follow+.15*sin(t*1.15)*idle+glance*.65*sin(t*.4),lookY=ty*follow+.12*sin(t*.72)*idle-glance*.33;
    let blink=clamp(1-Math.abs(t-blinkAt)/.115)*1.5;
    if(t>blinkAt+.15)blinkAt=t+(Math.random()<.11?.19:2.1+Math.random()*3.1);
    if(t>earAt+.6){earAt=t+1.9+Math.random()*4.3;earSide*=-1}
    const flick=clamp(1-Math.abs(t-earAt)/.19)*rest;
    const breath=sin(t*1.75+.25*sin(t*1.2))*rest;
    const lean=spring("lean",(.021*sin(t*1.35)*idle+.052*lookX-.088*pet+.075*hug+.095*cheek-.095*joy+ear*.08)*rest,8);
    const nod=sin(age*10)*feed;
    const lift=spring("y",rest*(10*pet-13*hug-20*joy-8*ear+nod*7+3*lookY+2*sin(t*1.3)),13,.52);
    const x=spring("x",rest*(lookX*13+idle*5*sin(t*.94)+pet*sin(age*4)*13),9);
    const lag=spring('lag',x+lean*405,5,.46);
    const tail=spring('tail',lift,6,.45);
    const buzz=age>0?Math.exp(-age*2)*sin(22*age):0;
    const shut=clamp(Math.max(blink,pet*1.3,hug*1.4,joy*1.4,feed*1.1,ear*.35));
    const speaking=t<speech;
    const talk=speaking?(.14+.6*Math.abs(sin(t*14))*(.7+.3*sin(t*5))):0;
    const mouth=spring("lip",Math.max(talk,joy*.94,feed*(.53+.44*sin(age*10)),cheek*.48,ear*.56),32);
    const zoom=spring('zoom',rest*(hug*.21+pet*.051+cheek*.08+joy*.039+breath*.004),7,.74);
    model.style.transform='translateX(-50%) scale('+(1+zoom)+')';
    room.style.transform='translate('+(-x*.036)+'%,'+(-lift*.024)+'%)';
    const ringing=active("bell");
    const twitch=ear+pet*.45+joy*.6+ringing*.55;
    const state={
      pose:[spring('turn',lookX*.158+idle*.023*sin(t*1.4),9),spring('pitch',lookY*.11+pet*.08+nod*.045,9),lean,x],
      hair:[.55*(lag-x-lean*405),.48*(tail-lift),spring("earR",twitch+(earSide>0?flick:0),22,.28),spring("earL",twitch*.7+(earSide<0?flick:0),19,.32)],
      motion:[breath,lift,rest*(2*sin(t*2.9)+buzz*(18+ringing*19)+(lag-x-lean*405)*.17),0],
      face:[spring('gx',lookX*7,23),spring('gy',lookY*4.2,22),clamp(shut+cheek*1.55),shut],
      mood:[mouth,feeling,clamp(buzz+feeling*.25+ringing*.5),0]
    };
    if(draw) draw(t*rest,state);
    else{
      const src=shut>.7?smile.src:base.dataset.original;
      if(base.src!==src) base.src=src;
      base.style.transform='translate('+x/12+'%,'+lift/15+'%) rotate('+lean+'rad)';
    }
  }
  base.dataset.original=base.src;
  function init(){
    try{draw=makeRenderer(canvas,base,smile)}catch(e){console.warn(e)}
    if(draw){
      base.hidden=true;
      const size=()=>{
        canvas.width=Math.min(1152,Math.round(model.offsetWidth*Math.max(1.65,devicePixelRatio)));
        canvas.height=canvas.width*1.5;
      };
      size();new ResizeObserver(size).observe(model);
    }
  }
  Promise.all([base.decode(),smile.decode()]).then(()=>{init();requestAnimationFrame(frame)}).catch(()=>model.classList.add('fallback'));
  canvas.addEventListener("webglcontextlost",e=>{e.preventDefault();draw=null;base.hidden=false});
  canvas.addEventListener("webglcontextrestored",()=>{base.src=base.dataset.original;base.decode().then(init)});
  home.addEventListener('pointermove',e=>{
    const b=home.getBoundingClientRect();
    tx=clamp((e.clientX-b.left)/b.width*2-1,-1,1);
    ty=clamp(((e.clientY-b.top)/b.height-.39)*2.3,-1,1);
    lastLook=now();
  });
  return {
    react(k,duration=2.2){act=k;start=now();end=start+duration},
    speak(seconds){speech=now()+seconds}
  };
}

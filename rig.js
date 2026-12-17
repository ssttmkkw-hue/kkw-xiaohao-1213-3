// 绵绵 · depth mesh + pose springs. Coordinates are in 1024 x 1536 portrait space.
'use strict';
function makeRenderer(canvas,base,smile,cat=null) {
  const gl=canvas.getContext("webgl",{alpha:true,antialias:false,premultipliedAlpha:false});
  if(!gl) return null;
  const prog=gl.createProgram(),H=ART.human;
  function compile(type,src){
    const s=gl.createShader(type);
    gl.shaderSource(s,src);gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
    gl.attachShader(prog,s);
  }
  compile(gl.VERTEX_SHADER,cat?.vertex??`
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
    // Follow the jawline down to the nape. Stop head and hair motion before the shoulders.
    float outer=smoothstep(86.,335.,x);
    float head=1.-smoothstep(566.-68.*outer,772.-118.*outer,p.y);
    float lock=smoothstep(155.,340.,x)*smoothstep(130.,470.,p.y)*head;
    float tips=(1.-smoothstep(0.,238.,p.y))*smoothstep(130.,300.,x);
    float twitch=(side>0.?hair.z:hair.w)*tips;
    // Move the collar and shoulders together. No lateral stretch across the sternum.
    float breath=motion.x*(1.-smoothstep(880.,1430.,p.y));
    // Ellipsoid relief and a smaller ridge for the bridge of the nose.
    float z=150.*bell(p,vec2(522.,416.),vec2(241.,307.))+
      39.*bell(p,vec2(535.,500.),vec2(70.,88.))-38.*lock;
    vec3 v=vec3(p-${glslVec(H.neck)},z);
    float yaw=pose.x*head,pitch=pose.y*head,roll=pose.z*head;
    v.xz=mat2(cos(yaw),-sin(yaw),sin(yaw),cos(yaw))*v.xz;
    v.yz=mat2(cos(pitch),-sin(pitch),sin(pitch),cos(pitch))*v.yz;
    v.xy=mat2(cos(roll),sin(roll),-sin(roll),cos(roll))*v.xy;
    p=v.xy+${glslVec(H.neck)};
    p+=vec2(pose.w*head,head*motion.y-2.25*breath);
    // On narrow screens, let the ears flick upward with less sideways travel.
    p+=twitch*vec2(side*(44.-28.*motion.w),24.);
    float wave=sin(time*1.9-pos.y*.007+side*1.5);
    p.x+=lock*(hair.x+wave*6.+2.*sin(time*1.7+pos.x*.031));
    p.y+=lock*(hair.y+2.8*wave);
    // Front locks, the charm on the bow, and the bell each have their own pivot.
    p.x+=bell(pos,${glslVec(H.frontLock)},vec2(130.,130.))*(hair.x*.32+2.*wave);
    p.x+=bell(pos,${glslVec(H.bowCharm)},vec2(41.,103.))*(hair.x*.6+4.*sin(time*2.5));
    float charm=bell(pos,${glslVec(H.bell)},vec2(48.,51.));
    p+=charm*vec2(motion.z,-.12*abs(motion.z));
    float perspective=3600./(3600.-(v.z-z));
    p=(p-vec2(512.,498.))*perspective+vec2(512.,498.);
    // Give the ear tips 96 extra pixels above the portrait as the head tilts.
    gl_Position=vec4(p.x/512.-1.,1.-(p.y+96.)/816.,0.,1.);
  }`);
  compile(gl.FRAGMENT_SHADER,cat?.fragment??`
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
    bool left=uv.x<${H.eyeSplit.toFixed(1)};
    vec2 iris=left?${glslVec(H.eyeL)}:${glslVec(H.eyeR)};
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
    vec2 mouth=uv-${glslVec(H.mouth)};
    mouth.y+=mouth.x*.135;
    float lips=oval(mouth,vec2(72.,54.));
    if(lips>0. && mood.x>.015){
      vec2 q=uv;
      q.y+=mouth.y*min(1.9,1./max(.2,mood.x)-1.);
      q.x+=mouth.x*(1.-mood.x)*.23;
      float open=oval(vec2(mouth.x,q.y-${H.mouth[1].toFixed(1)}+mouth.x*.135),vec2(71.,52.));
      col=mix(col,texture2D(happy,q/size),open*smoothstep(.02,.26,mood.x));
    }
    vec2 cheek=(d-vec2(left?-9.:9.,62.))/vec2(53.,30.);
    float flush=exp(-dot(cheek,cheek));
    col.rgb=mix(col.rgb,vec3(1.,.32,.41),flush*mood.y*.165);
    col.rgb+=vec3(1.,.84,.45)*mood.z*oval(uv-${glslVec(H.bellGlow)},vec2(20.));
    gl_FragColor=vec4(col.rgb,smoothstep(.025,.965,col.a));
  }`);
  gl.linkProgram(prog);
  if(!gl.getProgramParameter(prog,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(prog));
  gl.useProgram(prog);
  const locations={};
  for(const k of ["time","pose","hair","motion","face","mood","neutral","happy","reach","asleep"])
    locations[k]=gl.getUniformLocation(prog,k);
  (cat?.images??[base,smile]).forEach((image,i)=>{
    gl.activeTexture(gl.TEXTURE0+i);
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
    gl.uniform1i(locations[['neutral','happy','reach','asleep'][i]],i);
  });
  const verts=[],tri=[];
  for(let j=0;j<=144;j++)for(let i=0;i<=96;i++){
    verts.push(i*(cat?1254:1024)/96,j*(cat?1254:1536)/144);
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

// A slightly quicker inhale and a longer release. One continuous cycle for both rigs.
function breathing(t,rate){
  const phase=t*rate+.12*Math.sin(t*.53);
  return -Math.cos(phase+.22*(1-Math.cos(phase)));
}

function blinkAmountAt(seconds){
  // Quicker close than open, with a short pause when fully closed.
  const value=Math.max(0,Math.min(1,(seconds+.092)/.08,(.155-seconds)/.14));
  return value*value*(3-2*value);
}

function character(){
  const model=document.querySelector('#model'),canvas=model.querySelector('canvas'),base=model.querySelector('img'),smile=new Image();
  const home=document.querySelector('main');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let draw,then=0,tx=0,ty=0,lastLook=0,act='',start=-10,end=-10,speech=0,speechMeter=null,blinkAt=performance.now()/1000+2,earAt=performance.now()/1000+1.6,earSide=1;
  const sin=Math.sin,now=()=>performance.now()/1000,clamp=(x,l=0,h=1)=>Math.min(h,Math.max(x,l));
  const springs={};
  let glanceAt=now()+2.7,glanceX=-.59,glanceY=-.24,touchSide=-1;
  let dt=0,narrow=0;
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
    if(document.hidden||home.classList.contains('cat'))return;
    // Full rate while she is reacting, following the pointer or talking. Half rate when idle saves battery.
    const sec=ms*.001,busy=sec-lastLook<4||sec<end+1.5||sec<speech+.6;
    if(ms-then<(busy?15.8:32))return;
    dt=Math.min(.045,(ms-then)/1000); then=ms;
    const t=ms*.001,age=t-start,rest=reduce?0:1;
    const strength=clamp(age*6)*clamp((end-t)*1.9);
    const active=k=>act===k?strength:0;
    const pet=active('pet'),hug=active('hug'),joy=active('gift'),feed=active('feed'),ear=active('ear'),cheek=active('cheek');
    const feeling=clamp(pet+hug+joy+feed+ear+cheek);
    const idle=rest*(1-feeling),follow=clamp(3.4-(t-lastLook))*rest*(1-.65*feeling);
    if(t>glanceAt+1.5){
      glanceAt=t+3.1+Math.random()*4.2;
      glanceX=(Math.random()<.5?-1:1)*(.35+Math.random()*.3);
      glanceY=Math.random()*.45-.24;
    }
    // Eyes lead a glance. The slower head springs catch up as she settles.
    const glance=clamp((t-glanceAt)*9)*clamp((glanceAt+1.22-t)*3)*idle*(1-follow);
    const driftX=.15*sin(t*1.15)*idle*(1-follow),driftY=.12*sin(t*.72)*idle*(1-follow);
    const lookX=tx*follow+driftX+glanceX*glance,lookY=ty*follow+driftY+glanceY*glance;
    const headX=tx*follow+driftX+glanceX*glance*.78,headY=ty*follow+driftY+glanceY*glance*.78;
    const blink=blinkAmountAt(t-blinkAt);
    if(t>blinkAt+.15)blinkAt=t+(Math.random()<.11?.19:2.1+Math.random()*3.1);
    if(t>earAt+.6){earAt=t+1.9+Math.random()*4.3;earSide*=-1}
    const flick=clamp(1-Math.abs(t-earAt)/.19)*rest;
    const breath=breathing(t,1.31)*rest;
    const lean=spring("lean",(.021*sin(t*1.35)*idle+.052*headX-.088*pet+.075*hug-.095*cheek*touchSide-.095*joy-.08*ear*touchSide)*rest,8);
    const nod=sin(age*10)*feed;
    const nuzzle=sin(age*4)*pet*Math.exp(-Math.max(0,age-1.6)*.95);
    const lift=spring("y",rest*(10*pet-13*hug-19*joy-8*ear+nod*7+3*headY+2*sin(t*1.3)*idle),13,.61);
    // On tall displays, shift the neck pivot toward the centre as the ears tilt.
    const x=spring("x",rest*(headX*13+idle*5*sin(t*.94)+nuzzle*13),9)-narrow*lean*555;
    const lag=spring('lag',x+lean*385,5.5,.55);
    const sway=lag-x-lean*385;
    const tail=spring('tail',lift,6,.54);
    const buzz=age>0?Math.exp(-age*2)*sin(22*age):0;
    const shut=clamp(Math.max(blink,pet*1.3,hug*1.4,joy*1.4,feed*1.1,ear*.35));
    const speaking=t<speech;
    // With real audio the mouth follows its loudness; otherwise a speaking rhythm.
    const talk=speaking?(speechMeter?Math.min(.8,speechMeter()*.9):.14+.6*Math.abs(sin(t*14))*(.7+.3*sin(t*5))):0;
    const mouth=spring("lip",Math.max(talk,joy*.94,feed*(.53+.44*sin(age*10)),cheek*.48,ear*.56),32);
    // A deliberate approach only during interactions. Breathing never scales the body.
    const zoom=spring('zoom',rest*(hug*(.175-.09*narrow)+pet*.043+cheek*.065+joy*.034),7,.84);
    const transform=zoom>.0001?'translateX(-50%) scale('+(1+zoom)+')':'';
    if(model.style.transform!==transform)model.style.transform=transform;
    const ringing=active("bell");
    const twitch=pet*.45+joy*.6+ringing*.55;
    const right=twitch+(earSide>0?flick:0)+ear*(touchSide>0?1:.25);
    const left=twitch*.7+(earSide<0?flick:0)+ear*(touchSide<0?1:.25);
    const state={
      pose:[spring('turn',headX*.153+idle*.021*sin(t*1.4),9),spring('pitch',headY*.106+pet*.08+nod*.045,9),lean,x],
      hair:[.48*sway,.44*(tail-lift),spring("earR",rest*right,22,.3),spring("earL",rest*left,19,.33)],
      motion:[breath,lift,rest*(buzz*(4+ringing*12)+sway*.08),narrow],
      face:[spring('gx',lookX*7,23),spring('gy',lookY*4.2,22),touchSide<0?clamp(shut+cheek*1.55):shut,touchSide>0?clamp(shut+cheek*1.55):shut],
      mood:[mouth,feeling,clamp(buzz+feeling*.25+ringing*.5),0]
    };
    if(draw) draw(t*rest,state);
    else{
      const src=shut>.7?smile.src:base.dataset.original;
      if(base.src!==src) base.src=src;
      base.style.transform='translate('+x/22+'%,'+(lift-2*breath)/22+'%) rotate('+lean*.32+'rad)';
    }
  }
  base.dataset.original=base.src;
  let sized=false;
  function init(){
    try{draw=makeRenderer(canvas,base,smile)}catch(e){console.warn(e)}
    canvas.hidden=!draw;
    if(draw&&!sized){
      sized=true;
      const size=()=>{
        if(!model.offsetWidth)return;
        narrow=clamp((model.offsetWidth/home.clientWidth-1.1)/.145);
        canvas.width=Math.min(1152,Math.round(model.offsetWidth*Math.max(1.65,devicePixelRatio)));
        canvas.height=Math.round(canvas.width*1632/1024);
      };
      size();new ResizeObserver(size).observe(model);
    }
    if(draw)base.hidden=true;
  }
  // Load the expression layer and start the rig only when this form is first needed.
  let loading=null;
  function load(){
    if(!loading){
      smile.src='assets/smile.webp';
      loading=Promise.all([base.decode(),smile.decode()]).then(()=>{init();requestAnimationFrame(frame)}).catch(()=>model.classList.add('fallback'));
    }
    return loading;
  }
  // A lost context leaves a blank canvas on top of the still image: hide it until the context comes back.
  canvas.addEventListener("webglcontextlost",e=>{e.preventDefault();draw=null;base.hidden=false;canvas.hidden=true});
  canvas.addEventListener("webglcontextrestored",()=>{base.src=base.dataset.original;base.decode().then(init)});
  home.addEventListener('pointermove',e=>{
    if(home.classList.contains('cat')||e.target.closest('header,#dock,.veil,#back'))return;
    const b=home.getBoundingClientRect();
    tx=clamp((e.clientX-b.left)/b.width*2-1,-1,1);
    ty=clamp(((e.clientY-b.top)/b.height-.39)*2.3,-1,1);
    lastLook=now();
  });
  return {
    load,
    react(k,duration=2.2,x){
      const t=now();
      touchSide=x>50?1:-1;
      // A continuing stroke should settle into the pose, not restart it on release.
      if(k==='pet'&&act==='pet'&&t<end-.5){end=t+duration;return}
      act=k;start=t;end=t+duration;
    },
    release(){if(act==='pet'&&end===Infinity)end=now()+.7},
    speak(seconds,meter=null){speech=now()+seconds;speechMeter=meter}
  };
}

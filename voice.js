'use strict';
// Voices.
// Human form: a pre-recorded clip for fixed lines (assets/voice), live TTS from the server for everything
// else, and the browser's own speech synthesis as the last resort.
// Cat form: no TTS. A small formant synthesizer makes meows, chirps and trills that fit the line.
// Both run through one bus with an analyser, so the mouth opens with the actual loudness.
let voiceIndex=null,ttsOnline=false,bus=null,meter=null,meterData=null,player=null,clipUrl=null,liveMeows=[];
let meowPack=null;const meowBuffers={};
// Asset paths relative to this script, so pages in subfolders (dev/) and GitHub Pages subpaths both work.
const voiceBase=new URL('.',document.currentScript?.src||location.href).href;
if(!window.PORTABLE&&location.protocol.startsWith('http')){
  fetch(voiceBase+'assets/voice/index.json').then(r=>r.ok?r.json():null).then(j=>{voiceIndex=j}).catch(()=>{});
  // Optional recorded meows: assets/meow/index.json maps a call type to clips, e.g. {"talk":["talk-1.mp3"],"ask":[...]}.
  // Types: talk ask happy trill chirp sleepy. Missing types use the synthesizer.
  fetch(voiceBase+'assets/meow/index.json').then(r=>r.ok?r.json():null).then(j=>{meowPack=j}).catch(()=>{});
}
// Decode the sample clips once the audio context exists (after the first tap).
let meowLoading=false;
function loadMeows(){
  if(meowLoading||!meowPack||!ctx)return;
  meowLoading=true;
  for(const [kind,files] of Object.entries(meowPack))
    for(const f of [].concat(files))
      fetch(voiceBase+'assets/meow/'+f).then(r=>r.arrayBuffer()).then(b=>ctx.decodeAudioData(b))
        .then(buf=>(meowBuffers[kind]??=[]).push(buf)).catch(()=>{});
}

function voiceBus(){
  audio();
  if(!ctx)return null;
  loadMeows();
  if(!bus){
    bus=ctx.createGain();meter=ctx.createAnalyser();meter.fftSize=512;meterData=new Float32Array(meter.fftSize);
    bus.connect(meter);meter.connect(ctx.destination);
  }
  return bus;
}
// 0..1 mouth opening from the loudness of whatever is playing on the voice bus.
function mouthLevel(){
  if(!meter)return 0;
  meter.getFloatTimeDomainData(meterData);
  let sum=0;for(const v of meterData)sum+=v*v;
  return Math.min(1,Math.max(0,(Math.sqrt(sum/meterData.length)-.01)*6));
}

// ---- Human voice -------------------------------------------------------------------------------
// Resolves to the clip length in seconds, or 0 when no clip could be found.
async function humanVoice(text){
  let src=voiceIndex&&voiceIndex[text]?voiceBase+'assets/voice/'+voiceIndex[text]:null;
  if(!src&&ttsOnline){
    const r=await fetch('/api/tts',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text}),signal:AbortSignal.timeout(15000)});
    if(!r.ok)throw Error('tts '+r.status);
    if(clipUrl)URL.revokeObjectURL(clipUrl);
    src=clipUrl=URL.createObjectURL(await r.blob());
  }
  if(!src)return 0;
  if(!player){
    player=new Audio();player.preload='auto';
    const b=voiceBus();
    if(b)ctx.createMediaElementSource(player).connect(b);
  }
  player.src=src;
  await player.play();
  return isFinite(player.duration)?player.duration:Math.max(1,text.length*.22);
}

// ---- Cat voice ---------------------------------------------------------------------------------
// Vowel formants for a small cat (roughly a child's vocal tract scaled up): m -> i -> a -> u is "miaow".
const VOWEL={m:[320,1100,2700],i:[480,2900,3900],e:[620,2300,3600],a:[1150,1950,3500],u:[540,1150,3000],r:[460,1350,2600]};
const MEOWS={
  // gain: output level so every call peaks near 0.45 (measured with OfflineAudioContext).
  talk:{d:.62,f0:[600,880,560],path:'miau',at:[0,.16,.5,1],gain:.78},          // plain "miaow"
  ask:{d:.6,f0:[560,680,1000],path:'miea',at:[0,.18,.55,1],gain:.95},          // rising "mew?"
  happy:{d:.34,f0:[760,1080,900],path:'mia',at:[0,.2,1],gain:.97},              // short bright "mya!"
  trill:{d:.44,f0:[640,860,820],path:'mru',at:[0,.25,1],trill:24,gain:3.85},    // rolled "mrrp"
  chirp:{d:.2,f0:[900,1300,1150],path:'ie',at:[0,1],gain:1.87},                 // tiny chirp at a toy
  sleepy:{d:.85,f0:[430,520,360],path:'mau',at:[0,.3,1],soft:true,gain:1.55}    // drowsy "mmrrow", softer
};
let noiseBuffer=null;
function meow(ac,out,t0,kind,pitch=1,volume=1){
  const m=MEOWS[kind]||MEOWS.talk,d=m.d*(1.12-pitch*.12),end=t0+d,nodes=[];
  const node=n=>(nodes.push(n),n);
  const src=node(ac.createOscillator());src.type='sawtooth';
  const [a,b,c]=m.f0.map(f=>f*pitch);
  src.frequency.setValueAtTime(a,t0);
  src.frequency.linearRampToValueAtTime(b,t0+d*.35);
  src.frequency.exponentialRampToValueAtTime(c,end);
  // Vibrato, a little wider as the voice opens.
  const lfo=node(ac.createOscillator()),depth=node(ac.createGain());
  lfo.frequency.value=5.2+Math.random();depth.gain.value=b*.018;
  lfo.connect(depth).connect(src.frequency);
  const mix=node(ac.createGain());mix.gain.value=1;
  // Three formant band-passes glide along the vowel path.
  [[1,7],[.6,9],[.28,11]].forEach(([level,q],k)=>{
    const bp=node(ac.createBiquadFilter());bp.type='bandpass';bp.Q.value=q;
    m.path.split('').forEach((v,i)=>{
      const f=VOWEL[v][k]*(.94+pitch*.06),t=t0+d*m.at[i];
      i?bp.frequency.linearRampToValueAtTime(f,t):bp.frequency.setValueAtTime(f,t);
    });
    const g=node(ac.createGain());g.gain.value=level;
    src.connect(bp).connect(g).connect(mix);
  });
  // A breath of noise on top.
  if(!noiseBuffer||noiseBuffer.sampleRate!==ac.sampleRate){
    noiseBuffer=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);
    const ch=noiseBuffer.getChannelData(0);for(let i=0;i<ch.length;i++)ch[i]=Math.random()*2-1;
  }
  const noise=node(ac.createBufferSource());noise.buffer=noiseBuffer;
  const hp=node(ac.createBiquadFilter());hp.type='highpass';hp.frequency.value=2600;
  const ng=node(ac.createGain());ng.gain.value=m.soft?.09:.05;
  noise.connect(hp).connect(ng).connect(mix);
  // Closed lips at the start ("m"): a low-pass that opens up.
  const lp=node(ac.createBiquadFilter());lp.type='lowpass';lp.Q.value=.7;
  lp.frequency.setValueAtTime(650,t0);lp.frequency.linearRampToValueAtTime(m.soft?2600:5200,t0+d*.22);lp.frequency.linearRampToValueAtTime(m.soft?1800:3200,end);
  const env=node(ac.createGain()),peak=(m.soft?.45:1)*volume;
  env.gain.setValueAtTime(0,t0);
  env.gain.linearRampToValueAtTime(peak*.3,t0+.05);
  env.gain.linearRampToValueAtTime(peak,t0+d*.28);
  env.gain.linearRampToValueAtTime(peak*.72,t0+d*.8);
  env.gain.linearRampToValueAtTime(0,end);
  mix.connect(lp).connect(env);
  let last=env;
  if(m.trill){
    // Rolled "r": amplitude flutter in the middle of the call.
    const flutter=node(ac.createGain()),wob=node(ac.createOscillator()),wd=node(ac.createGain());
    flutter.gain.value=.6;wob.frequency.value=m.trill;wd.gain.value=.4;
    wob.connect(wd).connect(flutter.gain);env.connect(flutter);last=flutter;wob.start(t0);wob.stop(end+.05);
  }
  const level=node(ac.createGain());level.gain.value=m.gain;
  last.connect(level).connect(out);
  for(const s of [src,lfo,noise]){s.start(t0);s.stop(end+.05)}
  src.onended=()=>nodes.forEach(n=>{try{n.disconnect()}catch{}});
  return {level,end};
}
// Meow the line. Picks the call from the action and the sentence, and returns its length in seconds.
function catVoice(text,act='talk'){
  const b=voiceBus();
  if(!b)return 0;
  const ask=/[?？]$/.test(text.trim());
  let seq=act==='paw'?['trill']:act==='tail'||act==='cheek'||act==='fish'?['happy']:act==='ear'||ask?['ask']
    :act==='sleep'?['sleepy']:act==='play'?['chirp','trill']:act==='bell'?['happy','chirp']:['talk'];
  if(seq.length===1&&act==='talk'&&text.length>16)seq=['talk',ask?'ask':Math.random()<.5?'happy':'trill'];
  const pitch=.95+Math.random()*.12;
  let t=.06;
  for(const k of seq){
    const clips=meowBuffers[k],p=pitch*(1+(Math.random()-.5)*.06);
    const call=clips&&clips.length?sample(clips[Math.floor(Math.random()*clips.length)],b,ctx.currentTime+t,p):meow(ctx,b,ctx.currentTime+t,k,p);
    liveMeows.push(call.level);
    t=call.end-ctx.currentTime+.1;
  }
  return t;
}

// Play a recorded meow, slightly re-pitched each time so repeats do not sound identical.
function sample(buffer,out,t0,pitch){
  const src=ctx.createBufferSource(),level=ctx.createGain();
  src.buffer=buffer;src.playbackRate.value=pitch;level.gain.value=1;
  src.connect(level).connect(out);src.start(t0);
  src.onended=()=>{try{level.disconnect()}catch{}};
  return {level,end:t0+buffer.duration/pitch};
}

function stopVoice(){
  if(player&&!player.paused)player.pause();
  for(const g of liveMeows){try{g.gain.setTargetAtTime(0,ctx.currentTime,.02);setTimeout(()=>{try{g.disconnect()}catch{}},120)}catch{}}
  liveMeows=[];
}

'use strict';
// Phone fitting: the real visible height (browser bars, on-screen keyboard, fullscreen), fullscreen on demand,
// a "turn the phone upright" notice in landscape, and WeChat's font scaling. Runs in <head> so the first layout is right.
const screenFit=(()=>{
  const root=document.documentElement,vv=window.visualViewport,ua=navigator.userAgent;
  const ios=/iP(hone|od|ad)/.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  const wechat=/MicroMessenger/i.test(ua);
  const coarse=matchMedia('(pointer:coarse)').matches;
  const phone=coarse&&Math.min(screen.width,screen.height)<=540;
  const standalone=matchMedia('(display-mode:standalone),(display-mode:fullscreen)').matches||navigator.standalone===true;
  const canFull=!!(root.requestFullscreen||root.webkitRequestFullscreen)&&(document.fullscreenEnabled??document.webkitFullscreenEnabled??true);
  const fullElement=()=>document.fullscreenElement||document.webkitFullscreenElement;
  const typing=()=>document.activeElement?.tagName==='INPUT';
  root.classList.toggle('phone',phone);

  function fit(){
    // visualViewport shrinks when the keyboard opens; innerHeight does not on iOS or recent Android Chrome.
    root.style.setProperty('--app-h',Math.round(vv?vv.height:innerHeight)+'px');
    // iOS pans the page up to show the input; follow it so the layout stays glued to what is visible.
    root.style.setProperty('--app-top',(vv&&typing()?Math.max(0,Math.round(vv.offsetTop)):0)+'px');
    root.classList.toggle('turn',phone&&innerWidth>innerHeight*1.15&&!typing());
  }
  fit();
  vv?.addEventListener('resize',fit);vv?.addEventListener('scroll',fit);
  addEventListener('resize',fit);
  // The window size settles a moment after rotation, especially on iOS.
  addEventListener('orientationchange',()=>{fit();setTimeout(fit,300)});
  addEventListener('focusin',fit);
  addEventListener('focusout',()=>setTimeout(()=>{if(!typing()){scrollTo(0,0);fit()}},120));

  // WeChat on Android scales page text with its own font setting and breaks the layout: keep it at 100%.
  if(wechat){
    const keep=()=>{
      const bridge=window.WeixinJSBridge;if(!bridge)return;
      bridge.invoke('setFontSizeCallback',{fontSize:0});
      bridge.on('menu:setfont',()=>bridge.invoke('setFontSizeCallback',{fontSize:0}));
    };
    if(window.WeixinJSBridge)keep();else document.addEventListener('WeixinJSBridgeReady',keep);
  }

  // Fullscreen must start from a tap. Android browsers and WeChat on Android support it; iPhone does not,
  // so there the button explains "Add to Home Screen", which opens without browser bars.
  async function enter(){
    try{
      await (root.requestFullscreen?root.requestFullscreen({navigationUI:'hide'}):root.webkitRequestFullscreen());
      try{await screen.orientation?.lock?.('portrait')}catch{}
      return true;
    }catch{return false}
  }
  function leave(){(document.exitFullscreen||document.webkitExitFullscreen)?.call(document)}
  function explain(){
    const say=typeof toast==='function'?toast:alert;
    say(ios?(wechat?'iPhone 微信里网页不能全屏。点右上角「···」→「在 Safari 中打开」，再添加到主屏幕。'
      :'iPhone 的网页不能全屏。点 Safari 的分享按钮 →「添加到主屏幕」，从桌面打开就没有地址栏了。')
      :'这个浏览器不支持全屏。',4600);
  }
  function toggle(){
    if(fullElement())leave();
    else if(canFull)enter().then(ok=>ok||explain());
    else explain();
  }
  // Enter fullscreen with the first tap on a phone, once per visit, unless turned off in settings.
  let tried=false;
  function firstTap(e){
    if(tried||!phone||!canFull||standalone||fullElement()||e.target.closest?.('input,#full'))return;
    // app.js declares data with const, so it is reachable by name but not as window.data.
    if(typeof data==='object'&&data.full===false)return;
    tried=true;enter();
  }
  addEventListener('pointerup',firstTap,true);

  function setup(){
    const button=document.getElementById('full');if(!button)return;
    button.hidden=standalone||!(canFull||ios);
    const sync=()=>{
      const on=!!fullElement();
      button.setAttribute('aria-label',on?'退出全屏':'全屏');
      if(typeof svg==='function')button.querySelector('i').innerHTML=svg(on?'shrink':'expand');
      fit();
    };
    button.onclick=toggle;
    document.addEventListener('fullscreenchange',sync);document.addEventListener('webkitfullscreenchange',sync);
    sync();
  }
  document.addEventListener('DOMContentLoaded',setup);
  return {canFull,phone,standalone,toggle,fit};
})();

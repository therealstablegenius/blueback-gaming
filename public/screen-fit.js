/* Blueback screen fit.
   Phones keep their own layout. On a PC or a large monitor, each element marked
   data-fit is zoomed so the play area fills the screen instead of a narrow strip.
     data-fit             zoom this element
     data-fit-when="sel"  only while document.querySelector(sel) matches
     data-fit-end="sel"   fit from the element's top to this child's bottom (default: whole element)
     data-fit-reserve-w   px of screen width kept for a side column
     data-fit-max="2.4"   largest zoom (default 2.4); smallest is 0.6
   Adds class bb-wide to <html> on large screens so page CSS can widen layouts. */
(function(){
  if(window.BBFit)return;
  var mq=window.matchMedia('(min-width:900px) and (min-height:560px)');
  var PAD=14,last='';
  function active(el){
    var when=el.getAttribute('data-fit-when');
    if(when){try{if(!document.querySelector(when))return false}catch(e){return false}}
    return el.getClientRects().length>0;
  }
  function measure(el){
    var sel=el.getAttribute('data-fit-end'),end=(sel&&el.querySelector(sel))||el;
    var r=el.getBoundingClientRect(),e=end.getBoundingClientRect();
    return {w:r.width,h:e.bottom-r.top,top:r.top+window.scrollY};
  }
  function fitOne(el){
    el.style.zoom='';
    if(!mq.matches||!active(el))return;
    var m=measure(el);if(!m.w||!m.h)return;
    var top=Math.min(m.top,window.innerHeight*0.2);
    var availH=window.innerHeight-top-PAD*2;
    var availW=document.documentElement.clientWidth-PAD*2-(parseFloat(el.getAttribute('data-fit-reserve-w'))||0);
    var max=parseFloat(el.getAttribute('data-fit-max'))||2.4,s=1;
    // A few passes: viewport units inside the element can change with zoom.
    for(var i=0;i<4;i++){
      var k=Math.min(availW/m.w,availH/m.h);
      if(Math.abs(k-1)<0.015)break;
      s=Math.max(0.6,Math.min(max,s*k));
      el.style.zoom=String(Math.round(s*1000)/1000);
      m=measure(el);if(!m.w||!m.h)break;
    }
    if(Math.abs(s-1)<0.02)el.style.zoom='';
  }
  function run(){
    document.documentElement.classList.toggle('bb-wide',mq.matches);
    var els=document.querySelectorAll('[data-fit]');
    for(var i=0;i<els.length;i++)fitOne(els[i]);
  }
  // Refit only when the screen or the visible view changes, never during play.
  function signature(){
    var s=window.innerWidth+'x'+window.innerHeight+'|'+location.hash+'|'+(document.body?document.body.className+document.body.getAttribute('data-room')+document.body.getAttribute('data-view'):'');
    var els=document.querySelectorAll('[data-fit]');
    for(var i=0;i<els.length;i++)s+='|'+(active(els[i])?1:0);
    return s;
  }
  function check(){var s=signature();if(s!==last){last=s;run()}}
  var timer;function soon(){clearTimeout(timer);timer=setTimeout(check,80)}
  window.addEventListener('resize',soon);
  window.addEventListener('hashchange',soon);
  window.addEventListener('load',function(){last='';soon()});
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(function(){last='';soon()});
  setInterval(check,600);
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',check);else check();
  window.BBFit={refit:function(){last='';check()}};
})();

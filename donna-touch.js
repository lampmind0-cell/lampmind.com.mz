// Fixed-size, viewport-bounded Donna positioning; no changes to the conversation engine.
(function(){
 'use strict';
 const KEY='lampmind_donna_positions_v1',fab=document.getElementById('donna-fab'),panel=document.getElementById('donna-panel');
 if(!fab||!panel)return;
 const head=panel.querySelector('.donna-grip');if(!head)return;
 const els=[['fab',fab],['panel',panel]],positions=new Map();
 const clamp=(v,lo,hi)=>Math.min(Math.max(v,lo),Math.max(lo,hi));
 function read(){try{const p=JSON.parse(localStorage.getItem(KEY)||'{}');return p&&typeof p==='object'&&!Array.isArray(p)?p:{}}catch{return {}}}
 function safeArea(){
   const s=getComputedStyle(document.documentElement);
   const n=k=>Number.parseFloat(s.getPropertyValue(k))||0;
   return {left:Math.max(8,n('--lm-safe-left')+8),right:Math.max(8,n('--lm-safe-right')+8),top:Math.max(8,n('--lm-safe-top')+8),bottom:Math.max(8,n('--lm-safe-bottom')+8)};
 }
 function bounds(){
   const v=window.visualViewport,a=safeArea(),bar=document.querySelector('.bottom');
   const w=v?.width||innerWidth,h=v?.height||innerHeight,ox=v?.offsetLeft||0,oy=v?.offsetTop||0;
   const nav=bar?.getBoundingClientRect().height||0;return {x:ox+a.left,y:oy+a.top,right:ox+w-a.right,bottom:oy+h-a.bottom-nav};
 }
 function updateViewport(){const v=window.visualViewport,bar=document.querySelector('.bottom');document.documentElement.style.setProperty('--lm-nav-clearance',(bar?.getBoundingClientRect().height||0)+'px');document.documentElement.style.setProperty('--lm-viewport-width',(v?.width||innerWidth)+'px');document.documentElement.style.setProperty('--lm-viewport-height',(v?.height||innerHeight)+'px');document.documentElement.classList.toggle('lm-compact-viewport',(v?.height||innerHeight)<480);}
 function visible(el){return el.getClientRects().length>0}
 function place(el,x,y){
   if(!Number.isFinite(x)||!Number.isFinite(y)||!visible(el))return false;
   const r=el.getBoundingClientRect(),b=bounds();
   el.style.setProperty('--donna-x',clamp(x,b.x,b.right-r.width)+'px');
   el.style.setProperty('--donna-y',clamp(y,b.y,b.bottom-r.height)+'px');
   if(!el.classList.contains('donna-positioned'))el.classList.add('donna-positioned');
   return true;
 }
 function remember(k,el){const r=el.getBoundingClientRect();const p={x:r.left,y:r.top};positions.set(k,p);try{const all=read();all[k]=p;localStorage.setItem(KEY,JSON.stringify(all))}catch{}}
 const saved=read();
 for(const [k] of els){const pos=saved[k];if(pos&&Number.isFinite(pos.x)&&Number.isFinite(pos.y))positions.set(k,{x:pos.x,y:pos.y})}
 function reflow(){updateViewport();for(const [k,el] of els){if(!visible(el))continue;const pos=positions.get(k);if(pos){place(el,pos.x,pos.y);continue;}if(el.classList.contains('donna-positioned')||k==='panel'){const r=el.getBoundingClientRect();place(el,r.left,r.top);}}}
 // Hidden panel has no measurable dimensions. Position it only when actually open.
 let wasOpen=panel.classList.contains('open');const observer=new MutationObserver(()=>{const open=panel.classList.contains('open');if(open&&!wasOpen)reflow();wasOpen=open});
 observer.observe(panel,{attributes:true,attributeFilter:['class']});
 let resizeFrame=0;
 function schedule(){cancelAnimationFrame(resizeFrame);resizeFrame=requestAnimationFrame(reflow)}
 addEventListener('load',schedule,{once:true});
 addEventListener('resize',schedule,{passive:true});
 addEventListener('orientationchange',schedule,{passive:true});
 window.visualViewport?.addEventListener('resize',schedule,{passive:true});
 addEventListener('resize',schedule,{passive:true});
 window.visualViewport?.addEventListener('scroll',schedule,{passive:true});
 function attach(el,handle,k){
   let drag=null,suppressClick=false;
   const interact='button,input,textarea,select,a,[contenteditable=true]';
   handle.addEventListener('pointerdown',e=>{
     if(!e.isPrimary||e.button!==0||drag)return;
     suppressClick=false;
     if(handle!==fab&&e.target.closest(interact))return;
     const r=el.getBoundingClientRect();
     drag={id:e.pointerId,x:e.clientX,y:e.clientY,left:r.left,top:r.top,moved:false};
     try{handle.setPointerCapture(e.pointerId)}catch{}
   });
   handle.addEventListener('pointermove',e=>{
     if(!drag||e.pointerId!==drag.id)return;
     const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
     if(!drag.moved&&Math.hypot(dx,dy)<8)return;
     drag.moved=true;el.classList.add('donna-dragging');
     if(e.cancelable)e.preventDefault();
     place(el,drag.left+dx,drag.top+dy);
   },{passive:false});
   function end(e){
     if(!drag||e.pointerId!==drag.id)return;
     const old=drag;drag=null;el.classList.remove('donna-dragging');
     if(old.moved){remember(k,el);suppressClick=e.type==='pointerup';}
     else if(handle===fab&&e.type==='pointerup'&&(e.pointerType==='touch'||e.pointerType==='pen')){
       // Some mobile browsers omit a compatibility click after pointer capture.
       // Activate one time on a true tap, then consume any native follow-up click.
       suppressClick=true;fab.click();
     }
     try{if(handle.hasPointerCapture(e.pointerId))handle.releasePointerCapture(e.pointerId)}catch{}
   }
   for(const evt of ['pointerup','pointercancel','lostpointercapture'])handle.addEventListener(evt,end);
   // A new pointerdown resets suppression; keyboard activation (detail 0) must remain usable.
   handle.addEventListener('click',e=>{if(suppressClick&&e.detail!==0){e.stopImmediatePropagation();e.preventDefault();suppressClick=false}},true);
   handle.addEventListener('dragstart',e=>e.preventDefault());
   handle.addEventListener('contextmenu',e=>{if(drag)e.preventDefault()});
   if(handle!==fab){handle.tabIndex=0;handle.setAttribute('aria-label','Mover janela da Donna com as teclas de seta')}
   handle.addEventListener('keydown',e=>{
     if(e.target!==handle||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
     e.preventDefault();const r=el.getBoundingClientRect(),step=e.shiftKey?50:16;
     place(el,r.left+(e.key==='ArrowRight'?step:e.key==='ArrowLeft'?-step:0),r.top+(e.key==='ArrowDown'?step:e.key==='ArrowUp'?-step:0));remember(k,el);
   });
 }
 attach(fab,fab,'fab');attach(panel,head,'panel');
 // Keep close reachable even on mobile browsers that suppress the compatibility click
 // immediately after a captured drag. The close button itself is not a drag handle.
 const close=panel.querySelector('#donna-close');
 if(close){let tap=null,skip=false;
   close.addEventListener('pointerdown',e=>{skip=false;tap=e.isPrimary&&e.button===0&&(e.pointerType==='touch'||e.pointerType==='pen')?{id:e.pointerId,x:e.clientX,y:e.clientY}:null});
   close.addEventListener('pointercancel',()=>{tap=null});
   close.addEventListener('pointerup',e=>{const t=tap;tap=null;if(!t||t.id!==e.pointerId||Math.hypot(e.clientX-t.x,e.clientY-t.y)>=8)return;const r=close.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)return;skip=true;close.click()});
   close.addEventListener('click',e=>{if(skip&&e.detail!==0){skip=false;e.preventDefault();e.stopImmediatePropagation()}},true);
 }
 fab.title='Arrasta para mover a Donna; toca para abrir. Também podes usar as teclas de seta.';
 head.title='Arrasta esta barra para mover a janela';
 reflow();
})();

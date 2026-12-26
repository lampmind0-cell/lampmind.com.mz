// Fixed-size, viewport-bounded Donna positioning; no changes to the conversation engine.
(function(){
 'use strict';
 const fab=document.getElementById('donna-fab'),panel=document.getElementById('donna-panel'),root=document.getElementById('donna-root');
 if(!fab||!panel)return;
 const head=panel.querySelector('.donna-grip');if(!head)return;
 const els=[['fab',fab],['panel',panel]],positions=new Map();
 const clamp=(v,lo,hi)=>Math.min(Math.max(v,lo),Math.max(lo,hi));
 function safeArea(){
   const s=getComputedStyle(document.documentElement);
   const n=k=>Number.parseFloat(s.getPropertyValue(k))||0;
   return {left:Math.max(8,n('--lm-safe-left')+8),right:Math.max(8,n('--lm-safe-right')+8),top:Math.max(8,n('--lm-safe-top')+8),bottom:Math.max(8,n('--lm-safe-bottom')+8)};
 }
 // Coordinates stored in screen-relative CSS pixels at pinch scale 1.
 // The document still zooms normally; only Donna is inverse-scaled.
 function viewport(){
   const v=window.visualViewport,scale=Math.max(1,v?.scale||1),bar=document.querySelector('.bottom,.reader-toolbar');
   return {scale,x:v?.offsetLeft||0,y:v?.offsetTop||0,w:(v?.width||innerWidth)*scale,h:(v?.height||innerHeight)*scale,nav:bar?.getBoundingClientRect().height||0};
 }
 function bounds(v=viewport()){const a=safeArea();return {x:a.left,y:a.top,right:v.w-a.right,bottom:v.h-a.bottom-v.nav}}
 function positionBounds(v,el){
   const b=bounds(v);
   if(el!==fab||v.scale!==1||!document.body.classList.contains('lm-design-workbench')||getComputedStyle(document.body).getPropertyValue('--lm-service-dock-active').trim()!=='1')return b;
   const dockTop=(document.body.getBoundingClientRect().bottom-v.y)*v.scale;
   return {...b,y:clamp(dockTop,b.y,b.bottom-el.offsetHeight)};
 }
 function updateViewport(){const v=viewport(),r=document.documentElement;
   // Preserve existing layout variables for the rest of the site.
   r.style.setProperty('--lm-nav-clearance',v.nav+'px');r.style.setProperty('--lm-viewport-width',v.w/v.scale+'px');r.style.setProperty('--lm-viewport-height',v.h/v.scale+'px');
   r.style.setProperty('--lm-donna-width',v.w+'px');r.style.setProperty('--lm-donna-height',v.h+'px');r.style.setProperty('--lm-donna-inverse-scale',String(1/v.scale));
   r.classList.toggle('lm-compact-viewport',v.h<480);
 }
 function visible(el){return el.getClientRects().length>0}
 function physical(el,v=viewport()){const r=el.getBoundingClientRect();return {x:(r.left-v.x)*v.scale,y:(r.top-v.y)*v.scale,w:r.width*v.scale,h:r.height*v.scale}}
 function place(el,x,y){
   if(!Number.isFinite(x)||!Number.isFinite(y)||!visible(el))return false;
   const v=viewport(),r={w:el.offsetWidth,h:el.offsetHeight},b=positionBounds(v,el);
   el.style.setProperty('--donna-x',(v.x+clamp(x,b.x,b.right-r.w)/v.scale)+'px');
   el.style.setProperty('--donna-y',(v.y+clamp(y,b.y,b.bottom-r.h)/v.scale)+'px');
   if(!el.classList.contains('donna-positioned'))el.classList.add('donna-positioned');
   return true;
 }
 // A fresh document always starts anchored bottom-right. Intentional moves survive navigation
 // inside this document, but not another visit or reload; ignore old persisted positions.
 function remember(k,el){const r=physical(el);positions.set(k,{x:r.x,y:r.y})}
 function defaultPosition(k,el){const v=viewport(),r={w:el.offsetWidth,h:el.offsetHeight},b=positionBounds(v,el);return {x:b.right-r.w-4,y:b.bottom-r.h-(k==='panel'?62:12)}}
 let observedNav=null,navObserver=null;
 function reflow(){updateViewport();const nav=document.querySelector('.bottom,.reader-toolbar');if(nav!==observedNav){navObserver?.disconnect();observedNav=nav;if(nav&&'ResizeObserver' in window){navObserver=new ResizeObserver(schedule);navObserver.observe(nav)}}for(const [k,el] of els){if(!visible(el))continue;const pos=positions.get(k)||defaultPosition(k,el);place(el,pos.x,pos.y)}}
 // Hidden panel has no measurable dimensions. Position it only when actually open.
 let wasOpen=panel.classList.contains('open');const observer=new MutationObserver(()=>{const open=panel.classList.contains('open');if(open&&!wasOpen)reflow();wasOpen=open});
 observer.observe(panel,{attributes:true,attributeFilter:['class']});
 let resizeFrame=0;
 function schedule(){cancelAnimationFrame(resizeFrame);resizeFrame=requestAnimationFrame(reflow)}
 addEventListener('load',schedule,{once:true});
 addEventListener('resize',schedule,{passive:true});
 addEventListener('orientationchange',schedule,{passive:true});
 window.visualViewport?.addEventListener('resize',schedule,{passive:true});
 window.visualViewport?.addEventListener('scroll',schedule,{passive:true});
 window.addEventListener('lampmind:route',schedule);
 document.fonts?.ready.then(schedule).catch(()=>{});
 if(root)new MutationObserver(()=>{if(root.classList.contains('donna-disabled')){if(panel.classList.contains('open'))panel.querySelector('#donna-close')?.click();positions.clear()}else schedule()}).observe(root,{attributes:true,attributeFilter:['class']});
 function attach(el,handle,k){
   let drag=null,suppressClick=false;
   const interact='button,input,textarea,select,a,[contenteditable=true]';
   handle.addEventListener('pointerdown',e=>{
     if(!e.isPrimary||e.button!==0||drag)return;
     suppressClick=false;
     if(handle!==fab&&e.target.closest(interact))return;
     const v=viewport(),r=physical(el,v);
     drag={id:e.pointerId,x:e.clientX,y:e.clientY,left:r.x,top:r.y,scale:v.scale,moved:false};
     try{handle.setPointerCapture(e.pointerId)}catch{}
   });
   handle.addEventListener('pointermove',e=>{
     if(!drag||e.pointerId!==drag.id)return;
     const dx=(e.clientX-drag.x)*drag.scale,dy=(e.clientY-drag.y)*drag.scale;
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
     e.preventDefault();const r=physical(el),step=e.shiftKey?50:16;
     place(el,r.x+(e.key==='ArrowRight'?step:e.key==='ArrowLeft'?-step:0),r.y+(e.key==='ArrowDown'?step:e.key==='ArrowUp'?-step:0));remember(k,el);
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

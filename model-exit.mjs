// Local navigation guard; no history manipulation, no network, no persistent data.
export function bindModelExit(shouldWarn,message='Tens alterações não guardadas. Voltar sem guardar?'){
 if(typeof document==='undefined')return;
 for(const link of document.querySelectorAll('a[data-model-exit]'))link.addEventListener('click',event=>{
  if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
  let warn=true;try{warn=!!shouldWarn()}catch{}
  if(warn&&!window.confirm(message))event.preventDefault();
 });
}

if(typeof document!=='undefined'){
 const header=document.querySelector('.lm-model-exit-header');
 if(header){
  const measure=()=>document.documentElement.style.setProperty('--lm-model-exit-height',Math.ceil(header.getBoundingClientRect().height)+'px');
  measure();if(typeof ResizeObserver==='function')new ResizeObserver(measure).observe(header);
 }
}

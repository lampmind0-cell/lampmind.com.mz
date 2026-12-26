// Install only from the official root. No checkout, auth or private storage.
let deferred=null,queued=false;
const installed=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const home=()=>location.hash===''||location.hash==='#inicio';
const labels={pt:'Instalar LampMind',en:'Install LampMind',fr:'Installer LampMind',es:'Instalar LampMind'};
function syncInstall(){
 const anchor=document.querySelector('#lm-main-content .lm-home-journey .lm-journey-grid'),old=document.getElementById('lm-pwa-install');
 if(!deferred||installed()||!home()||!anchor){old?.remove();return}
 const lang=window.lmLocale?.current()?.language||document.documentElement.lang.split('-')[0],label=labels[lang]||labels.pt;
 if(old){if(old.textContent!==label)old.textContent=label;return}
 const button=document.createElement('button');button.type='button';button.id='lm-pwa-install';button.className='lm-pwa-install';button.textContent=label;
 button.addEventListener('click',async()=>{const prompt=deferred;if(!prompt)return;deferred=null;syncInstall();try{await prompt.prompt();await prompt.userChoice}catch{}});
 anchor.insertAdjacentElement('afterend',button);
}
function schedule(){if(!queued){queued=true;queueMicrotask(()=>{queued=false;syncInstall()})}}
window.addEventListener('beforeinstallprompt',event=>{if(installed())return;event.preventDefault();deferred=event;schedule()});
window.addEventListener('appinstalled',()=>{deferred=null;schedule()});
window.addEventListener('lampmind:route',schedule);
window.addEventListener('lampmind:locale-change',schedule);
matchMedia('(display-mode: standalone)').addEventListener?.('change',schedule);
new MutationObserver(schedule).observe(document.body,{childList:true,subtree:true});
function register(){if(window.isSecureContext&&'serviceWorker' in navigator&&['/','/index.html'].includes(location.pathname))navigator.serviceWorker.register('/lampmind-sw.js',{scope:'/',updateViaCache:'none'}).catch(()=>{});}
if(document.readyState==='complete')register();else window.addEventListener('load',register,{once:true});
schedule();

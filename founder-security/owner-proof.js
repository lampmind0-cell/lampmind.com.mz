"use strict";
(()=>{
// Run inside existing founder page ONLY, after fresh server capability. No storage or auth token crossing origin.
const own='https://lampmind.pages.dev',proof='https://lampmind-service-proof.pages.dev';
const uuid=x=>typeof x==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(x);
function openServiceProof({sitekey,requestKey}){
 if(location.origin!==own||!uuid(requestKey)||typeof sitekey!=='string'||!/^[A-Za-z0-9_-]{10,100}$/.test(sitekey))return Promise.reject(Error('Verificação indisponível.'));
 const nonce=Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('');
 const popup=window.open(proof+'/','_blank','popup,width=448,height=560');if(!popup)return Promise.reject(Error('O navegador bloqueou a janela. Permite apenas esta janela e volta a tentar.'));
 return new Promise((resolve,reject)=>{let finished=false,ready=false,timer,watch,port=null;
  function end(ok,value){if(finished)return;finished=true;removeEventListener('message',receive);clearTimeout(timer);clearInterval(watch);if(port)port.close();try{popup.close()}catch{};ok?resolve(value):reject(Error(value));}
  function result(event){const d=event.data;if(!ready||finished||!d||d.type!=='lm-service-proof-result'||d.nonce!==nonce||d.request_key!==requestKey)return;
   if(d.state==='completed'&&typeof d.token==='string'&&d.token.length>0&&d.token.length<=2048&&Object.keys(d).sort().join(',')==='nonce,request_key,state,token,type'){end(true,d.token)}else if(['cancelled','expired','error'].includes(d.state)&&Object.keys(d).sort().join(',')==='nonce,request_key,state,type'){end(false,'Verificação não concluída. Volta a tentar.')}
  }
  function receive(event){if(event.origin!==proof||event.source!==popup||finished||ready)return;const d=event.data;if(!d||typeof d!=='object')return;
   if(d.type==='lm-service-proof-ready'&&Object.keys(d).length===1){ready=true;const ch=new MessageChannel();port=ch.port1;port.onmessage=result;popup.postMessage({type:'lm-service-proof-init',nonce,request_key:requestKey,sitekey},proof,[ch.port2]);removeEventListener('message',receive);}
  }
  addEventListener('message',receive);timer=setTimeout(()=>end(false,'Verificação expirou. Volta a tentar.'),120000);watch=setInterval(()=>{if(popup.closed)end(false,'Janela de verificação fechada.')},400);
 });
}

window.lmOwnerPilotHuman={challenge:openServiceProof};
})();

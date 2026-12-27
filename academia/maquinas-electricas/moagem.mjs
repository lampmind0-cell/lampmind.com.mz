const texts=["Hoje vais descobrir para onde vai a potência que um motor recebe. Imagina uma moagem de milho em Tete.", "O motor recebe mil e quinhentos watts. Se o rendimento for de oitenta por cento, que parte chega ao veio que faz girar a máquina?", "Multiplica mil e quinhentos por oitenta e divide por cem. Chegam ao veio mil e duzentos watts.", "Agora subtrai. Mil e quinhentos menos mil e duzentos dá trezentos watts de perdas. Uma parte aquece o motor.", "Vamos mudar só o rendimento. Se baixar para sessenta por cento, as perdas aumentam ou diminuem?", "Chegam ao veio novecentos watts. As perdas sobem para seiscentos watts. Confere na actividade abaixo e experimenta outro rendimento."]
const $=id=>document.getElementById(id)
const phases=['1 500 W · Entrada','80% · Quanto chega ao veio?','1 500 × 0,8 = 1 200 W','1 500 − 1 200 = 300 W','60% · E agora?','900 W úteis + 600 W de perdas']
const synth=window.speechSynthesis
let i=0,playing=false,voice=null,choice=null,utterance=null,token=0,timer
function draw(){
 $('phase').textContent=phases[i]
 $('shaft').parentElement.hidden=i<2
 $('shaft').parentElement.nextElementSibling.hidden=i<2
 $('shaft').style.width=[0,0,80,80,80,60][i]+'%'
 $('caption').textContent=texts[i]
 $('listen').textContent=playing?'Parar voz':'Ouvir esta parte'
 $('listen').disabled=!voice
 $('previous').disabled=i===0
 $('forward').textContent=i===5?'Experimentar':'Seguinte'
}
function pause(){
 token++;clearTimeout(timer);playing=false
 if(utterance){utterance=null;synth?.cancel()}draw()
}
function voices(){
 const list=(synth?.getVoices()||[]).filter(v=>v.localService===true&&/^pt(-|$)/i.test(v.lang))
 const male=list.find(v=>/^pt-(MZ|PT)$/i.test(v.lang)&&/\b(Duarte|António|Antonio|João|Joao|Manuel)\b/i.test(v.name))
 if(choice===null&&male)choice=male.voiceURI
 voice=list.find(v=>v.voiceURI===choice)||null
 $('localvoice').replaceChildren(new Option('Leitura sem voz',''),...list.map(v=>new Option(v.name+' · '+v.lang,v.voiceURI)))
 $('localvoice').value=voice?.voiceURI||''
 $('localvoice').onchange=()=>{pause();choice=$('localvoice').value;voices()}
 $('track').textContent=voice?'Voz do dispositivo · '+voice.lang:'Leitura por texto · usa Seguinte ou escolhe uma voz local disponível'
 draw()
}
function play(){
 if(!voice||!window.SpeechSynthesisUtterance)return
 pause();playing=true;draw();const id=token
 const u=utterance=new SpeechSynthesisUtterance(texts[i])
 u.lang=voice.lang;u.voice=voice;u.rate=.95
 u.onend=()=>{if(token!==id||utterance!==u)return;utterance=null;playing=false;draw()}
 u.onerror=()=>{if(token!==id||utterance!==u)return;pause();$('track').textContent='Voz indisponível · continua pelo texto.'}
 timer=setTimeout(()=>{if(token===id&&utterance===u){pause();$('track').textContent='Voz interrompida · continua pelo texto.'}},45000)
 try{synth.speak(u)}catch{u.onerror()}
}
$('listen').onclick=()=>playing?pause():play()
function step(n){pause();i=n;draw()}
$('previous').onclick=()=>step(i-1)
$('forward').onclick=()=>{if(i<5)step(i+1);else{pause();$('power').focus()}}
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
addEventListener('pagehide',pause)
voices();synth?.addEventListener('voiceschanged',voices)
if('serviceWorker' in navigator&&location.pathname==='/academia/maquinas-electricas/intro'){
 navigator.serviceWorker.register('./aula-sw.js',{scope:'./',updateViaCache:'none'}).catch(()=>{})
}

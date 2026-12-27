import {segments,spoken} from './voice.mjs'
import {active as courses} from './market.mjs'
const scripts=[
 [
 ['Repara na fonte de 12 volts. É ela que mantém a tensão neste circuito.','Segue o caminho da corrente até ao resistor. Ele oferece oposição à passagem da corrente.','Lê comigo. A tensão é igual à resistência vezes a corrente.'],
 ['Queremos encontrar a corrente. Vamos dividir a tensão pela resistência.','Substituímos a tensão por 12 volts e a resistência por 4 ohms.','Doze a dividir por quatro dá três amperes. Confere comigo. Quatro vezes três dá doze.'],
 ['Mantém os 12 volts e observa o valor da resistência.','Se passarmos de 3 para 6 ohms, a corrente baixa de 4 para 2 amperes.','Experimenta o comando para comparar outros valores. Ao dobro da resistência corresponde metade da corrente.'],
 ['Agora é a tua vez. Temos 12 volts e 6 ohms.','Qual é a corrente? Divide a tensão pela resistência e escolhe a resposta no quadro.']
 ],[
 ['Segue o fio. A corrente passa primeiro por um resistor e depois pelo outro.','Só existe um caminho. Por isso, a corrente é a mesma nos dois resistores.','Somamos as resistências. Três mais seis dá nove ohms.'],
 ['Agora há dois caminhos entre os mesmos dois pontos. A tensão é igual nos dois ramos.','Para dois resistores em paralelo, divide o produto pela soma. Três vezes seis dá dezoito.','A soma é nove. Dezoito a dividir por nove dá dois ohms. É menos do que três, como esperávamos.'],
 ['Vamos comparar os mesmos dois resistores, de três e seis ohms.','Em série obtemos nove ohms. Em paralelo, os dois caminhos reduzem o equivalente para dois ohms.','Alterna entre Série e Paralelo no quadro. Repara como muda o caminho da corrente.'],
 ['Desta vez os dois resistores têm seis ohms e estão em paralelo.','Qual é o valor equivalente? Pensa no produto dividido pela soma e escolhe no quadro.']
 ]]
const lessons=new Map(Object.entries({"mercado": [["Já te aconteceu perguntar o preço de vários produtos e receber uma mensagem de cada vez?", "Pensa agora em quem responde. Se a loja repetir os preços o dia inteiro, que solução lhe pouparia tempo?", "Uma lista fácil de partilhar. É aqui que começa o mercado digital. Hoje vais calcular quanto sobra depois de prestar esse serviço.", "A loja é o teu cliente. Antes de começar, combinem o preço, o prazo e a forma de pagamento.", "No fim, entregas o que combinaram. Vamos ver quanto custaria preparar essa lista?"], ["Imagina que entras numa mercearia em Tete. O dono diz que passa a manhã a repetir os preços.", "Propões organizar vinte produtos num catálogo. Se a loja aceitar, vai pagar quinhentos meticais.", "Agora pensa comigo. Se gastares cem meticais para fazer o catálogo, quanto sobra?", "Quinhentos menos cem dá quatrocentos meticais. É a margem bruta. Ainda pode haver outras despesas."], ["Soma os custos necessários para este trabalho. Sessenta mais quarenta dá cem meticais.", "Experimenta alterar o custo. O que acontece à margem se o custo ultrapassar o preço?"], ["Distingue quem contrata, a dificuldade que sente e a solução que propões.", "Usa o preço de quinhentos meticais e o custo directo de cem. Indica a margem bruta."]], "procura": [["Hoje vais distinguir uma ideia de uma prova. Imagina que vês muita gente a pedir preços no mercado de Tete. Será que pagariam por um catálogo?", "Talvez. Mas pedir preços não é encomendar um catálogo. Compara o que viste com o que a loja já faz.", "Antes de perguntar, pede autorização. Se a pessoa não quiser conversar, respeita a decisão."], ["Antes de propor o catálogo, pede licença para conversar. Pergunta: quando foi a última vez que lhe pediram os preços?", "Escuta primeiro. Como respondeu nesse dia? Talvez já tenha uma lista que funciona bem.", "Quanto tempo demorou? A resposta ajuda a perceber o problema. Ainda não prova que alguém vai pagar."], ["Define um público e uma dificuldade observada. Por exemplo, mercearias que repetem preços.", "Propõe um benefício verificável.", "Um catálogo para partilhar a lista de uma só vez.", "Quinhentos meticais é uma hipótese de preço."], ["Uma loja quer enviar uma lista estável. Outra muda os preços todos os dias.", "Escolhe uma das ofertas para o cenário indicado e justifica com o que observaste. Não contactes ninguém."]], "modelos": [["Imagina três pessoas com a mesma ideia. A primeira faz um catálogo para cada loja. Vende o seu trabalho.", "A segunda ensina as lojas a criar catálogos. Escreve um guia e pode vender várias cópias.", "A terceira recomenda uma ferramenta. Pode receber uma comissão por venda elegível. Qual destes caminhos escolherias?"], ["A loja quer receber o catálogo pronto. Se fores tu a fazê-lo, estás a prestar um serviço.", "E se o dono preferir aprender? Podes preparar um guia que ele consiga seguir sozinho.", "Também podes recomendar uma ferramenta. Explica se recebes comissão. Só uma venda elegível pode dar direito a essa comissão."], ["Imagina que tens duas horas e sabes organizar preços.", "Um catálogo pequeno pode caber nesse tempo se limitares as revisões.", "Um guia pode ficar sem compradores.", "Uma venda devolvida pode perder a comissão conforme as regras.", "Nenhum caminho garante rendimento."], ["A loja já tem os preços e quer receber um ficheiro pronto. Escolhe o modelo mais directo e a razão.", "Distingue também uma simples visita de uma venda elegível no programa de afiliação."]], "oferta": [["Vamos escrever uma proposta que a loja consiga avaliar. Primeiro, o que recebe? Um catálogo digital com vinte produtos.", "Quando fica pronto? Dentro de dois dias, com uma revisão incluída.", "Quanto vai custar? Propõe quinhentos meticais. Podes escrever no bloco de notas, mesmo sem internet."], ["Vamos rever um artigo antes de enviar o catálogo. A lista diz arroz de cinco quilos. O rascunho diz um quilo. Qual manténs?", "Confirma os cinco quilos na lista da loja. Depois, verifica se tens autorização para usar a fotografia.", "Por fim, compara o preço com a lista original. Mesmo que tenhas usado inteligência artificial, a revisão é tua."], ["Se usares uma ferramenta de IA, pede um rascunho com dados fictícios.", "Exemplo: resume esta oferta em três frases sem inventar preços.", "Imagina que o texto gerado diz trinta artigos.", "Corrige para vinte.", "Revê ortografia, direitos e leitura num ecrã pequeno."], ["O rascunho exagera a quantidade e usa uma imagem sem autorização. Corrige estes dois problemas.", "Escolhe também uma forma de verificar a qualidade do documento antes da entrega."]], "clientes": [["Hoje vais decidir quando faz sentido responder a uma loja. Imagina que uma mercearia em Chimoio publica um pedido de ajuda.", "Se pediu respostas por correio electrónico, usa esse canal. Não copies contactos de outras lojas.", "Antes de enviar uma amostra, pede autorização. Vamos ensaiar sem enviar mensagem nenhuma."], ["Imagina que a mercearia pediu ajuda em público. Como começarias a conversa?", "Podes dizer assim. Bom dia, sou a Lina. Vi que procura uma forma de mostrar os preços aos clientes.", "Posso mostrar um exemplo de catálogo? Agora espera pela resposta. Se a pessoa recusar, respeita a decisão."], ["Uma proposta específica começa pelo pedido que leste. Evita anexos inesperados e promessas de vendas.", "Compara responder no canal indicado com copiar a mesma mensagem para dezenas de pessoas."], ["A loja respondeu que não tem interesse. Decide como encerrar a conversa sem pressionar.", "Escolhe também como proceder se outra loja pedir uma amostra. Não envies nada nesta aula."]], "precos": [["Vamos calcular um preço. Se trabalhares duas horas e deres a cada hora o valor de cem meticais, quanto vale o teu tempo?", "Duzentos meticais. Ainda tens de contar os outros custos e decidir o que queres que sobre.", "Vamos usar meticais. A taxa deste exemplo é inventada para fazermos a conta."], ["Na primeira aula, tirámos cem meticais de custos directos. Mas quem paga o teu tempo?", "São duas horas a cem meticais por hora. Junta esses duzentos aos cem iniciais. Já vamos em trezentos.", "Neste exemplo, a taxa é de vinte meticais. O custo total passa para trezentos e vinte.", "Se cobrares quinhentos, quanto fica depois de contar também o tempo e a taxa?", "Ficam cento e oitenta meticais. Confere pela soma. Trezentos e vinte mais cento e oitenta dá quinhentos."], ["Neste acordo a entrega final exige pagamento confirmado.", "Confere o valor, a referência e o estado no canal oficial.", "Uma captura de ecrã não basta.", "Se houver pedido de reembolso, revê as condições e o registo original.", "Usa o processo oficial, regista a decisão e evita devoluções duplicadas.", "Nunca peças nem partilhes um código de uso único."], ["Mantém a taxa fixa, o custo e a margem. Substitui duas horas por três e calcula o novo preço.", "Decide o que fazer se o pagamento aparecer pendente e alguém pedir um código de confirmação."]], "projecto": [["Hoje vais sair daqui com uma proposta curta. Começa por uma pessoa que precisa de ajuda. Que dificuldade tem?", "Em vez de dizer que fazes de tudo, descreve exactamente o que vais entregar.", "Escolhe um canal, um prazo e um preço. Depois vamos conferir se esse preço cobre o teu trabalho."], ["Experimenta apresentar a tua ideia a alguém de Tete. Começa pela dificuldade da loja. Repete os mesmos preços todos os dias.", "O que vais entregar? Um catálogo de vinte artigos, em PDF, dentro de dois dias.", "Pede quinhentos meticais e prevê trezentos e vinte de custos. A diferença é de cento e oitenta. Agora prepara a tua própria proposta."], ["Preenche a ficha abaixo. Não escrevas nomes de pessoas, contactos ou dados de pagamento.", "O rascunho é guardado apenas neste navegador. Podes editar e guardar um ficheiro de texto sem enviar a proposta."], ["Confere se a oferta está completa e se o preço ultrapassa os custos neste exercício.", "Resolve as perguntas de revisão. Esta verificação não prevê procura nem garante uma venda."]]}))
const rows={"mercado":[0,0,1,2],"procura":[0,1,2],"modelos":[0,1,2],"oferta":[0,1,2],"clientes":[0,1,2],"precos":[0,1,2,2,2],"projecto":[0,1,2]}
export function guided({$,mouth,gesture,stop,feedback,get,advance,started=()=>{}}){
 const reduce=matchMedia('(prefers-reduced-motion: reduce)')
 let active=false,index=0,ms=0,start,timer,token=0,utterance,paused=false,last=0,failed=false,previousFront=-1,previousEquation=null,waiting=false
 const wait=()=>chart&&parts()[index].endsWith('?')?1600:chart?230:400
 const parts=()=>lessons.get(get().course)?.[get().state.i]??scripts[Number(get().course==='associacao-02')][get().state.i]
 const duration=()=>Math.max(chart?2400:4100,parts()[index].length*62)+(chart?wait():0)
 const key=()=>'lampmind-academia-mercado-v1:guide:'+get().course
 function store(remove=false){
  try{if(remove)localStorage.removeItem(key());else localStorage.setItem(key(),JSON.stringify({i:get().state.i,index,ms,version:13}))}catch{}
 }
 function cancel(){
  token++;clearInterval(timer)
  if(chart){$('speak').setAttribute('aria-pressed','false');$('speak').querySelector('span').textContent='Ouvir'}
  mouth.stop()
  if(utterance){utterance=null;speechSynthesis.cancel()}
 }
 function chalk(e,portion){
  if(!e.children.length){
   const text=e.textContent
   e.replaceChildren(...text.split(' ').map((word,i)=>{
    const token=document.createElement('span')
    token.textContent=(i?' ':'')+word
    return token
   }))
  }
  const tokens=[...e.children],n=Math.min(tokens.length,Math.floor(portion*tokens.length)+1)
  if(previousEquation!==e.firstElementChild||previousFront!==n){tokens.forEach((word,i)=>word.style.opacity=i<n?'1':'0');previousEquation=e.firstElementChild;previousFront=n}
  if(n===tokens.length)return 1
  const r=e.getBoundingClientRect()
  return (tokens[n-1].getBoundingClientRect().right-r.left)/Math.max(1,r.width)
 }
 const chart=$('chart')
 function cue(end=false){
  if(!chart)return
  let row=Math.min(2,Math.floor(index*3/parts().length))
  if(get().course==='mercado'&&get().state.i===0)row=[0,0,0,1,2][index]??0
  if(get().state.i===1&&rows[get().course])row=rows[get().course][index]??row
  const price=get().course==='precos'&&get().state.i===1
  const money=price||get().course==='mercado'&&get().state.i===1
  chart.classList.toggle('money',money&&!end)
  if(money)chart.style.setProperty('--share',(price?[20,60,64,64,64]:[0,0,20,20])[index]+'%')
  if(price&&index>2)row=-1
  const eq=$('equation')
  eq.classList.toggle('answer',!end&&row<0)
  if(get().state.i===1&&['precos','mercado'].includes(get().course)){
   const full=price?'500 − 320 = 180 MT':'500 − 100 = 400 MT'
   eq.textContent=end||index===parts().length-1?full:price?['100 MT','100 + 200 = 300 MT','300 + 20 = 320 MT','500 − 320 = ?'][index]:index===2?'500 − 100 = ?':'Preço · 500 MT'
  }
  chart.classList.toggle('teaching',!end)
  for(const [j,el] of [...chart.children].entries()){el.classList.toggle('cue',!end&&j===row);el.classList.toggle('later',!end&&row>=0&&j>row)}
  $('copy').classList.toggle('guided',!end)
 }
 function paint(finished=false){
  const {state}=get(),fraction=(index+Math.min(1,ms/duration()))/parts().length
  const portion=finished||reduce.matches?1:Math.min(1,Math.max(0,(fraction-.24)*1.6))
  const diagram=finished||reduce.matches?1:Math.min(1,.08+fraction*2.3)
  const e=$('equation'),front=chart?1:chalk(e,portion)
  e.dataset.front=front===1?0:String(front)
  if(!chart)for(const svg of [document.querySelector('.circuit'),$('pairBoard')])svg.style.clipPath='inset(0 '+(100-100*diagram)+'% 0 0)'
  if(!chart)gesture.target()
  $('meter').value=state.i+fraction
  const label=finished?'A tua vez':(paused?'Pausa':utterance?'A narrar':'Leitura')+' · '+(index+1)+' de '+parts().length
  if($('status').textContent!==label)$('status').textContent=label
  const action=active?'Pausar':waiting?'Repetir parte':paused?'Retomar':'Iniciar aula'
  if($('play').textContent!==action)$('play').textContent=action
  if(chart&&$('readNext'))$('readNext').hidden=!(waiting||active||paused)||index+1>=parts().length
 }
 let resumeAt=null
 function pause(){
  if(!active)return
  resumeAt=utterance?.wordAt??null
  ms=Math.min(duration(),performance.now()-start);active=false;paused=true
  cancel();paint();store()
 }
 function reset(keep=false){
  cue(true);resumeAt=null;cancel();active=paused=waiting=false;ms=index=0
  if(chart&&$('readNext'))$('readNext').hidden=true
  $('play').textContent='Iniciar aula';$('status').textContent='Aula guiada'
  $('equation').textContent=$('equation').textContent;$('equation').dataset.front=0
  for(const el of [$('equation'),$('pairBoard'),document.querySelector('.circuit')])el.style.clipPath=''
  if(get().course){if(!keep)store(true);$('meter').value=get().state.i}
 }
 function restore(){
  $("meter").value=get().state.done?4:get().state.i;let v
  try{v=JSON.parse(localStorage.getItem(key()))}catch{}
  if(v?.i!==get().state.i||!Number.isInteger(v.index)||!parts()[v.index]||!Number.isFinite(v.ms)||v.ms<0)return
  index=v.index;ms=Math.min(duration(),v.ms)
  if(chart&&v.version!==13){index=ms=0}
  paused=true;waiting=!!(chart&&v.ms>=duration()&&index+1<parts().length)
  $('text').textContent=parts()[index];cue();paint()
 }
 function run(){
  stop();cancel();active=true;paused=waiting=false;started();feedback(null)
  const id=token,{state,voice}=get(),text=parts()[index]
  $('heading').textContent=['Vamos observar','Um exemplo','Experimenta','Agora responde'][state.i]
  if(chart&&state.i===0&&index===0)$('heading').textContent=courses.find(c=>c.id===get().course).brief
  $('text').textContent=text;cue()
  gesture(state.i===3||text.endsWith('?')?'ask':index===0?'explain':'point')
  start=performance.now()-ms;last=ms;paint();store()
  let ended=0
  if($('narrate').checked&&voice&&!failed){
   const fail=()=>{if(id!==token||!utterance)return;failed=true;utterance=null;mouth.stop();$('narrate').checked=false;$('speak').setAttribute('aria-pressed','false');$('speak').querySelector('span').textContent='Ouvir';$('audio').textContent='Continuamos com texto.'}
   try{
    const pos=resumeAt??Math.floor(text.length*ms/duration());resumeAt=null
    const offset=pos===0?0:text.lastIndexOf(' ',pos-1)+1
    const u=utterance=new SpeechSynthesisUtterance(spoken(text.slice(offset)))
    u.lang=voice.lang;u.voice=voice;u.rate=.95;gesture.speech(u)
    for(const key of ['onstart','onboundary']){const fn=u[key];u[key]=e=>{if(id===token&&utterance===u){fn(e);if(key==='onstart'){if(chart){$('speak').setAttribute('aria-pressed','true');$('speak').querySelector('span').textContent='Silenciar'}$('audio').textContent='Voz local · '+voice.lang}}}}
    const boundary=u.onboundary;u.onboundary=e=>{if(Number.isInteger(e.charIndex))u.wordAt=offset+e.charIndex;boundary(e)}
    u.onerror=fail;u.onend=()=>{if(id===token&&utterance===u){ms=duration();ended=performance.now();utterance=null;mouth.stop();$('speak').setAttribute('aria-pressed','false');$('speak').querySelector('span').textContent='Ouvir'}}
    mouth.bind(u,'guide');speechSynthesis.speak(u)
   }catch{fail()}
  }
  resumeAt=null;timer=setInterval(()=>{
   if(id!==token)return
   const elapsed=performance.now()-start
   if(!ended)ms=Math.min(duration(),elapsed)
   paint()
   if(ms-last>2000){store();last=ms}
   if(ended?performance.now()-ended<wait():ms<duration()||utterance&&elapsed<duration()+8000)return
   if(utterance){cancel();$('narrate').checked=false;$('audio').textContent='Continuamos com texto.'}
   if(index+1<parts().length){
    if(chart&&!($('narrate').checked&&voice)){active=false;paused=waiting=true;cancel();store();paint();$('status').textContent='Lê e avança · '+(index+1)+' de '+parts().length;return}
    index++;ms=0;run();return
   }
   if(chart){active=false;paused=waiting=false;cancel();store(true);paint(true);cue(true);index=ms=0;return}
   if(state.i<3){index=ms=0;advance(state.i+1);run();return}
   active=false;cancel();store(true);paint(true);cue(true);index=ms=0
  },chart?100:$('light').checked?140:100)
 }
 $('play').onclick=()=>{if(active)return pause();if(waiting)ms=0;failed=false;run()}
 if(chart&&$('readNext'))$('readNext').onclick=()=>{if(index+1>=parts().length)return;cancel();index++;ms=0;run()}
 $('narrate').onchange=()=>{if(active){pause();failed=false;run()}}
 if(chart){
  $('activity').addEventListener('focusin',pause)
  $('activity').addEventListener('pointerdown',pause)
 }
 $('question').addEventListener('focus',pause)
 $('question').addEventListener('input',pause)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
 addEventListener('pagehide',pause)
 return {pause,reset,restore,isActive:()=>active,listen(){
  if(active&&$('narrate').checked){pause();$('narrate').checked=false;run();return}
  if(active)pause()
  $('narrate').checked=true;failed=false;run()
 },line:()=>paused&&chart?parts()[index]:null,repeat(){if(!active&&!paused)return false;resumeAt=null;ms=0;run();return true}}
}


function baralhar(cartas, aleatorio = Math.random) {
  const copia = cartas.slice()
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(aleatorio() * (i + 1))
    ;[copia[i], copia[j]] = [copia[j], copia[i]]
  }
  return copia
}
const $ = id => document.getElementById(id)
const pecas = [
 ['Resistência','Limita a corrente eléctrica.','M5 36H29V24H71V48H29V36M71 36H95','rectângulo vazio'],
 ['Lâmpada','Transforma energia eléctrica em luz e calor.','M5 36H26A24 24 0 1 0 74 36A24 24 0 1 0 26 36M74 36H95M33 19L67 53M33 53L67 19','círculo com cruz'],
 ['Condensador','Armazena energia num campo eléctrico.','M5 36H42M42 12V60M58 12V60M58 36H95','duas placas paralelas'],
 ['Interruptor','Abre ou fecha o circuito por acção manual.','M5 45H30L66 23M70 45H95M48 34V13M39 13H57','contacto aberto com comando manual'],
 ['Bobina','Armazena energia num campo magnético.','M4 42H14a9 12 0 0 1 18 0a9 12 0 0 1 18 0a9 12 0 0 1 18 0a9 12 0 0 1 18 0H96','quatro arcos seguidos'],
 ['Díodo','Conduz corrente sobretudo num sentido.','M5 36H32V14L68 36L32 58V36M68 14V58M68 36H95','triângulo junto a uma barra'],
 ['Motor','Transforma energia eléctrica em movimento.','M5 36H25A25 25 0 1 0 75 36A25 25 0 1 0 25 36M75 36H95M40 47V25L50 39L60 25V47','círculo com a letra M'],
 ['Transformador','Transfere energia entre enrolamentos por indução.','M6 9H26a11 9 0 0 1 0 18a11 9 0 0 1 0 18a11 9 0 0 1 0 18H6M94 9H74a11 9 0 0 0 0 18a11 9 0 0 0 0 18a11 9 0 0 0 0 18H94M46 8V64M54 8V64','dois enrolamentos separados por duas linhas'],
 ['Contacto de relé','Muda de estado quando o relé actua. K1 identifica o relé.','M5 52H30L66 32M70 52H95M36 8V27M50 8L36 19L50 27M59 13L65 8V27','contacto aberto marcado K1'],
 ['Fusível','O elemento funde-se quando a sobrecorrente é suficiente e interrompe o circuito.','M5 36H95M25 24H75V48H25Z','rectângulo atravessado por uma linha']
]
const nomes = pecas.map(p=>p[0])
function desenho(id){
 return '<svg aria-hidden="true" viewBox="0 0 100 72" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="'+pecas[id][2]+'"/></svg>'
}

const board = $('board'), dialog = document.querySelector('dialog')
let pausa=null, nivel, primeira, atraso, relogio, inicio, pares, movimentos, pontos, recorde
const chave = () => 'liga-os-pares-v2-'+nivel
function actualizar(){
  $('pairs').textContent = pares+'/'+nivel
  $('moves').textContent = movimentos
  $('points').textContent = pontos
  $('best').textContent = '★ Recorde · '+(recorde || '—')+' pontos'
  const s = inicio == null ? 0 : Math.floor(((pausa ?? performance.now())-inicio)/1000)
  $('time').textContent = [Math.floor(s/60),s%60].map(n=>String(n).padStart(2,'0')).join(':')
}
function jogar(n){
  pausa=null
  clearTimeout(atraso)
  clearInterval(relogio)
  atraso = inicio = primeira = null
  nivel = n
  pares = movimentos = pontos = recorde = 0
  recorde = lerClassico(n)
  dialog.close()
  document.querySelectorAll('nav button').forEach(b=>b.setAttribute('aria-pressed',+b.value===n))
  board.replaceChildren()
  board.classList.toggle('large',n===10)
  const ids = Array.from({length:n},(_,i)=>i)
  baralhar([...ids,...ids.map(id=>id+n)]).forEach((id,i)=>{
    const b = document.createElement('button')
    b.setAttribute('aria-label','Carta '+(i+1))
    b.onclick = ()=>virar(b,id%n,i,id<n)
    board.append(b)
  })
  $('info').textContent = 'Escolhe uma carta para começar.'
  actualizar()
}
function virar(b,id,i,simbolo){
  if(atraso || b.classList.contains('open')) return
  if(inicio == null){
    inicio = performance.now()
    relogio = setInterval(actualizar,300)
  }
  b.classList.add('open')
  b.innerHTML = simbolo ? desenho(id) : '<span>'+['Resis&shy;tência','Lâm&shy;pada','Conden&shy;sador','Inter&shy;ruptor','Bobina','Díodo','Motor','Trans&shy;forma&shy;dor','Contacto de relé','Fusível'][id]+'</span>'
  b.setAttribute('aria-label','Carta '+(i+1)+', '+(simbolo?'Símbolo, '+pecas[id][3]:nomes[id]))
  if(!primeira){
    primeira = {b,id,i}
    $('info').textContent = 'Vira outra carta.'
    return
  }
  movimentos++
  const anterior = primeira
  primeira = null
  if(anterior.id===id){
    pares++
    pontos+=100
    for(const carta of [anterior.b,b]){
      carta.classList.add('done')
      carta.setAttribute('aria-disabled','true')
    }
    $('info').textContent = nomes[id]+' · '+pecas[id][1]+' +100 pontos'
  } else {
    pontos = Math.max(0,pontos-10)
    $('info').textContent = anterior.b.querySelector('svg')===null && !b.querySelector('svg') ? 'Dois nomes. Procura um símbolo.' : anterior.b.querySelector('svg') && b.querySelector('svg') ? 'Dois símbolos. Procura um nome.' : 'Este símbolo representa '+nomes[simbolo?id:anterior.id].toLowerCase()+'.'
    atraso = setTimeout(()=>{
      for(const item of [anterior,{b,i}]){
        item.b.classList.remove('open')
        item.b.innerHTML = ''
        item.b.setAttribute('aria-label','Carta '+(item.i+1))
      }
      atraso = null
    },1450)
  }
  if(pares===nivel){
    clearInterval(relogio)
    const legenda = $('info').textContent
    let mensagem = 'Partida concluída.'
    if(pontos>recorde){
      recorde = pontos
      try{memoria[nivel]=recorde;localStorage.setItem(chave(),String(Math.max(recorde,lerClassico(nivel)))); mensagem='Novo recorde!'}
      catch{mensagem='Recorde indisponível neste navegador.'}
    }
    actualizar()
    $('info').textContent = mensagem
    $('result').textContent = legenda+' '+mensagem+' '+pontos+' pontos em '+movimentos+' movimentos · '+$('time').textContent
    dialog.showModal()
  } else actualizar()
}
board.onkeydown = e=>{
  const col = getComputedStyle(board).gridTemplateColumns.split(' ').length
  const passo = {ArrowLeft:-1,ArrowRight:1,ArrowUp:-col,ArrowDown:col}[e.key]
  if(!passo)return
  e.preventDefault()
  board.children[[...board.children].indexOf(e.target)+passo]?.focus()
}
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>jogar(+b.value))
$('reset').onclick = $('again').onclick = ()=>{jogar(nivel);board.firstChild.focus()}
$('study').onclick=()=> $('guide').showModal()
$('list').innerHTML=pecas.map(([nome,nota],i)=>'<div>'+desenho(i)+'<div><strong>'+nome+'</strong><br>'+nota+'</div></div>').join('')
if('serviceWorker' in navigator && ['http:','https:'].includes(location.protocol)){
  navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready)
    .then(()=>$('offline').textContent='✓ Disponível offline')
    .catch(()=>$('offline').textContent='Modo offline indisponível')
}


// Os índices referem-se à tabela de componentes do clássico.
const missoes=[
 ['Primeira luz','Casa','Reconhece o símbolo',[
  [1,[0,3]],[3,[1,2]],[0,[2,9]]]],
 ['Reserva de energia','Oficina','Descobre a função',[
  [2,[4,1],'Que componente armazena energia num campo eléctrico?'],
  [4,[0,2],'Que componente guarda energia num campo magnético?'],
  [5,[7,3],'Qual conduz corrente sobretudo num sentido?']]],
 ['Movimento','Escola','Encontra o símbolo',[
  [6,[1,7],'Motor'],[7,[2,4],'Transformador'],[8,[3,5],'Contacto de relé']]],
 ['Detective de falhas','Mercado','Diagnóstico simulado',[
  [3,[0,1],'A luz ficou apagada. A lâmpada está intacta e o comando manual está aberto. Que peça interrompe o percurso?'],
  [9,[0,5],'O simulador registou sobrecorrente. A peça de protecção fundiu-se. Qual foi?'],
  [6,[7,4],'A hélice parou. O sensor aponta para a peça que converte energia eléctrica em movimento. Qual é?']]],
 ['O farol','Farol','Desafio final',[
  [8,[3,0],'O indicador K1 mudou de estado com o relé. Que elemento do esquema representa essa mudança?'],
  [5,[2,9],'No modelo ideal, a corrente passa num sentido e fica bloqueada no outro. Que peça explica o resultado?'],
  [7,[4,6],'O relatório menciona transferência de energia entre dois enrolamentos por indução. Identifica o componente.']]]
]
const memoria={}
function aviso(){ $('storage').textContent='Não foi possível guardar neste dispositivo. O progresso continua nesta partida.' }
function lerClassico(n){
 let score=memoria[n]||0
 try{
  const text=localStorage.getItem('liga-os-pares-v2-'+n)
  const raw=/^\d{1,4}$/.test(text)?Number(text):0
  if(Number.isInteger(raw)&&raw>=0&&raw<=100*n&&raw%10===0)score=Math.max(raw,score)
 }catch{aviso()}
 return score
}
const keyV2='lampmind-liga-v2-campanha'
const treino=[
 [9,[0,3]],
 [0,[3,6],'Que peça tem como função limitar a corrente?'],
 [2,[4,0],'Condensador'],
 [1,[3,6],'No painel apagou-se a peça representada por um círculo com uma cruz. Qual é?'],
 [9,[8,3],'Qual é a protecção contra sobrecorrente, em vez de um comando ou de um contacto?']
]
missoes.forEach((m,i)=>m[3].push(treino[i]))
// Cenários conceptuais adaptados da revisão de Claude. O índice zero é a resposta correcta.
const desafios=[
 [
 ['Duas lâmpadas ideais em série estavam acesas. O único caminho abriu. O que acontece?','Ambas apagam','Só uma apaga','Ambas brilham mais','Em série, as duas dependem do mesmo caminho.'],
 ['A fonte é ideal e as duas lâmpadas estão em paralelo. Só o ramo A abriu. E B?','Continua acesa','Apaga','Recebe o dobro da tensão','O ramo B mantém o seu percurso e a mesma tensão.']],
 [
 ['O condensador e a bobina armazenam energia. Qual usa um campo magnético?','Bobina','Condensador','Ambos apenas eléctrico','O condensador armazena energia num campo eléctrico.'],
 ['Num modelo em série, o díodo ideal está no sentido inverso. A lâmpada acende?','Não','Sim','Só a meio brilho','O díodo ideal bloqueia a corrente inversa.']],
 [
 ['O relé simples K1 está em repouso. Como fica o seu contacto normalmente aberto?','Aberto','Fechado','Fundido','Normalmente aberto descreve o estado de repouso.'],
 ['Como reconheces no esquema um contacto da bobina do relé K1?','Pela referência K1','Pelo tamanho','Pela posição','A mesma referência associa as partes do relé.']],
 [
 ['Duas lâmpadas boas em paralelo apagaram ao mesmo tempo. Onde pode haver uma única interrupção?','No troço comum','Só no ramo A','Só no ramo B','O troço comum afecta ambos os ramos.'],
 ['Modelo em série com fonte ideal, interruptor fechado e lâmpada intacta. O fusível é o único elemento ainda sem diagnóstico. Que falha explica a ausência de corrente?','Fusível interrompido','Lâmpada partida','Fonte sem energia','O simulador excluiu as outras duas hipóteses.']],
 [
 ['Num modelo em série, o filamento da lâmpada partiu. Por onde circula a corrente?','Não circula','Só pelo fusível','Só no interruptor','O filamento partido interrompe o caminho comum.'],
 ['Um relé simples sem retenção deixou de actuar. O contacto normalmente aberto…','Volta a abrir','Mantém-se fechado','Torna-se um fusível','O contacto regressa ao estado de repouso.']]
]
const estrelas=n=>n===4?3:n>=3?2:n>=2?1:0
function lerEstado(){
 const out=[]
 try{
  const raw=localStorage.getItem(keyV2)
  if(raw===null)return out
  const d=JSON.parse(raw)
  if(d?.v!==2||!Array.isArray(d.m))throw Error()
  for(const x of d.m.slice(0,5)){
   if(!x||!Number.isInteger(x.best)||x.best<0||x.best>4||!Array.isArray(x.erros))throw Error()
   const erros=[...new Set(x.erros.filter(i=>Number.isInteger(i)&&i>=0&&i<4))]
   out.push({best:x.best,rep:Number.isInteger(x.rep)?Math.max(0,Math.min(3,x.rep)):0,erros,extra:x.best>=2&&x.extra===true})
   if(x.best<2)break
  }
 }catch{aviso()}
 return out
}
const estado=lerEstado()
const xp=()=>estado.reduce((v,x)=>v+x.best*10+estrelas(x.best)*5+2*x.rep+(x.extra?10:0),0)
const abertas=()=>estado.filter(x=>x.best>=2).length
const painel=$('challenge')
let fase,ronda,tipoJogo,lista,acertos,erros,bloqueado,delta
function guardar(){
 try{localStorage.setItem(keyV2,JSON.stringify({v:2,m:estado}))}catch{aviso()}
}
function mapa(){
 $('village').textContent=abertas()+' / 5 edifícios iluminados'
 $('stars').textContent='★ '+estado.reduce((n,x)=>n+estrelas(x.best),0)+'/15 · '+xp()+' XP'
 Array.from($('lights').children).forEach((p,i)=>p.classList.toggle('lit',i<abertas()))
 $('route').innerHTML=missoes.map(([nome],i)=>{
  const n=estrelas(estado[i]?.best)
  return '<button '+(i>abertas()?'disabled ':'')+(i===fase?'aria-current="step" ':'')+'aria-label="Missão '+(i+1)+' '+nome+', '+(i>abertas()?'bloqueada':n+' estrelas')+'"><i>0'+(i+1)+'</i><span>'+nome+'</span><strong>'+(n?'★'.repeat(n):i>abertas()?'—':'→')+'</strong></button>'
 }).join('')
 Array.from($('route').children).forEach((b,i)=>b.onclick=()=>{if(i!==fase||tipoJogo!=='treino')iniciar(i,true)})
}
function iniciar(i,foco=false,modo='treino'){
 if(i>abertas()||!missoes[i]||modo==='desafio'&&i>=abertas()||modo==='revisao'&&!estado[i]?.erros.length)return
 fase=i;tipoJogo=modo;ronda=acertos=0;erros=[]
 lista=modo==='desafio'?[0,1]:modo==='revisao'?[...estado[i].erros]:[0,1,2,3]
 mapa();pergunta(foco)
}
function pergunta(foco){
 bloqueado=false
 const desafio=tipoJogo==='desafio'
 const [nome,,tipo,qs]=missoes[fase]
 const q=lista[ronda], [id,outros,texto]=qs[q], extra=desafios[fase][q]
 const icone=!desafio&&fase===2
 const ordem=baralhar(desafio?[0,1,2]:[id,...outros])
 const actual=estado[fase]
 painel.innerHTML='<div class="hud"><small>'+({treino:'MISSÃO 0'+(fase+1),desafio:'DESAFIO',revisao:'REVISÃO'})[tipoJogo]+' · '+(ronda+1)+'/'+lista.length+'</small><strong>'+acertos*100+' pts</strong></div>'+
 '<div class="track" aria-hidden="true">'+lista.map((_,i)=>'<i class="'+(i<=ronda?'on':'')+'"></i>').join('')+'</div>'+
 '<h2 tabindex="-1">'+nome+'</h2><div class="task">'+(desafio?'Simulação · baixa tensão':tipo)+'</div>'+
 (!desafio&&fase===0?'<div class="diagram" role="img" aria-label="'+pecas[id][3]+'">'+desenho(id)+'</div><p>Que componente é este?</p>':'<p class="question">'+(desafio?extra[0]:texto)+'</p>')+
 '<div class="choices '+(icone?'icons':'')+'">'+ordem.map((k,i)=>'<button '+(icone?'aria-label="'+pecas[k][3]+'"':'')+'><i>'+('ABC'[i])+'</i>'+(desafio?extra[k+1]:icone?desenho(k):nomes[k])+'</button>').join('')+'</div>'+
 '<div id="feedback" role="status">'+(tipoJogo==='treino'?'Acerta em 2 de 4 para iluminar '+['a casa','a oficina','a escola','o mercado','o farol'][fase]+'.':'Escolhe uma resposta.')+'</div><button id="next" hidden></button>'+
 (tipoJogo==='treino'&&!ronda&&actual?extras():'')
 ligarExtras()
 const bs=[...painel.querySelectorAll('.choices button')]
 bs.forEach((b,i)=>b.onclick=()=>{
  if(bloqueado)return
  bloqueado=true
  const certo=desafio?0:id,ok=ordem[i]===certo
  if(ok)acertos++;else{erros.push(q);b.classList.add('wrong');b.querySelector('i').textContent='×'}
  bs.forEach(x=>x.disabled=true)
  bs[ordem.indexOf(certo)].classList.add('right')
  bs[ordem.indexOf(certo)].querySelector('i').textContent='✓'
  painel.querySelector('.hud strong').textContent=acertos*100+' pts'
  painel.querySelectorAll('.extras').forEach(x=>x.remove())
  $('feedback').textContent=(ok?'Certo! +100 · ':'Resposta correcta · ')+(desafio?extra[1]+'. '+extra[4]:nomes[id]+'. '+pecas[id][1])
  const fim=ronda+1===lista.length
  if(fim)concluir()
  const next=$('next')
  next.hidden=false;next.textContent=fim?'Ver resultado →':'Continuar →'
  next.onclick=()=>{if(fim)premio();else{ronda++;pergunta(true)}}
  next.focus({preventScroll:true})
 })
 if(foco)painel.querySelector('h2').focus({preventScroll:true})
}
function concluir(){
 const antes=xp(),old=estado[fase]
 if(tipoJogo==='treino'){
  estado[fase]={best:Math.max(old?.best||0,acertos),erros,rep:old?Math.min(3,old.rep+1):0,extra:old?.extra||false}
 }else if(tipoJogo==='revisao')old.erros=erros
 else if(acertos===2)old.extra=true
 delta=xp()-antes;guardar();mapa()
}
function extras(){
 return '<div class="extras">'+(estado[fase]?.erros.length?'<button id="review">Rever erros ('+estado[fase].erros.length+')</button>':'')+(fase<abertas()?'<button id="extra">'+(estado[fase].extra?'✓ Desafio':'Desafio +10 XP')+'</button>':'')+'</div>'
}
function ligarExtras(){
 if($('review'))$('review').onclick=()=>iniciar(fase,true,'revisao')
 if($('extra'))$('extra').onclick=()=>iniciar(fase,true,'desafio')
}
function premio(){
 const n=estrelas(acertos),normal=tipoJogo==='treino'
 const msg=normal?(n?(fase===4?'A vila está iluminada!':missoes[fase][1]+' com luz!'):'Tenta novamente'):(tipoJogo==='desafio'?'Desafio':'Revisão')+' · '+acertos+'/'+lista.length
 painel.innerHTML='<div class="prize"><small>RESULTADO · +'+delta+' XP</small>'+(normal?'<div class="medal" aria-label="'+n+' estrelas">'+'★'.repeat(n)+'☆'.repeat(3-n)+'</div>':'')+'<h2 tabindex="-1">'+msg+'</h2><p>'+acertos*100+' pontos · Recorde de treino '+estado[fase].best*100+'</p>'+
 (fase<abertas()&&fase<4?'<button id="next">Próxima missão →</button>':'')+extras()+'<button id="retry">Repetir treino</button></div>'
 if($('next'))$('next').onclick=()=>iniciar(fase+1,true)
 $('retry').onclick=()=>iniciar(fase,true)
 ligarExtras()
 painel.querySelector('h2').focus()
}

function modo(classico){
 if($('campaign').hidden===classico)return
 if(inicio!==null&&pares<nivel){
  if(!classico){pausa=performance.now();clearInterval(relogio)}
  else if(pausa!==null){inicio+=performance.now()-pausa;pausa=null;relogio=setInterval(actualizar,300)}
 }
 $('campaign').hidden=classico;$('classic').hidden=!classico
 $('campaignMode').setAttribute('aria-pressed',String(!classico))
 $('classicMode').setAttribute('aria-pressed',String(classico))
}
$('campaignMode').onclick=()=>modo(false)
$('classicMode').onclick=()=>modo(true)
$('help').onclick=$('study').onclick
jogar(4)
iniciar(Math.min(abertas(),4),false)

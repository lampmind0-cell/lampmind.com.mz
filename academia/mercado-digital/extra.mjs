export const extra=[
{id:'modelos',name:'Modelos de negócio',short:'Modelos',mark:'3 caminhos',brief:'Escolhe o que vender e justifica a escolha.',hint:'Quando há comissão?',recap:'Se trabalhas para uma loja, vendes um serviço. Se crias um guia reutilizável, vendes um produto. Se recomendas algo de terceiros, a comissão depende de venda elegível e das regras do programa.',pages:[
['O que estás a vender?','Tempo, produto ou indicação',['Serviço · trabalho à medida','E-book · conteúdo próprio','Afiliação · recomendação'],['Um serviço exige tempo para cada cliente. Um livro digital exige pesquisa, escrita e revisão antes da primeira venda.','Na afiliação recomendas uma oferta de terceiros. Explica que podes receber comissão. Um clique, por si só, não é uma venda elegível.']],
['Três caminhos em Tete','A mesma necessidade',['Fazer um catálogo','Ensinar num guia','Recomendar uma ferramenta'],['Uma loja quer um catálogo pronto. Podes fazê-lo por encomenda ou escrever um guia para quem prefere aprender.','Outra opção é indicar uma ferramenta adequada. Antes de contar com comissão, verifica aprovação, atribuição da venda e regras de devolução.']],
['Compara os riscos','Tempo também custa',['Serviço · revisões','Guia · criação e direitos','Afiliação · elegibilidade'],['Imagina que tens duas horas e sabes organizar preços. Um catálogo pequeno pode caber nesse tempo se limitares as revisões.','Um guia pode ficar sem compradores. Uma venda devolvida pode perder a comissão conforme as regras. Nenhum caminho garante rendimento.']],
['Escolhe e justifica','A loja quer tudo pronto',['Lista de 20 artigos','Prazo combinado','Não quer aprender a editar'],['A loja já tem os preços e quer receber um ficheiro pronto. Escolhe o modelo mais directo e a razão.','Distingue também uma simples visita de uma venda elegível no programa de afiliação.']]],
tasks:[
[['Custo de um guia',['Escrita e revisão','Nenhum custo'],0],['Numa recomendação',['Ocultar a comissão','Explicar o interesse comercial'],1]],
[['Modelo',['E-book','Serviço','Afiliação'],1],['Razão',['Entrego o catálogo pronto','A loja fará o trabalho'],0],['Comissão',['Por clique','Só por venda elegível'],1]]]},
{id:'oferta',name:'Oferta e IA',short:'Oferta',mark:'1 página',brief:'Cria uma proposta clara e revê os direitos de uso.',hint:'Como rever a IA?',recap:'Usa um editor gratuito local. Escreve o resultado, os limites, o prazo e o preço. Desenha com formas próprias. Confere cada facto e a autorização das imagens antes de partilhar.',pages:[
['Uma proposta simples','O quê, quando e quanto?',['20 produtos · 1 PDF','2 dias · 1 revisão','Preço proposto · 500 MT'],['Usa o bloco de notas ou o LibreOffice Writer se já estiver instalado. Não precisas de conta.','Escreve para a mercearia o que vais entregar, quando começa o prazo, quantas alterações incluis e o preço.']],
['Exemplo de rascunho','Catálogo da mercearia',['Nome do artigo','Imagem autorizada','Preço confirmado'],['Texto possível: organizo vinte artigos num PDF por quinhentos meticais. Entrego em dois dias após receber a lista e as imagens autorizadas. Incluo uma revisão.','Num editor de desenho gratuito, traça um rectângulo para cada artigo. Desenha a embalagem com formas simples e deixa o preço bem legível.']],
['Revê antes de usar','IA é opcional',['Verifica a lista original','Confere a licença','Abre o PDF no telefone'],['Se usares uma ferramenta de IA, pede um rascunho com dados fictícios. Exemplo: resume esta oferta em três frases sem inventar preços.','Imagina que o texto gerado diz trinta artigos. Corrige para vinte. Revê ortografia, direitos e leitura num ecrã pequeno.']],
['Detecta o erro','Promessa ou entrega?',['Rascunho · 30 artigos','Acordo · 20 artigos','Foto sem licença'],['O rascunho exagera a quantidade e usa uma imagem sem autorização. Corrige estes dois problemas.','Escolhe também uma forma de verificar a qualidade do documento antes da entrega.']]],
tasks:[
[['Texto da oferta',['PDF de 20 artigos em dois dias','Resultados garantidos'],0],['Ilustração',['Qualquer fotografia','Desenho próprio de uma caixa'],1]],
[['Quantidade',['30 artigos','20 artigos'],1],['Foto sem autorização',['Substituir por desenho próprio','Retirar o nome do autor'],0],['Qualidade',['Confiar na IA','Comparar preços e testar no telefone'],1]]]},
{id:'clientes',name:'Clientes e comunicação',short:'Clientes',mark:'Com licença',brief:'Avalia uma abordagem sem enviar mensagens.',hint:'Como pedir autorização?',recap:'Observa uma necessidade pública. Pede licença pelo canal indicado, identifica-te e propõe algo específico. Se a pessoa recusar, termina a conversa. Não recolhas listas de contactos.',pages:[
['Onde procurar?','Escutar primeiro',['Pedido público','Canal indicado','Permissão para continuar'],['Um anúncio público a pedir ajuda com preços indica uma necessidade. Uma lista pública de números não dá autorização para enviar publicidade.','Lê o pedido, respeita o canal indicado e não recolhas dados pessoais. Esta actividade é só uma simulação.']],
['Resposta fictícia','Uma loja pediu ajuda',['Apresentação','Necessidade concreta','Pedido de autorização'],['Bom dia. Sou a Lina. Vi o vosso pedido para organizar os preços da mercearia.','Posso mostrar aqui uma página de exemplo com três artigos fictícios? Se não for oportuno, fico por aqui.']],
['Escolhe a abordagem','Personaliza sem insistir',['A · envio em massa','B · resposta ao pedido','C · insistir após recusa'],['Uma proposta específica começa pelo pedido que leste. Evita anexos inesperados e promessas de vendas.','Compara responder no canal indicado com copiar a mesma mensagem para dezenas de pessoas.']],
['Respeita a decisão','A loja diz “não”',['Não insistir','Não trocar de canal','Não guardar contactos'],['A loja respondeu que não tem interesse. Decide como encerrar a conversa sem pressionar.','Escolhe também como proceder se outra loja pedir uma amostra. Não envies nada nesta aula.']]],
tasks:[
[['Primeiro passo',['Copiar contactos','Ler um pedido público'],1],['Mensagem',['Posso mostrar um exemplo?','Vendo tudo por si!'],0]],
[['Após recusa',['Agradecer e parar','Usar outro número'],0],['Amostra solicitada',['Dados de outra loja','Três artigos fictícios'],1],['Canal',['O que a loja indicou','Todos os grupos'],0]]]},
{id:'precos',name:'Preço e entrega',short:'Preço',mark:'500 MT',brief:'Calcula um preço e verifica quando entregar.',hint:'Como confirmar?',recap:'No exemplo, 100 MT de custos, 200 MT de trabalho, 20 MT de taxa fixa e 180 MT de margem planeada somam 500 MT. Confirma a transacção no canal oficial. Nunca partilhes códigos de uso único.',pages:[
['Quanto cobrar?','Custo + tempo + taxa',['Tempo · horas × valor','Somar margem desejada','Valores em meticais'],['Anota o custo directo, as horas necessárias e quanto queres atribuir a cada hora.','Acrescenta a taxa aplicável e a margem planeada. Neste exercício a taxa é fixa e fictícia. Não é uma tarifa de um prestador.']],
['Orçamento fictício','320 + 180 = 500 MT',['Custo · 100 MT','2 h × 100 MT · 200 MT','Taxa fixa · 20 MT'],['Cem de custos, duas horas a cem cada e vinte de taxa dão trezentos e vinte meticais.','Com cento e oitenta de margem planeada, o preço chega a quinhentos. Os quatrocentos brutos da primeira aula ainda não descontavam tempo e taxa.']],
['Confirma e entrega','Confirmação antes do PDF',['Confere valor e referência','Entrega pelo canal acordado','Regista a entrega'],['Neste acordo a entrega final exige pagamento confirmado. Confere o valor, a referência e o estado no canal oficial. Uma captura de ecrã não basta.','Se houver pedido de reembolso, revê as condições e o registo original. Usa o processo oficial, regista a decisão e evita devoluções duplicadas. Nunca peças nem partilhes um código de uso único.']],
['Faz o cálculo','Agora são três horas',['Custo 100 · taxa 20','3 h a 100 MT por hora','Margem desejada 180 MT'],['Mantém a taxa fixa, o custo e a margem. Substitui duas horas por três e calcula o novo preço.','Decide o que fazer se o pagamento aparecer pendente e alguém pedir um código de confirmação.']]],
tasks:[
[['Duas horas a 100 MT',['200 MT','100 MT'],0],['Reembolso',['Pagar duas vezes','Verificar a operação original'],1]],
[['Novo preço (MT)',null,600],['Pagamento pendente',['Entregar já','Aguardar confirmação oficial'],1],['Código de uso único',['Nunca pedir nem partilhar','Enviar por mensagem'],0]]]},
{id:'projecto',name:'Projecto final',short:'Projecto',mark:'A tua oferta',brief:'Prepara, verifica e guarda uma mini-oferta.',hint:'O que devo incluir?',recap:'Escreve para quem é a oferta, o problema, o benefício, o que inclui, quanto custa, o preço, o canal autorizado e a forma de entrega. Usa só exemplos fictícios.',pages:[
['Do problema à proposta','Uma oferta em 8 campos',['Para quem e porquê?','O que entregas?','Como e por quanto?'],['Escolhe um problema de um público específico. Usa apenas informação fictícia.','Explica o benefício em linguagem simples e limita a quantidade de trabalho. Evita prometer resultados.']],
['Uma oferta possível','Mercearias de Tete',['Preços repetidos → lista','20 artigos · PDF em 2 dias','500 MT · custos 320 MT'],['A loja perde tempo a repetir preços. Um catálogo permite partilhar a lista numa única resposta.','Propõe um PDF com vinte artigos em dois dias, pelo canal acordado após confirmação. Com trezentos e vinte de custos totais, sobram cento e oitenta meticais.']],
['Cria o rascunho','Usa dados fictícios',['Preenche oito campos','Confere preço e custos','Revê o canal e o prazo'],['Preenche a ficha abaixo. Não escrevas nomes de pessoas, contactos ou dados de pagamento.','O rascunho é guardado apenas neste navegador. Podes editar e guardar um ficheiro de texto sem enviar a proposta.']],
['Revisão final','Pronta para apresentar?',['Entrega bem definida','Preço cobre os custos','Autorização antes de enviar'],['Confere se a oferta está completa e se o preço ultrapassa os custos neste exercício.','Resolve as perguntas de revisão. Esta verificação não prevê procura nem garante uma venda.']]],
tasks:[[],[['Como abordar?',['Pedir autorização','Enviar em massa'],0],['Quando entregar?',['Com captura de ecrã','Após confirmação oficial'],1],['Que problema observaste?',['Faltam clientes','Repetem os preços'],1],['Que sinal justifica avançar?',['Elogiaram o desenho','Pediram orçamento','A venda está garantida'],1]]]}
]
export const names=['Problema','Público','Benefício','Escopo e prazo','Preço (MT)','Custos totais (MT)','Canal autorizado','Entrega']
export function verify(v){
 for(let j=0;j<8;j++){
  const s=String(v[j]??'').trim()
  if(j===4||j===5){if(!/^\d{1,6}$/.test(s))return j}
  else if(s.length<5||!/[a-zÀ-ÿ]/i.test(s)||/@|\d{7}/.test(s))return j
 }
 return Number(v[4])>Number(v[5])?-1:4
}
export function pricing(cost,hours,rate,fee,margin){
 if(![cost,hours,rate,fee,margin].every(x=>Number.isSafeInteger(x)&&x>=0&&x<=9999))throw Error('Valor inválido')
 return cost+hours*rate+fee+margin
}
export function download(v){
 return 'Mini-oferta • exercício fictício\n'+names.map((n,j)=>n+': '+v[j]).join('\n')+'\nDiferença prevista (MT): '+(v[4]-v[5])+'\n\nEnsaio com autorização\nQuando aconteceu este problema pela última vez? Como o resolveu e quanto custou?\nProposta de '+v[4]+' MT para '+v[3]+'. O que faria a seguir e porquê?\nAnota o próximo passo sem nomes nem contactos. Se a pessoa recusar, revê a oferta. Um pedido de orçamento indica interesse, sem garantir a venda.'
}
export function remember(box,key){
 const elements=[...box.querySelectorAll('select,input')]
 let data=[]
 try{data=JSON.parse(localStorage.getItem(key)||'[]')}catch{}
 elements.forEach((el,i)=>{
  if(typeof data?.[i]==='string')el.value=data[i].slice(0,140)
  el.addEventListener('input',()=>{
   try{localStorage.setItem(key,JSON.stringify(elements.map(e=>e.value)))}catch{box.querySelector('p').textContent='Sem espaço para guardar o rascunho.'}
  })
 })
}
export function task(m,i,box,respond){
 box.replaceChildren();box.hidden=i<2
 if(i<2)return
 const project=m.id==='projecto',fields=m.tasks[i-2],inputs=[]
 const add=(tag,text)=>{const e=document.createElement(tag);e.textContent=text;box.append(e);return e}
 add('strong',project?'Mini-oferta fictícia · sem dados pessoais':i===2?'Experimenta':'Verifica o que aprendeste')
 function field(name,opts,type='number'){
  const l=add('label',name),el=document.createElement(opts?'select':'input')
  if(opts){el.add(new Option('Escolhe…',''));opts.forEach((o,j)=>el.add(new Option(o,j)))}
  else{el.type=type;el.maxLength=140;el.autocomplete='off';if(type==='number'){el.min=0;el.max=999999}}
  el.required=true;l.append(el);inputs.push(el)
 }
 if(project)names.forEach((n,j)=>field(n,null,[4,5].includes(j)?'number':'text'))
 fields.forEach(([n,opts],j)=>{
  if(project&&i===3&&j===2)add('div','Caso fictício em Tete · Ontem, numa mercearia, a equipa repetiu os preços dez vezes. A gerente gostou da amostra do catálogo e pediu um orçamento por escrito para 20 artigos a 500 MT.')
  field(n,opts)
 })
 add('button',i===2?'Verificar prática':'Verificar desafio').type='submit'
 const result=add('p','');result.setAttribute('role','status')
 const values=()=>inputs.map(x=>x.value.trim())
 if(project){
  const b=add('button','Guardar oferta em texto');b.type='button'
  b.onclick=()=>{
   const v=values()
   if(verify(v)!==-1){result.textContent='Revê os oito campos e verifica se o preço cobre os custos.';return}
   const url=URL.createObjectURL(new Blob([download(v)],{type:'text/plain;charset=utf-8'}))
   const a=document.createElement('a');a.href=url;a.download='mini-oferta.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)
  }
  box.oninput=()=>{try{localStorage.setItem('lampmind-academia-mercado-v1:draft:projecto-2',JSON.stringify(values().slice(0,8)))}catch{}}
 }
 remember(box,'lampmind-academia-mercado-v1:draft:'+m.id+'-'+i)
 if(project&&i===3){
  try{const v=JSON.parse(localStorage.getItem('lampmind-academia-mercado-v1:draft:projecto-2'));names.forEach((_,j)=>{if(typeof v?.[j]==='string')inputs[j].value=v[j]})}catch{}
 }
 box.onsubmit=e=>{
  e.preventDefault()
  const v=values(),bad=project?verify(v):-1
  const j=fields.findIndex(([,opts,k],idx)=>Number(v[idx+(project?8:0)])!==k)
  const ok=bad<0&&j<0
  result.textContent=bad>=0?'Revê '+names[bad]+'. Usa descrições de pelo menos cinco caracteres, sem contactos, e um preço superior aos custos.':j>=0?'Revê '+fields[j][0]+'. '+m.recap:project?'Ficha completa. Diferença prevista de '+(v[4]-v[5])+' MT. Revê a clareza antes de usar.':m.id==='precos'&&i===3?'Correcto. 100 + 300 + 20 + 180 = 600 MT.':'Correcto. '+m.recap
  if(project&&i===3&&bad<0){
   if(j===2)result.textContent='Revê o que aconteceu ontem. A equipa teve de dar a mesma informação várias vezes. Nada indica que faltem clientes.'
   if(j===3)result.textContent='Revê a reacção da gerente. Um elogio diz pouco sobre o preço. Que passo concreto deu ela antes de decidir se paga?'
   if(ok)result.textContent='Diferença prevista de '+(v[4]-v[5])+' MT. O pedido de orçamento mostra interesse no preço. Ainda não houve venda. Guarda a oferta para ensaiar a conversa.'
  }
  if(!ok)inputs[bad>=0?bad:j+(project?8:0)].focus()
  if(ok&&m.id==='oferta'&&i===2)result.textContent='Proposta: organizo até 20 artigos num PDF por 500 MT, com um desenho próprio e uma revisão. Entrego dois dias após receber a lista confirmada. Abre o documento no telefone para verificar os preços.'
  respond(result.textContent,ok&&i===3)
 }
}

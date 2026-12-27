import {extra,remember} from './extra.mjs'
import {question} from './lesson.mjs'
export const title='Como começar a ganhar dinheiro na internet, mesmo sem experiência'
export const modules=[
 {id:'mercado',name:'Mercado digital',short:'Mercado',mark:'500 − 100',brief:'Transforma uma dificuldade numa oferta e calcula a margem.',pages:[
 ['Como se cria valor?','Do problema à entrega',['Problema → Oferta','↓ Cliente → Pagamento','↓ Entrega'],['O mercado digital junta quem precisa de uma solução e quem a pode entregar pela internet.','Começa por perceber a dificuldade. Diz ao cliente o que vais fazer, por quanto e até quando.','Depois de acordarem as condições, confirma o pagamento combinado e entrega o trabalho. A ordem pode variar com o acordo.']],
 ['Mercearia em Tete','500 − 100 = 400 MT',['Serviço · 500 MT','Custos directos · 100 MT','Margem bruta · 400 MT'],['Imagina uma mercearia em Tete. A equipa perde tempo a responder a perguntas repetidas sobre preços.','Propões um catálogo digital de vinte produtos por quinhentos meticais. A loja fornece fotos e preços. Entregas um PDF em dois dias.','Se a loja aceitar, com cem meticais de custos directos sobram quatrocentos de margem bruta. Ainda pode haver outras despesas. Não há garantia de venda.']],
 ['Faz as contas','Preço − custos directos',['Preço · 500 MT','Dados · 60 MT','Impressão de prova · 40 MT'],['Soma os custos necessários para este trabalho. Sessenta mais quarenta dá cem meticais.','Experimenta alterar o custo. O que acontece à margem se o custo ultrapassar o preço?']],
 ['Reconhece cada papel','Quem paga e porquê?',['Loja em Tete','Perguntas repetidas','Catálogo digital'],['Distingue quem contrata, a dificuldade que sente e a solução que propões.','Usa o preço de quinhentos meticais e o custo directo de cem. Indica a margem bruta.']]
 ]},
 {id:'procura',name:'Validar a procura',short:'Procura',mark:'3 perguntas',brief:'Distingue uma hipótese de um sinal real de procura.',pages:[
 ['Há procura?','Hipótese ou evidência?',['Observar → Perguntar','Escutar → Comparar','Só com consentimento'],['Uma ideia pode parecer útil e ainda assim não ter compradores. Procura sinais num local público, sem registar nomes ou contactos.','Pede autorização antes de entrevistar alguém. Aceita uma recusa. Evita mensagens em massa e não recolhas dados pessoais.']],
 ['Escuta antes de propor','Três perguntas',['O que aconteceu?','Como resolveu?','Que custo teve?'],['Pergunta quando foi a última vez que precisou de repetir os preços.','Depois pergunta como resolveu o problema e quanto tempo ou dinheiro gastou.','Num exemplo fictício, a loja mostrou uma lista e relatou dez pedidos de preços ontem. É um sinal da dificuldade. Não prova que pagará por um catálogo.']],
 ['Desenha uma oferta','Para quem e para quê?',['Público + problema','Benefício concreto','Preço a testar'],['Define um público e uma dificuldade observada. Por exemplo, mercearias que repetem preços.','Propõe um benefício verificável. Um catálogo para partilhar a lista de uma só vez. Quinhentos meticais é uma hipótese de preço.']],
 ['Compara duas ofertas','Qual testarias?',['A · Catálogo em PDF','B · Tabela editável','Justifica a escolha'],['Uma loja quer enviar uma lista estável. Outra muda os preços todos os dias.','Escolhe uma das ofertas para o cenário indicado e justifica com o que observaste. Não contactes ninguém.']]
 ]},
 ...extra
]
export const active=modules.filter(m=>m.pages?.length===4)
export function margin(price,cost){
 if(![price,cost].every(v=>Number.isInteger(v)&&v>=0&&v<=999999))throw Error('Usa valores inteiros entre 0 e 999 999 MT.')
 return price-cost
}
export function marketStep(id,i,q=null){
 const [topic,equation,rows,lines]=active.find(m=>m.id===id).pages[i]
 const second=id==='procura',explanation=lines.join(' ')
 let answer=null
 if(q!==null){
  const s=question(q).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
  const more=extra.find(m=>m.id===id)
  answer=more?more.recap:second?
   /pergunta|entrevist/.test(s)?'Com autorização, pergunta pela última ocorrência, pela solução usada e pelo custo. Evita sugerir a resposta.':
   /explic|sinal|prova|evid|procura|hipot/.test(s)?'“Todas as lojas querem isto” é um palpite. Dez pedidos de preço observados ontem são um sinal. Que prova falta? Saber se a loja aceita a oferta e o preço.':
   /spam|contact/.test(s)?'Não envies mensagens em massa. Pede consentimento e respeita a recusa.':null:
   /mercado digital|internet|nao percebi|nao entendi/.test(s)?'Mercado digital é trocar uma solução por valor usando a internet. Por exemplo, uma loja de Tete precisa partilhar preços. Podes criar-lhe um catálogo digital: ela recebe uma solução, tu recebes o preço acordado.':
   /cliente|oferta|problema/.test(s)?'A mercearia é o cliente. Repetir preços é a dificuldade. O catálogo em PDF é a oferta.':
   /explic|margem|lucro|cust|dinheiro/.test(s)?'Imagina 500 MT em notas. Separa 100 MT para os custos directos. Sobram 400 MT antes de outras despesas. E se os custos fossem 150 MT?':null
  answer??='Não encontrei uma resposta directa a essa dúvida na matéria desta aula. Escolhe uma pergunta sugerida ou pede para explicar de outra forma. Estas respostas são guiadas, não são IA livre.'
 }
 return {lesson:id,sequence:i,title:topic,equation,rows,explanation,answer,gesture:answer?'explain':['welcome','point','explain','ask'][i],voice:{locale:'pt-MZ',text:(answer||explanation).replace(/MT\b/g,'meticais')}}
}
export const roles=[
 ['Cliente',['A mercearia','O catálogo','O fornecedor de dados'],0],
 ['Problema',['Criar um PDF','Repetir preços','Cobrar 500 MT'],1],
 ['Oferta',['A loja','O custo dos dados','Catálogo de 20 produtos'],2],
 ['Margem bruta',['500 MT','400 MT','100 MT'],1]]
export const proposal=[
 ['Público',['Mercearias','Toda a gente'],0],
 ['Problema',['Querem ficar famosas','Repetem preços a cada pedido'],1],
 ['Benefício',['Partilhar a lista de uma vez','Garantir vendas'],0],
 ['Preço inicial',['500 MT a testar','500 MT já garantidos'],0]]
export const evidence=[
 ['Sinal legítimo',['Enviar publicidade em massa','Ouvir a loja com autorização','Copiar contactos'],1],
 ['O que é evidência?',['Todas vão pagar','Dez pedidos observados ontem'],1],
 ['Pergunta aberta',['Compraria, certo?','Como resolveu da última vez?'],1],
 ['Oferta',['A · Catálogo PDF','B · Tabela editável'],0],
 ['Porquê?',['Os preços mudam diariamente','A lista é estável e fácil de partilhar','É venda certa'],1]]
export function check(fields,values){
 const j=fields.findIndex(([,opts,k],i)=>!opts[values[i]]||values[i]!==k)
 if(fields===evidence&&j>=3&&values[3]===1&&values[4]===0)return -1
 if(fields===evidence&&values[3]===1&&j===3)return 4
 return j
}
export function activity(second,i,box,respond){
 box.replaceChildren();box.hidden=i<2
 if(i<2)return
 const add=(tag,text)=>{const el=document.createElement(tag);el.textContent=text;box.append(el);return el}
 const calc=!second&&i===2
 const fields=calc?['Preço (MT)','Custos directos (MT)']:i===2?proposal:second?evidence:roles
 add('strong',calc?'Experimenta outros valores':fields===evidence?'Escolhe a oferta A ou B e a situação que justifica a tua escolha.':fields===proposal?'Prepara uma proposta para a mercearia.':'Identifica os elementos do exemplo.')
 const inputs=fields.map((f,j)=>{
  const l=add('label',calc?f:f[0]),e=document.createElement(calc?'input':'select')
  e.required=true
  if(calc){e.type='number';e.min=0;e.max=999999;e.value=j?100:500}
  else{e.add(new Option('Escolhe…',''));f[1].forEach((x,n)=>e.add(new Option(x,n)))}
  l.append(e);return e
 })
 add('button',calc?'Calcular margem':'Verificar respostas').type='submit'
 const result=add('p','');result.setAttribute('role','status')
 remember(box,'lampmind-academia-mercado-v1:draft:'+(second?'procura':'mercado')+'-'+i)
 box.onsubmit=e=>{
  e.preventDefault()
  const vs=inputs.map(x=>Number(x.value))
  if(calc){
   const m=margin(...vs)
   result.textContent='Margem bruta de '+m+' MT. '+(m<0?'Os custos ultrapassam o preço.':m===0?'O preço só cobre os custos directos.':'Ainda falta considerar outras despesas.')
  }else{
   const j=check(fields,vs)
   result.textContent=j<0?(i===2?'Proposta coerente. Falta confirmar o interesse da loja.':second?'A justificação corresponde à oferta. A aceitação ainda precisa de confirmação.':'Correcto. A mercearia recebe o catálogo e a margem bruta é de 400 MT.'):'Revê «'+fields[j][0]+'». '+(fields===evidence?['Respeita o consentimento.','Procura um facto observado.','Deixa a pessoa contar o que fez.','Compara as opções.','A tabela permite alterar preços. O PDF serve uma lista estável.'][j]:fields===roles?['Quem contrataria?','Que tarefa se repete?','O que vais entregar?','Subtrai os custos directos.'][j]:'Usa a necessidade observada e evita promessas.')
   if(j>=0)inputs[j].focus()
  }
  respond(result.textContent,i===3&&check(fields,vs)===-1)
 }
}


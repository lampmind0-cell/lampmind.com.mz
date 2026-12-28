const $=id=>document.getElementById(id)
const stages=[...document.querySelectorAll('article')],tabs=[...document.querySelectorAll('nav button')],filters=[...document.querySelectorAll('.filters button')]
let filter=0
const tasks=[]
function step(i){
 stages.forEach((a,j)=>{a.hidden=i!==j;tabs[j].setAttribute('aria-current',i===j?'step':'false')})
 stages[i].querySelector('h2').focus()
 $('copied').textContent=''
}
tabs.forEach((b,i)=>b.onclick=()=>step(i))
document.querySelectorAll('.next').forEach((b,i)=>b.onclick=()=>step(i+1))
function title(){
 const name=$('name').value.trim()||'Lista de tarefas'
 $('title').textContent=name
 $('prompt').value='Cria uma lista de tarefas chamada «'+name+'» para a equipa de uma mercearia em Tete. Usa um ficheiro HTML com CSS e JavaScript locais, em português de Moçambique. Permite adicionar, concluir, reabrir e remover tarefas. Recusa tarefas vazias e repetidas. Inclui filtros Todas, Pendentes e Concluídas. Funciona com teclado e em telemóvel. Mantém tudo em memória, sem contas nem rede. Mostra como testar com duas tarefas e explica o código.'
}
$('name').oninput=title
$('copy').onclick=async()=>{
 try{await navigator.clipboard.writeText($('prompt').value);$('copied').textContent=' Pedido copiado.'}
 catch{$('prompt').focus();$('prompt').select();$('copied').textContent=' Texto seleccionado. Usa Copiar.'}
}
function render(){
 const open=tasks.filter(t=>!t.done).length
 $('count').textContent=open+' por fazer'
 $('result').textContent=''
 filters.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===filter)))
 const list=$('list');list.replaceChildren()
 for(const t of tasks){
  if(filter===1&&t.done||filter===2&&!t.done)continue
  const li=document.createElement('li'),label=document.createElement('label'),box=document.createElement('input'),remove=document.createElement('button')
  box.type='checkbox';box.checked=t.done
  box.onchange=()=>{t.done=box.checked;render();if(filter)filters[filter].focus();else list.querySelectorAll('input')[tasks.indexOf(t)].focus()}
  label.append(box,t.name);remove.textContent='Remover';remove.setAttribute('aria-label','Remover '+t.name)
  remove.onclick=()=>{tasks.splice(tasks.indexOf(t),1);render();$('task').focus()}
  li.append(label,remove);list.append(li)
 }
 const tests=[tasks.length===2,tasks.length===2&&open===1,filter===1&&open===1&&list.childElementCount===1]
 Array.from($('tests').children).forEach((li,i)=>li.classList.toggle('ok',tests[i]))
 if(!list.childElementCount)list.textContent=tasks.length?'Sem tarefas neste filtro.':'Adiciona a primeira tarefa.'
 $('notice').textContent=''
 return tests
}
filters.forEach((b,i)=>b.onclick=()=>{filter=i;render()})
$('entry').onsubmit=e=>{
 e.preventDefault()
 const name=$('task').value.trim().replace(/\s+/g,' ')
 if(!name||tasks.some(t=>t.name.toLowerCase()===name.toLowerCase())){$('notice').textContent='Escreve uma tarefa diferente.';return}
 tasks.push({name,done:false});$('task').value='';filter=0;render();$('task').focus()
}
$('check').onclick=()=>{
 const missing=render().indexOf(false)
 $('result').textContent=missing===-1?'Conseguiste! A tarefa concluída continua guardada na lista. Escolhe Todas para veres as duas.':['Deixa exactamente duas tarefas na lista.','Marca apenas uma das tarefas.','Escolhe Pendentes e verifica o que ficou visível.'][missing]
}
$('task').closest('aside').append(Object.assign(document.createElement('a'),{href:'#tests',textContent:'Ir para o exercício',onclick:e=>{e.preventDefault();step(2)}}))
$('back-name').onclick=()=>step(0)
$('back-prompt').onclick=()=>step(1)
$('practice').onclick=()=>$('task').focus()
tabs[0].setAttribute('aria-current','step');title();render()

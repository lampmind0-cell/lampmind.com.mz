import {makeDraft,validateDraft} from './document-model.mjs'
const contact=['Contacto profissional','Que contacto queres disponibilizar?','candidatura@example.invalid · Tete']
const first=['Formação','O que estudas ou acabaste de concluir?','12.ª classe · Tete · 2026']
const education=['Formação','Que formação é relevante para a vaga?','Curso de gestão de armazém · Beira · 2024']
export const variants={
 estudante:{name:'Primeiro emprego',hint:'Mostra o que aprendeste em aulas, projectos ou voluntariado.',fields:[
 ['Objectivo','Que oportunidade procuras?','Procuro o primeiro estágio em apoio administrativo. Gosto de organizar informação e trabalhar em equipa.'],
 first,
 ['Projectos e participação','Em que actividade contribuíste?','Feira escolar · 2026\nOrganizei as inscrições e conferi a lista de presenças com dois colegas.'],
 ['Competências e idiomas','Que tarefa sabes fazer e em que línguas?','Crio tabelas e filtros numa folha de cálculo. Comunico em português e sena.'],
 contact]},
 profissional:{name:'Com experiência',hint:'Destaca funções recentes e resultados que consigas explicar.',fields:[
 ['Perfil profissional','Qual é a tua área de experiência?','Assistente de logística com experiência na recepção de mercadoria e no controlo de stock.'],
 ['Experiência recente','Onde trabalhaste, em que função e quando?','Armazém Exemplo · Beira · 2023 a 2025\nAssistente de logística. Conferi guias de entrada e acompanhei inventários.'],
 ['Resultados','Que problema ajudaste a resolver?','Criei uma folha de conferência por lote. A equipa passou a identificar divergências antes de fechar o turno.'],
 ['Competências','Que ferramentas usas no trabalho?','Folhas de cálculo, tabelas dinâmicas e registos de inventário.'],
 education,contact]},
 tecnico:{name:'Perfil técnico',hint:'Apresenta projectos, ferramentas e formação técnica.',fields:[
 ['Especialidade','Em que área técnica trabalhas ou queres trabalhar?','Técnico de informática orientado para suporte e manutenção de equipamentos.'],
 ['Projecto técnico','Qual era o problema e como verificaste o resultado?','Laboratório de informática · Nampula · 2025\nOrganizei o inventário de computadores e validei os dados com a equipa.'],
 ['Ferramentas e métodos','Que ferramentas utilizaste e para quê?','Folhas de cálculo para inventário e registo de ocorrências para acompanhar pedidos.'],
 ['Experiência prática','Onde aplicaste estes conhecimentos?','Estágio curricular · 2025\nApoiei utilizadores e documentei pedidos resolvidos com supervisão.'],
 ['Formação técnica','Que qualificações podes comprovar?','Curso técnico de informática · Nampula · 2025'],
 contact]}
}
export function newCV(key){
 const d=makeDraft('cv')
 d.sections=variants[key].fields.map(([title],i)=>({...d.sections[i],title}))
 d.layout={font:'sans',spacing:'compact',margin:'normal',align:'left',breaks:[]}
 return validateDraft(d)
}
export function cvGuide(box,draft,commit,change,go,start){
 const standard=box.querySelector('.dg')
 const add=(p,tag,text='')=>{const n=document.createElement(tag);n.textContent=text;p.append(n);return n}
 const panel=document.createElement('section');panel.className='cv-guide';box.prepend(panel)
 const button=(p,text,fn)=>{const b=add(p,'button',text);b.type='button';b.onclick=fn;return b}
 const matches=Object.values(variants).find(v=>v.fields.length===draft.sections.length&&v.fields.every(([title],i)=>draft.sections[i].title===title))
 const empty=!['title','author','audience','objective','constraints'].some(k=>draft[k])&&draft.sections.every(s=>!s.body&&!s.figure)&&draft.sections.map(s=>s.title).join('|')===makeDraft('cv').sections.map(s=>s.title).join('|')
 if(!matches&&!empty){panel.remove();return null}
 standard.hidden=true
 let index=0,focusTarget,control
 function manual(){panel.remove();standard.hidden=false;standard.querySelector('h2').focus()}
 if(empty){
  focusTarget=add(panel,'h2','Qual é o teu percurso?');focusTarget.tabIndex=-1
  add(panel,'p','Escolhe uma estrutura de CV. Os exemplos são fictícios e não entram no documento.')
  for(const [k,v] of Object.entries(variants)){
   const b=button(panel,v.name,()=>{commit();start(newCV(k))});b.dataset.cv=k
   add(b,'small',v.hint)
  }
  button(panel,'Usar o modelo habitual',manual).className='secondary'
 }else{
  function show(i){
   index=i;panel.replaceChildren()
   add(panel,'small',matches.name+' · '+(i+1)+' de '+(matches.fields.length+1))
   const [label,q,example]=i===0?['Nome e função','Que nome e função queres destacar?','Candidato Exemplo · Assistente de loja']:matches.fields[i-1]
   const title=add(panel,'h2',q);title.id='cv-question';title.tabIndex=-1
   const hint=add(panel,'p','Exemplo fictício · '+example);hint.id='cv-example'
   control=add(panel,i?'textarea':'input');control.id='cv-answer';control.maxLength=i?2500:180
   control.setAttribute('aria-labelledby',title.id);control.setAttribute('aria-describedby',hint.id)
   control.value=i?draft.sections[i-1].body:draft.title
   const err=add(panel,'p');err.role='alert'
   control.oninput=()=>{if(i)draft.sections[i-1].body=control.value;else draft.title=control.value;err.textContent='';change()}
   const bar=add(panel,'div')
   if(i)button(bar,'Voltar',()=>{commit();show(i-1);focus()}).className='secondary'
   const next=button(bar,i===matches.fields.length?'Rever no editor':'Seguinte',()=>{
    if(!control.value.trim()){err.textContent='Escreve a tua resposta ou abre o editor para ajustar as secções.';control.focus();return}
    commit()
    if(i===matches.fields.length)go(2)
    else{show(i+1);focus()}
   })
   if(!i)control.onkeydown=e=>{if(!e.isComposing&&e.key==='Enter'){e.preventDefault();next.click()}}
   button(panel,'Editar secções livremente',()=>go(2)).className='secondary'
   button(panel,'Ver perguntas gerais',manual).className='secondary'
   add(panel,'small','Usa apenas informação verdadeira. Não incluas BI, morada completa ou dados bancários.')
   focusTarget=matchMedia('(pointer:coarse)').matches?title:control
  }
  show(0)
 }
 function focus(){focusTarget.focus({preventScroll:true});panel.scrollIntoView({block:'start',behavior:'instant'})}
 return {focus,refresh(){if(control)control.value=index?draft.sections[index-1].body:draft.title}}
}

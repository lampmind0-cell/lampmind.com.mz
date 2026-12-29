import {templateProject} from './website-gallery.mjs'
import {visualHTML} from './website-visual-state.mjs'
const groups={
 'Restauração':['restaurante','premium'],
 'Comércio e serviços':['retalho','oficina','clinica'],
 'Empresas e profissionais':['empresa','portfolio','engenharia','formacao']
}
const features={premium:'Interactivo · ementa e carrinho de demonstração',restaurante:'Ementa e apresentação',retalho:'Colecção de produtos',oficina:'Serviços da oficina',clinica:'Informação ao paciente',portfolio:'Portefólio visual',empresa:'Institucional',engenharia:'Projectos técnicos',formacao:'Percurso de formação'}
const estimate=id=>id==='premium'?'Pizzaria premium · estimativa após análise':'Estimativa desde 4 500 MT'
export function categories(root,rail,items){
 root.querySelector('.lm-categories')?.remove()
 if(!items)return
 const nav=document.createElement('div');nav.className='lm-categories';nav.setAttribute('aria-label','Tipos de negócio');nav.role='group'
 for(const [name,ids] of Object.entries({Todos:items.map(i=>i.id),...groups})){
  const b=document.createElement('button');b.type='button';b.textContent=name;b.className='lm-model-tab'
  b.onclick=()=>{
   for(const el of nav.children)el.setAttribute('aria-pressed',String(el===b))
   for(const el of rail.children)el.hidden=!ids.includes(el.dataset.model)&&el.dataset.model!=='website-medida'
   rail.scrollLeft=0
  }
  nav.append(b)
 }
 rail.before(nav);nav.firstChild.click()

}
export function accompany(item,trigger){
 const id=item?.id||'website-medida'
 const service=({technical:'engenharia',design:'design',document:'documento'})[item?.kind]||'website'
 const other=service!=='website'
 const price=other?'Sob orçamento':estimate(id)
 const d=document.createElement('dialog');d.className='lm-model-dialog lm-assisted'
 d.setAttribute('aria-label','Pedido de orçamento de '+service)
 d.innerHTML=`<header class="lm-model-dialog-header"><strong>LampMind · Websites</strong><button type="button" class="lm-model-close">Voltar</button></header>
 <div class="lm-model-dialog-body"><section><h2></h2><p></p></section>
 <form><strong></strong><p>Preço e prazo após análise.</p>
 <label>O que precisas?<textarea maxlength="700" rows="3" placeholder="Por exemplo, mostrar a ementa do meu café e receber pedidos."></textarea></label>
 <div class="lm-pair"><label>Nome<input name="name" autocomplete="name" required maxlength="150"></label><label>Empresa (opcional)<input name="company" maxlength="150"></label>
 <label>E-mail<input name="email" type="email" autocomplete="email" required maxlength="150"></label><label>Telefone (opcional)<input name="phone" type="tel" autocomplete="tel" maxlength="32"></label></div>
 <label>Como preferes ser contactado?<select><option>E-mail</option><option>Telefone</option><option>WhatsApp</option></select></label>
 <details open><summary>Como funciona a encomenda</summary>Depois do acordo, a LampMind prepara manualmente o link ePay. Começamos após confirmação da entrada de 50% ou do pagamento integral. A entrega não é imediata. Acompanhamos o projecto contigo até à aprovação e entrega. Se pagares uma entrada, liquida o saldo antes da entrega final.</details>
 <label><input type="checkbox" required> Autorizo o uso destes dados para analisar o pedido e contactar-me sobre esta encomenda.</label>
 <p role="status"></p><button class="lm-model-primary">Rever pedido</button></form></div>`
 const $=s=>d.querySelector(s),form=$('form'),status=$('[role=status]'),submit=$('form button'),text=$('textarea'),channel=$('select'),phone=$('[type=tel]')
 $('h2').textContent=item?item.brand||item.name:'Website sem modelo'
 $('section p').textContent=features[id]||'Descreve a tua ideia. A equipa ajuda-te a definir o estilo e as páginas.'
 $('form strong').textContent=price
 if(other){
  $('header strong').textContent='LampMind · '+(service==='documento'?'Documentos':service==='design'?'Design e imagens':'Engenharia e inovação')
  $('section p').textContent=item.description
  text.placeholder=service==='documento'?'Ex.: preciso de uma apresentação para uma formação.':service==='design'?'Ex.: preciso de um cartaz para a minha loja.':'Indica o desafio e o resultado que procuras.'
 }
 if(id==='premium')$('form strong').append(' · Referência de websites simples desde 4 500 MT.')
 const mail=document.createElement('a')
 mail.textContent='Abrir e-mail para enviar'
 mail.className='lm-model-primary'
 mail.hidden=true
 form.append(mail)
 status.textContent='Revê o resumo e envia-o pelo teu aplicativo de e-mail. Não há cobrança.'
 channel.onchange=()=>{phone.required=channel.selectedIndex>0;phone.parentNode.firstChild.data=phone.required?'Telefone':'Telefone (opcional)';phone.setCustomValidity('')}
 phone.oninput=()=>phone.setCustomValidity('')
 text.oninput=()=>{text.setCustomValidity('')}
 let dirty=false
 const edit=document.createElement('button'),summary=document.createElement('p')
 edit.type='button';edit.textContent='Corrigir';edit.className='lm-model-tab'
 summary.style.cssText='white-space:pre-line;overflow-wrap:anywhere'
 summary.tabIndex=-1
 const inputs=[...form.querySelectorAll(':scope > label,.lm-pair,small')]
 status.before(summary,edit)
 edit.hidden=true
 edit.onclick=()=>{
  mail.removeAttribute("href");summary.textContent='';edit.hidden=true
  inputs.forEach(el=>el.hidden=false)
  submit.hidden=false;status.textContent='Revê o resumo antes de enviar por e-mail.'
  form.querySelector('a').hidden=true
  text.focus()
 }
 form.oninput=()=>dirty=true
 const close=()=>{if(!dirty||confirm('Fechar o resumo? Guarda os dados antes de sair.'))d.close()}
 $('header button').onclick=close;d.oncancel=e=>{e.preventDefault();close()}
 d.onkeydown=e=>{if(e.key==='Escape'){e.stopPropagation();e.preventDefault();close()}}
 d.onclose=()=>{d.remove();trigger.focus()}
 form.onsubmit= e=>{
  e.preventDefault()
  const fields=Object.fromEntries(new FormData(form))
  if(!text.value.trim())text.setCustomValidity('Descreve o pedido.')
  if((phone.required||phone.value)&&!/^\+?[\d ()-]+$/.test(phone.value.trim())||phone.value&&phone.value.replace(/\D/g,'').length<7)phone.setCustomValidity('Revê o telefone.')
  if(!form.reportValidity())return
  if(!fields.name.trim()){status.textContent='Indica o teu nome.';return}
  summary.textContent=[service[0].toUpperCase()+service.slice(1)+' · '+$('h2').textContent,text.value.trim(),'Nome: '+fields.name.trim(),fields.company.trim()&&'Empresa: '+fields.company.trim(),'E-mail: '+fields.email,fields.phone&&'Telefone: '+fields.phone,'Contacto preferido: '+channel.value,'Autorizo o contacto para análise deste pedido.'].filter(Boolean).join('\n')
  mail.href='mailto:lampmind0@gmail.com?subject='+encodeURIComponent('Orçamento de '+service+' · '+$('h2').textContent)+'&body='+encodeURIComponent(summary.textContent)
  inputs.forEach(el=>el.hidden=true)
  edit.hidden=false;submit.hidden=true;mail.hidden=false
  status.textContent='Podes anexar imagens de referência ou outros ficheiros relevantes ao e-mail antes de o enviares. Confere os dados e carrega em Enviar no teu e-mail. Se não abrir, copia o resumo para lampmind0@gmail.com. Esta página não envia nem regista o pedido.'
  summary.focus()
 }
 const nav=document.createElement('div');nav.className='lm-view-switch';nav.role='group';nav.setAttribute('aria-label','Vista')
 const body=$('.lm-model-dialog-body'),panels=[$('section'),form]
 const select=i=>{
  body.dataset.panel=String(i)
  Array.from(nav.children).forEach((b,k)=>b.setAttribute('aria-pressed',String(k===i)))
  d.scrollTop=0
 }
 for(const [i,label] of ['Prévia','Pedido'].entries()){
  const b=document.createElement('button');b.type='button';b.className='lm-model-tab';b.textContent=label;b.onclick=()=>select(i);nav.append(b)
 }
 body.before(nav);select(0)
 const hint=document.createElement('strong');hint.className='lm-phone-price';hint.textContent=price;panels[0].append(hint)
 document.body.append(d);d.showModal()
 if(other){
  if(item.image){
   const art=document.createElement('img')
   art.src=item.image;art.alt=item.name;art.style.cssText='width:100%;height:auto;max-height:40vh;object-fit:contain'
   panels[0].append(art)
  }
  if(item.href){
   const editor=document.createElement('a')
   editor.className='lm-model-secondary';editor.textContent='Editar gratuitamente';editor.href=item.href
   editor.onclick=()=>!dirty||confirm('Abrir o editor sem guardar o pedido?')
   panels[0].append(editor)
  }
  if(item.custom){$('section p').textContent='Explica que documento pretendes e para que será usado.';select(1)}
 }else if(item){
  const frame=document.createElement('iframe');frame.title='Prévia navegável · '+item.name
  frame.setAttribute('sandbox',id==='premium'?'allow-scripts':'')
  $('section').append(frame)
  if(id==='premium')frame.src='./pizza-preview.html'
  else templateProject(id).then(p=>{if(d.open)frame.srcdoc=visualHTML(p)}).catch(()=>frame.replaceWith('Prévia indisponível.'))
 }
}

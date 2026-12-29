// Shared V7 domain preferences. Examples only: no registry lookup, price fetch, reservation or payment.
export const TLD_CHOICES=Object.freeze(['com','org','net','co.mz','com.mz','mz','tech']);
export const RENEWAL_LABELS=Object.freeze({direct:'Eu, directamente no fornecedor',lampmind:'LampMind, conforme proposta'});
export function brandSlug(brand=''){
 const s=String(brand??'').normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,63).replace(/-+$/,'');
 return s||'meu-negocio'
}
export function validDomainLabel(value){return typeof value==='string'&&/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(value)&&!value.startsWith('xn--')}
function alternativeNames(label,tld){
 if(!validDomainLabel(label)||!TLD_CHOICES.includes(tld))return [];
 const variants=['mz','online'].map(x=>{const s=label.slice(0,62-x.length).replace(/-+$/,'')+'-'+x;return {label:s===label?label.slice(0,58)+'-258':s,tld}});
 variants.push({label,tld:tld==='com'?'co.mz':'com'});
 const seen=new Set([label+'.'+tld]);return variants.filter(v=>{const key=v.label+'.'+v.tld;if(!validDomainLabel(v.label)||seen.has(key))return false;seen.add(key);return true})
}
export function createDomainPreference(initialBrand=''){
 let brand=brandSlug(initialBrand),label=brand,tld='com',choice='lampmind',renewal=null,manual=false;
 const snapshot=()=>({choice,label,tld,renewal,manual,valid:validDomainLabel(label),requested:validDomainLabel(label)?label+'.'+tld:'',lampmindExample:'https://lampmind.pages.dev/sites/'+brand,customExample:validDomainLabel(label)?'https://www.'+label+'.'+tld:''});
 function rows(){const s=snapshot();return choice==='custom'?[['Endereço pretendido',s.requested||'Nome a definir'],['Tipo de domínio','.'+s.tld+' · domínio próprio'],['Disponibilidade','Consulta necessária · não reservado'],['Registo (primeiro ano)','Valor a confirmar após consulta'],['Renovação anual','Valor a confirmar após consulta'],['Quem trata da renovação',RENEWAL_LABELS[s.renewal]||'Por escolher']]:[['Endereço','Endereço LampMind · '+s.lampmindExample+' (exemplo)'],['Registo e continuidade','Sem domínio próprio separado; condições e custos do serviço na proposta']]}
 return {
  snapshot,summaryRows:rows,quoteLines:()=>rows().map(([k,v])=>k+': '+v),
  setBrand(value){const next=brandSlug(value);if(next===brand)return false;brand=next;if(!manual)label=brand;return true},
  setChoice(value){if(!['lampmind','custom'].includes(value))return false;choice=value;return true},
  setLabel(value){if(typeof value!=='string')return false;label=value.trim().toLowerCase();manual=true;return true},
  setTld(value){if(!TLD_CHOICES.includes(value))return false;tld=value;return true},
  setRenewal(value){if(!Object.hasOwn(RENEWAL_LABELS,value))return false;renewal=value;return true},
  ready:()=>choice==='lampmind'||validDomainLabel(label)&&Object.hasOwn(RENEWAL_LABELS,renewal),
  suggestions:()=>alternativeNames(label,tld),chooseAlternative(v){if(!v||!validDomainLabel(v.label)||!TLD_CHOICES.includes(v.tld))return false;label=v.label;tld=v.tld;manual=true;return true},
  reset(value=initialBrand){brand=brandSlug(value);label=brand;tld='com';choice='lampmind';renewal=null;manual=false}
 }
}
const styles=`.lm-v7-domain-preferences{background:#fff;border:1px solid #cedae6;border-radius:12px;padding:14px;margin:12px 0;min-width:0}.lm-v7-domain-preferences h3{margin:0 0 8px;color:#173047}.lm-v7-domain-preferences p{margin:8px 0;color:#52677e}.lm-v7-domain-fields{display:grid;grid-template-columns:minmax(0,1fr) minmax(120px,.43fr);gap:12px;align-items:end}.lm-v7-domain-fields label{display:block!important;font-weight:650;margin:0!important;color:#173047}.lm-v7-domain-fields input,.lm-v7-domain-fields select{display:block;width:100%;min-width:0;min-height:44px;font:16px/1.4 system-ui,sans-serif;padding:9px;border:1px solid #b9c7ce;border-radius:6px;background:#fff;color:#183042;margin-top:4px}.lm-v7-domain-alternatives{display:flex;gap:8px;flex-wrap:wrap;margin:8px 0}.lm-v7-domain-alternatives button{min-height:44px;max-width:100%;overflow-wrap:anywhere;white-space:normal}.lm-v7-domain-renewal legend{font-weight:700;color:#173047}.lm-v7-domain-renewal label{display:flex!important;align-items:flex-start;gap:8px;padding:10px;border:1px solid #cedae6;border-radius:9px;cursor:pointer}.lm-v7-domain-renewal label:has(input:checked){background:#eef3fc;border-color:#709bd0}.lm-v7-domain-renewal label span{display:block;min-width:0}.lm-v7-domain-renewal label small{display:block;color:#52677e;margin-top:4px;font-weight:400}.lm-v7-domain-status{padding:9px 10px;border-radius:7px;background:#f3f6fa;color:#173047!important;font-weight:650}.lm-v7-domain-error{color:#a02828!important;font-weight:650}.lm-v7-domain-example-note{display:block;color:#52677e;font-size:.8rem;margin-top:4px}@media(max-width:500px){.lm-v7-domain-fields{grid-template-columns:minmax(0,1fr)}}`;
const node=(tag,text='',cls='')=>{const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e};
function labelFor(id,text){const l=node('label',text);l.htmlFor=id;return l}
export function installV7Domain({group,customValue,lampmindValue,readBrand,onChange}){
 const panel=document.getElementById('lm-review-domain'),state=createDomainPreference(readBrand());
 const originalRadios=[...panel.querySelectorAll('input[name="'+group+'"]')];
 const cards=[...panel.querySelectorAll('.lm-domain-comparison article')],codes=cards.map(x=>x.querySelector('code'));
 const style=node('style',styles);panel.prepend(style);
 for(const c of codes){c.after(node('small','Exemplo de endereço · não atribuído nem verificado','lm-v7-domain-example-note'))}
 if(cards[0])cards[0].querySelector('p:last-of-type').textContent='Registo: sem domínio próprio separado. Alojamento, manutenção e condições de continuidade: confirmar na proposta.';
 if(cards[1])cards[1].querySelector('p:last-of-type').textContent='Registo no primeiro ano e renovação anual: valores a confirmar após consulta. Titularidade do cliente e eventuais custos de gestão definidos na proposta.';
 const box=node('section','','lm-v7-domain-preferences');box.id='lm-v7-domain-preferences';
 box.append(node('h3','Personaliza o endereço'));
 const fields=node('div','','lm-v7-domain-fields'),first=labelFor('lm-v7-domain-label','Nome do domínio'),input=node('input');
 input.id='lm-v7-domain-label';input.maxLength=63;input.placeholder='Ex.: meu-negocio';input.autocomplete='off';input.spellcheck=false;input.setAttribute('aria-describedby','lm-v7-domain-hint');
 first.append(input);const second=labelFor('lm-v7-domain-tld','Extensão'),select=node('select');select.id='lm-v7-domain-tld';
 for(const t of TLD_CHOICES){const opt=node('option','.'+t);opt.value=t;select.append(opt)}
 second.append(select);fields.append(first,second);box.append(fields);
 const hint=node('p','Usa letras, números ou hífen. Sem www, pontos ou extensão. As extensões são preferências, não disponibilidade confirmada.');hint.id='lm-v7-domain-hint';box.append(hint);
 const availability=node('p','','lm-v7-domain-status');availability.setAttribute('role','status');availability.id='lm-v7-domain-availability';box.append(availability);
 box.append(node('strong','Alternativas para consulta (não verificadas)'));
 const options=node('div','','lm-v7-domain-alternatives');options.id='lm-v7-domain-alternatives';box.append(options);
 const renewal=node('fieldset','','lm-v7-domain-renewal');renewal.append(node('legend','Quem deve tratar e pagar a renovação anual?'));
 const renewalRadios=[];
 for(const [value,description] of [
  ['direct','Tens controlo directo da conta e pagas ao fornecedor. Deves acompanhar avisos, prazo e renovação para não perder o domínio.'],
  ['lampmind','A LampMind poderá acompanhar avisos e renovação. O valor do serviço, a titularidade e a responsabilidade ficam claros na proposta; não há cobrança automática aqui.']
 ]){const l=node('label'),r=node('input');r.type='radio';r.name='lm-v7-renewal';r.value=value;r.id='lm-v7-renewal-'+value;const text=node('span'),title=node('strong',RENEWAL_LABELS[value]),details=node('small',description);text.append(title,details);l.append(r,text);renewal.append(l);renewalRadios.push(r)}
 box.append(renewal);const error=node('p','','lm-v7-domain-error');error.id='lm-v7-domain-error';error.setAttribute('role','alert');box.append(error);
 const anchor=panel.querySelector('fieldset');if(anchor)anchor.after(box);else panel.append(box);
 function render(sync=false){
  const s=state.snapshot();box.hidden=s.choice!=='custom';if(sync||input.value==='')input.value=s.label;select.value=s.tld;
  for(const r of originalRadios)r.checked=r.value===(s.choice==='custom'?customValue:lampmindValue);
  for(const r of renewalRadios)r.checked=r.value===s.renewal;
  codes[0].textContent=s.lampmindExample;codes[1].textContent=s.customExample||'Indica um nome válido';
  availability.textContent=s.valid?'Consulta necessária · '+s.requested+' ainda não foi verificado. Registo e renovação anual: valores a confirmar.':'Indica um nome válido para preparar a consulta. Nenhuma disponibilidade foi verificada.';
  options.replaceChildren();for(const v of state.suggestions()){const b=node('button',v.label+'.'+v.tld);b.type='button';b.setAttribute('aria-label','Escolher '+v.label+'.'+v.tld+' (não verificado)');b.onclick=()=>{state.chooseAlternative(v);changed(true)};options.append(b)}
 }
 function changed(sync=false){error.textContent='';render(sync);onChange?.()}
 for(const r of originalRadios)r.addEventListener('change',()=>{if(r.checked){state.setChoice(r.value===customValue?'custom':'lampmind');changed(true)}});
 input.addEventListener('input',()=>{state.setLabel(input.value);changed()});input.addEventListener('change',()=>{state.setLabel(input.value);changed(true)});
 select.addEventListener('change',()=>{state.setTld(select.value);changed()});
 for(const r of renewalRadios)r.addEventListener('change',()=>{if(r.checked){state.setRenewal(r.value);changed()}});
 const selected=originalRadios.find(x=>x.checked);if(selected?.value===customValue)state.setChoice('custom');render(true);
 return {
  refresh(){const updated=state.setBrand(readBrand());if(updated)render(!state.snapshot().manual)},
  ready:state.ready,summaryRows:state.summaryRows,quoteLines:state.quoteLines,snapshot:state.snapshot,
  validateForQuote(){if(state.ready()){error.textContent='';return true}const s=state.snapshot();error.textContent=!s.valid?'Indica um nome válido para o domínio, sem www nem extensão.':'Escolhe quem deverá tratar e pagar a renovação anual.';(!s.valid?input:renewalRadios[0])?.focus();return false},
  reset(){state.reset(readBrand());error.textContent='';render(true)}
 }
}

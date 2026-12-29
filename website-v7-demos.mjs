// Demo-only customer preview. Reuses the selected editor's existing sandboxed local website.
const CSS=`
.lm-v7-demos-dashboard,.lm-v7-demos-login{font:inherit;color:#172738}
.lm-v7-demos-login[hidden],.lm-v7-demos-dashboard[hidden],.lm-v7-demos-pane[hidden],.lm-v7-demos-widget[hidden],.lm-v7-demos-open[hidden]{display:none!important}
.lm-v7-demos-site{min-width:0;position:relative;border:1px solid #ced8e4;border-radius:10px;overflow:hidden;background:#e8edf3}
.lm-v7-demos-caption{display:flex;align-items:center;justify-content:space-between;gap:.5rem;padding:.7rem .85rem;background:white;border-bottom:1px solid #d9e2ec;font-size:13px;font-weight:650}
.lm-v7-demos-caption span{font-size:12px;color:#63748a;font-weight:400}
.lm-v7-demos-screen{position:relative;height:clamp(430px,62vh,680px);overflow:hidden;background:white}
.lm-v7-demos-screen iframe[hidden]{display:none!important}.lm-v7-demos-screen iframe{display:block;width:100%;height:100%;border:none;background:white}
.lm-v7-demos-widget{position:absolute;z-index:2;right:12px;bottom:12px;width:min(330px,calc(100% - 24px));max-height:calc(100% - 24px);overflow:auto;padding:12px;background:#fff;box-shadow:0 8px 26px #1727384d;border:1px solid #cbd7e5;border-radius:13px}
.lm-v7-demos-widget #lm-v7-demo-chat header{background:#102b4c;color:white;padding:12px;border-radius:8px;margin-bottom:8px;display:grid;gap:2px}
.lm-v7-demos-widget #lm-v7-demo-chat header small{color:#e1eaf4}
.lm-v7-demos-widget #lm-v7-demo-log{max-height:190px;overflow:auto}
.lm-v7-demos-widget .toolbar{display:flex;flex-wrap:wrap;gap:6px}
.lm-v7-demos-widget button{font-size:12px;min-height:34px;padding:5px 8px;white-space:normal}
.lm-v7-demos-open{position:absolute;z-index:3;right:13px;bottom:14px;border-radius:22px!important;background:#102b4c!important;color:#fff!important;padding:10px 15px!important;min-height:44px;box-shadow:0 3px 10px #1727384d}
.lm-v7-demos-close{float:right;min-height:32px!important}
.lm-v7-demos-assistant .lm-v7-assistant-grid{grid-template-columns:minmax(225px,.72fr) minmax(0,1.55fr)}
.lm-v7-demos-login{max-width:445px;margin:15px auto;padding:22px;border:1px solid #d6e0eb;border-radius:11px;background:#fff}
.lm-v7-demos-login h3{margin:0 0 10px;font-size:22px}
.lm-v7-demos-field{margin:10px 0;display:grid;gap:5px}
.lm-v7-demos-fake{border:1px solid #d2dce7;background:#f1f5f9;padding:10px;border-radius:6px;font-weight:500}
.lm-v7-demos-primary{background:#102b4c!important;color:white!important;border-color:#102b4c!important;font-weight:650}
.lm-v7-demos-dashboard{border:1px solid #d6e0eb;border-radius:10px;overflow:hidden;background:#f3f6fa}
.lm-v7-demos-head{background:#102b4c;color:white;padding:16px;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
.lm-v7-demos-head small{display:block;color:#d9e5f2}
.lm-v7-demos-admin-grid{display:grid;grid-template-columns:185px minmax(0,1fr)}
.lm-v7-demos-nav{display:flex;flex-direction:column;padding:12px;gap:5px;background:#fff;border-right:1px solid #d9e2ec}
.lm-v7-demos-nav button{text-align:left;white-space:normal;width:100%}
.lm-v7-demos-nav button[aria-current="page"]{background:#e5effc;color:#102b4c;border-color:#91b3df;font-weight:700}
.lm-v7-demos-main{min-width:0;padding:15px}
.lm-v7-demos-metrics{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:0 0 15px}
.lm-v7-demos-metrics div{background:white;border:1px solid #d6e0eb;border-radius:8px;padding:12px;display:grid;gap:4px}
.lm-v7-demos-metrics strong{font-size:21px}.lm-v7-demos-metrics small{color:#64748b}
.lm-v7-demos-pane{background:white;border:1px solid #d6e0eb;border-radius:8px;padding:14px;min-width:0}
.lm-v7-demos-pane h3{margin-top:0;font-size:18px}
.lm-v7-demos-main .lm-owner-demo-grid{display:block!important}
.lm-v7-demos-main .lm-owner-demo-brand,.lm-v7-demos-main .lm-owner-demo-tabs{display:none!important}
.lm-v7-demos-table{width:100%;border-collapse:collapse;font-size:13px;overflow-wrap:anywhere}
.lm-v7-demos-table td,.lm-v7-demos-table th{border-bottom:1px solid #e0e8f1;text-align:left;padding:9px 6px}
.lm-v7-demos-table td select{max-width:100%;min-width:0}
.lm-v7-demos-table .lm-demo-actions{text-align:right}
.lm-v7-demos-note{font-size:12px;color:#63748a}
.lm-v7-demos-pane .toolbar{display:flex;gap:8px;flex-wrap:wrap}
@media(max-width:820px){.lm-v7-demos-assistant .lm-v7-assistant-grid,.lm-v7-demos-admin-grid{grid-template-columns:1fr}.lm-v7-demos-nav{flex-direction:row;flex-wrap:wrap;border-right:0;border-bottom:1px solid #d9e2ec}.lm-v7-demos-nav button{width:auto}.lm-v7-demos-metrics{grid-template-columns:repeat(3,minmax(0,1fr))}.lm-v7-demos-screen{height:520px}}
@media(max-width:445px){.lm-v7-demos-main{padding:8px}.lm-v7-demos-pane{padding:8px}.lm-v7-demos-metrics{grid-template-columns:1fr}.lm-v7-demos-screen{height:460px}.lm-v7-demos-widget{right:6px;bottom:6px;width:calc(100% - 12px);padding:8px}.lm-v7-demos-table td,.lm-v7-demos-table th{padding:6px 2px;font-size:12px}}
`;
const node=(tag,txt='',cls='')=>{const n=document.createElement(tag);if(txt)n.textContent=txt;if(cls)n.className=cls;return n};
const button=(txt,on,cls='')=>{const n=node('button',txt,cls);n.type='button';if(on)n.addEventListener('click',on);return n};
function makeSite(previewId,title){
 const site=node('div','','lm-v7-demos-site'),caption=node('div','','lm-v7-demos-caption'),screen=node('div','','lm-v7-demos-screen'),frame=node('iframe'),unavailable=node('p','Prévia do modelo indisponível.');
 caption.append(node('strong',title),node('span','Modelo escolhido · demonstração'));
 frame.title=title;frame.setAttribute('referrerpolicy','no-referrer');
 screen.append(frame,unavailable);site.append(caption,screen);
 function sync(){
  const source=document.getElementById(previewId),doc=source?.getAttribute('srcdoc'),src=source?.getAttribute('src');
  // Only reuse an existing local editor preview, with same sandbox boundary.
  const validDoc=typeof doc==='string'&&doc.length>0,validBlob=!validDoc&&typeof src==='string'&&src.startsWith('blob:');
  if(!validDoc&&!validBlob){frame.hidden=true;unavailable.hidden=false;return}
  frame.hidden=false;unavailable.hidden=true;
  const sandbox=source.getAttribute('sandbox')==='allow-scripts'?'allow-scripts':'';
  if(frame.getAttribute('sandbox')!==sandbox)frame.setAttribute('sandbox',sandbox);
  if(validDoc&&frame.getAttribute('srcdoc')!==doc){frame.removeAttribute('src');frame.setAttribute('srcdoc',doc)}
  else if(validBlob&&frame.getAttribute('src')!==src){frame.removeAttribute('srcdoc');frame.setAttribute('src',src)}
 }
 return{site,screen,sync};
}
const ROLES=Object.freeze({owner:'Proprietário',editor:'Editor de conteúdo',orders:'Operador de encomendas'});
const RIGHTS=Object.freeze({owner:'Conteúdo, produtos, encomendas, equipa e configurações.',editor:'Conteúdo e produtos; não gere equipa nem pagamentos.',orders:'Encomendas e clientes; não gere conteúdo, equipa nem pagamentos.'});
export function rowsForDemo(project){
 if(!project)return [];
 if(Array.isArray(project.products))return project.products.map(p=>[String(p.name||'Produto'),Array.isArray(p.prices)?p.prices.map((v,i)=>[24,30,36][i]+' cm: '+v+' MT').join(' · '):'Por definir']);
 const cards=(project.sections||[]).filter(s=>s.visible&&Array.isArray(s.cards)).flatMap(s=>s.cards);
 return cards.map(c=>[String(c.title||'Produto ou serviço'),c.price&&typeof c.price.amount==='string'?c.price.amount.replace('.',',')+' '+(c.price.currency==='MZN'?'MT':String(c.price.currency||'')):'Por definir']);
}
function fillTable(table,head,rows){const th=node('thead'),hr=node('tr');head.forEach(t=>hr.append(node('th',t)));th.append(hr);const tb=node('tbody');for(const row of rows){const tr=node('tr');for(const value of row)tr.append(node('td',String(value)));tb.append(tr)}table.replaceChildren(th,tb)}
export function installV7Demos({readProject,previewId,state,go}){
 const $=id=>document.getElementById(id),assistant=$('lm-v7-assistant'),admin=$('lm-customer-admin-demo'),chat=$('lm-v7-demo-chat'),chatBox=chat?.parentElement,legacy=admin?.querySelector('.lm-owner-demo-grid');
 if(!assistant||!admin||!chat||!chatBox||!legacy)return{render(){},reset(){}};
 if(!document.getElementById('lm-v7-demos-style')){const style=node('style',CSS);style.id='lm-v7-demos-style';document.head.append(style)}
 assistant.classList.add('lm-v7-demos-assistant');
 const assistantSite=makeSite(previewId,'Pré-visualização do teu website'),widget=node('div','','lm-v7-demos-widget');
 let open=true,priorKind=null;
 const openButton=button('Abrir assistente',()=>{open=true;showWidget()},'lm-v7-demos-open'),closeButton=button('Fechar',()=>{open=false;showWidget()},'lm-v7-demos-close');
 widget.append(closeButton,chat);assistantSite.screen.append(widget,openButton);chatBox.append(assistantSite.site);
 function showWidget(){const selected=state.kind()!=='none';widget.hidden=!selected||!open;openButton.hidden=!selected||open}
 const login=node('section','','lm-v7-demos-login'),dashboard=node('section','','lm-v7-demos-dashboard');
 dashboard.hidden=true;
 login.append(node('small','ACESSO DE DEMONSTRAÇÃO','lm-v7-demos-note'),node('h3','Entrar no painel de administração'),node('p','Esta conta é fictícia, não introduzas dados reais.'));
 for(const [label,value] of [['Conta de exemplo','gestor@example.invalid'],['Palavra-passe fictícia','•••••••• (preenchida para o exemplo)']]){const field=node('div','','lm-v7-demos-field');field.append(node('strong',label),node('span',value,'lm-v7-demos-fake'));login.append(field)}
 let logged=false,active='overview',team=[],serial=0;
 const loginIn=button('Entrar na demonstração',()=>{logged=true;showLogin();choose(state.sample()?'orders':'overview');paint()},'lm-v7-demos-primary');login.append(loginIn);
 const head=node('header','','lm-v7-demos-head'),brand=node('strong'),headText=node('div'),logout=button('Sair da demonstração',()=>{logged=false;showLogin()});
 headText.append(brand,node('small','Painel de administração · demonstração'));head.append(headText,logout);
 const shell=node('div','','lm-v7-demos-admin-grid'),nav=node('nav','','lm-v7-demos-nav'),main=node('div','','lm-v7-demos-main');
 nav.setAttribute('aria-label','Menu de demonstração');shell.append(nav,main);dashboard.append(head,shell);
 const metrics=node('div','','lm-v7-demos-metrics');
 const metricsLabels=['Produtos / serviços','Pedidos de exemplo','Membros de exemplo'],metricValues=metricsLabels.map(label=>{const card=node('div'),val=node('strong','0');card.append(node('small',label),val);metrics.append(card);return val});
 main.append(metrics);
 const panes={},navButtons={};
 for(const [key,title] of [['overview','Website'],['products','Produtos e preços'],['orders','Encomendas'],['customers','Clientes'],['team','Equipa e permissões'],['account','Minha conta']]){
  const tab=button(title,()=>choose(key));navButtons[key]=tab;nav.append(tab);
  const p=node('section','','lm-v7-demos-pane');p.hidden=true;panes[key]=p;main.append(p);
 }
 const adminSite=makeSite(previewId,'O teu website');
 panes.overview.append(node('h3','O teu website'),node('p','Estado: prévia não publicada. Poderás actualizar conteúdos no painel após a publicação, conforme a proposta.'),adminSite.site,button('Voltar à edição visual',()=>go(5),'lm-v7-demos-primary'));
 const productTable=node('table','','lm-v7-demos-table');
 panes.products.append(node('h3','Produtos e preços'),node('p','Dados actuais da tua prévia. Para gerir os produtos, volta ao estúdio de edição.'),productTable,button('Editar produtos e preços',()=>$('lm-owner-edit-sections').click(),'lm-v7-demos-primary'));
 // Keep original sample order and role elements, with their existing event handlers.
 // Move the whole legacy pane to the Encomendas view so every previously wired ID survives.
 panes.orders.append(legacy);
 const customersTable=node('table','','lm-v7-demos-table'),customersEmpty=node('p','Nenhum cliente nesta prévia.');
 panes.customers.append(node('h3','Dados dos clientes'),node('p','Exemplos ilustrativos apenas. Nenhum dado pessoal é recolhido.'),customersEmpty,customersTable);
 const teamTable=node('table','','lm-v7-demos-table'),teamStatus=node('p','','lm-v7-demos-note');
 function newTeam(){team=[{id:0,name:'Proprietário (exemplo)',role:'owner'}];serial=0}
 function drawTeam(){
  const thead=node('thead'),tr=node('tr');['Membro de exemplo','Cargo','Pode aceder',''].forEach(t=>tr.append(node('th',t)));thead.append(tr);
  const tbody=node('tbody');team.forEach(member=>{const row=node('tr'),rtd=node('td'),access=node('td',RIGHTS[member.role]),actions=node('td','','lm-demo-actions');row.append(node('td',member.name),rtd,access,actions);
   if(member.id===0){rtd.textContent=ROLES.owner;actions.textContent='Titular'}
   else{const select=node('select');select.setAttribute('aria-label','Cargo de '+member.name);for(const role of ['editor','orders']){const opt=node('option',ROLES[role]);opt.value=role;select.append(opt)}select.value=member.role;select.addEventListener('change',()=>{if(['editor','orders'].includes(select.value)){member.role=select.value;access.textContent=RIGHTS[member.role];teamStatus.textContent='Permissão actualizada apenas nesta demonstração.'}});rtd.append(select);actions.append(button('Retirar',()=>{team=team.filter(x=>x.id!==member.id);drawTeam()}))}
   tbody.append(row);
  });teamTable.replaceChildren(thead,tbody);metricValues[2].textContent=String(team.length);addMember.disabled=team.length>=5;
 }
 const addMember=button('Adicionar membro de exemplo',()=>{if(team.length>=5)return;serial++;team.push({id:serial,name:'Colaborador '+serial+' (exemplo)',role:'editor'});drawTeam();teamStatus.textContent='Membro fictício adicionado. Nenhum convite foi enviado.'},'lm-v7-demos-primary');
 panes.team.append(node('h3','Equipa e permissões'),node('p','Experimenta adicionar, retirar e alterar o cargo. As permissões apenas ilustram o que cada pessoa poderá ver.'),teamTable,addMember,teamStatus);
 const passwordStatus=node('p','Nenhuma palavra-passe é solicitada nem alterada de verdade.','lm-v7-demos-note'),confirmPassword=button('Confirmar mudança fictícia',()=>{passwordStatus.textContent='Mudança demonstrada. Nenhuma credencial real foi criada ou alterada.';confirmPassword.hidden=true});confirmPassword.hidden=true;
 panes.account.append(node('h3','Minha conta'),node('p','Conta fictícia: gestor@example.invalid'),button('Demonstrar mudança de palavra-passe',()=>{passwordStatus.textContent='Num painel activo confirmarias a identidade. Aqui não são recebidas credenciais.';confirmPassword.hidden=false},'lm-v7-demos-primary'),confirmPassword,passwordStatus);
 const actions=admin.querySelector('.lm-v7-actions');admin.insertBefore(login,actions||null);admin.insertBefore(dashboard,actions||null);
 // Existing forward/back toolbar is not hidden by the demo login.
 function showLogin(){login.hidden=logged;dashboard.hidden=!logged}
 function choose(key){if(!Object.hasOwn(panes,key))return;active=key;for(const k of Object.keys(panes)){panes[k].hidden=k!==key;if(k===key)navButtons[k].setAttribute('aria-current','page');else navButtons[k].removeAttribute('aria-current')}if(key==='orders')$('lm-owner-tab-orders').click();if(key==='overview'&&logged)adminSite.sync()}
 function paint(){const project=readProject();const rows=rowsForDemo(project),sample=state.sample();brand.textContent=project?.brand||'O teu negócio';metricValues[0].textContent=String(rows.length);metricValues[1].textContent=sample?'1':'0';fillTable(productTable,['Produto ou serviço','Preço'],rows.length?rows:[['Ainda não existem produtos ou serviços','—']]);customersEmpty.hidden=!!sample;customersTable.hidden=!sample;if(sample)fillTable(customersTable,['Cliente','Local','Pedido'],[['Cliente de exemplo','Tete (exemplo)',sample.item]]);drawTeam();if(active==='overview'&&logged)adminSite.sync()}
 newTeam();showLogin();choose('overview');
 return{
  render(step){if(step===6){assistantSite.sync();const k=state.kind();if(priorKind!==k){open=k!=='none';priorKind=k}showWidget()}if(step===7){showLogin();paint();if(logged){if(state.sample()&&active==='overview')choose('orders');else choose(active)}}},
  reset(){logged=false;priorKind=null;open=true;newTeam();teamStatus.textContent='';passwordStatus.textContent='Nenhuma palavra-passe é solicitada nem alterada de verdade.';confirmPassword.hidden=true;showLogin();choose('overview');showWidget()}
 }
}

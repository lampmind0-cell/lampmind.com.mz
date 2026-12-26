(()=>{'use strict';
const norm=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
// Only public, reviewed destinations. No scraping, no account or application records.
const pages=[
['Início','Áreas','Visão geral da LampMind','#inicio','home principal começo accueil inicio'],
['Loja','Áreas','Catálogo de produtos digitais','#loja','marketplace comprar produtos ofertas catálogo store shop boutique tienda'],
['Guardados neste dispositivo','Acções','Abre a lista local deste navegador; não sincroniza dados','#guardados','favoritos saved bookmarks guardados lista'],
['Biblioteca gratuita','Áreas','E-books gratuitos na Loja','#biblioteca','livros leitura pdf descarregar gratuitos download library bibliotheque biblioteca'],
['AI Studio','Áreas','Editores locais gratuitos; IA generativa ainda indisponível','#studio','inteligência artificial editor ferramentas criar'],
['Editor de websites','Ferramentas','Cria, personaliza, testa e exporta HTML gratuitamente','./website-studio.html','página site construção design html portefólio landing page'],
['Editor de ementas','Ferramentas','Personaliza a ementa, preços, imagens e testa pedidos sem pagamento','./restaurante-studio.html','restaurante pizzaria ementa menu interactivo cartas pratos reservas restaurant menu editor'],
['Soluções digitais e engenharia','Áreas','Conhece as soluções, ferramentas e formação LampMind','/solucoes/','solucoes digitais engenharia ferramentas formacao digital solutions solutions numeriques soluciones digitales'],
['Serviços técnicos','Serviços','Conhece as opções de apoio técnico e formação','./technical-services.html','servicos tecnicos formacao tecnica plc comandos electricos technical services'],
['Criar um chatbot básico','Ferramentas','Editor de chatbots: FAQ local: sem IA generativa nem integração de canais','./chatbot-studio.html','editor de chatbots assistente bot atendimento faq respostas whatsapp instagram telegram'],
['Editor de documentos','Ferramentas','Prepara, edita e descarrega documentos','./document-studio.html','relatório monografia proposta currículo carta ebook apresentação slides folha cálculo word documento'],
['Designer gráfico','Ferramentas','Edita composições gráficas e exporta PNG','./media-studio.html','imagem foto convite panfleto cartaz flyer poster post capa banner publicidade design'],
['Serviços profissionais','Áreas','Conhece serviços e prepara uma estimativa','#servicos','engenharia automação iot modelação 3d suporte projecto orçamento investigação prototipagem'],
['Projectos de engenharia','Serviços','Conhece a oferta de concepção, dimensionamento e documentação','#servicos','engenharia projectos dimensionamento planeamento técnico'],
['Software de simulação','Serviços','Conhece a oferta de simuladores eléctricos, energéticos, industriais e educativos','#servicos','software simulador simulação indústria energia'],
['Automação e IoT','Serviços','Conhece a oferta de sensores, actuadores, monitorização e controlo','#servicos','automação iot sensor actuador plc monitorização'],
['Modelação 3D','Serviços','Conhece a oferta de modelos e ambientes virtuais','#servicos','modelagem blender 3d protótipos ambientes virtuais'],
['Documentos de todos os tipos','Serviços','Conhece a oferta de relatórios, propostas, currículos e manuais','#servicos','relatório proposta currículo manual documento'],
['Investigação e prototipagem','Serviços','Conhece a oferta de provas de conceito e validação técnica','#servicos','investigação prototipagem prova de conceito testes validação'],

['Criação de websites','Serviços','Website profissional desde 4 500 MZN · estimativa de orçamento; contratação indisponível','./servicos-digitais.html?servico=website','planear site website profissional preço orçamento cotação website site domínio hospedagem alojamento cloudflare manutenção publicação criação criar'],
['Criação de chatbots','Serviços','Chatbot FAQ desde 2 000 MZN · estimativa de orçamento; contratação indisponível','./servicos-digitais.html?servico=chatbot','simular orçamento estimar orçamento planear chatbot profissional preço orçamento cotação chatbot bot atendimento canal whatsapp instagram telegram criação criar'],
['Configurador de serviços digitais','Ferramentas','Estimativa local; sem contratação ou pagamento','./servicos-digitais.html?servico=both','domínio hospedagem alojamento cloudflare manutenção publicação preço orçamento renovação cotação'],
['Simuladores','Áreas','Cálculos didácticos; simulador avançado em preparação','#simuladores','circuitos lei ohm corrente tensão solar motor transformador electricidade energia potência'],
['Academia','Áreas','Recursos educativos; cursos completos em preparação','#academia','aulas formação ensino aprendizagem curso estudante course learning'],
['Aula introdutória de Máquinas Eléctricas','Cursos e aulas','Aula gratuita com actividade e perguntas formativas','./academia/maquinas-electricas/intro.html','motor gerador transformador teoria binário rendimento potência curso introdução'],
['Laboratório','Ferramentas','Editor de código HTML','#laboratorio','programação código teste protótipo laboratório code'],
['Gestor de Orçamentos — abrir aplicativo','Acções','Aplicativo web gratuito; dados locais','./apps/gestor-orcamentos/index.html','proposta cotação orçamento despesas clientes budget'],
['Gestor de Stock — abrir aplicativo','Acções','Aplicativo web gratuito; dados locais','./apps/gestor-stock/index.html','estoque inventário existências armazém vendas inventory'],
['Calculadora de Máquinas — abrir aplicativo','Acções','Calculadora didáctica gratuita','./apps/calculadora-maquinas/index.html','motor transformador escorregamento binário rendimento ensaio torque cálculo'],
['Programa de Afiliados','Programas','Consulta requisitos; candidaturas e pagamentos ainda indisponíveis','#afiliados','afiliar comissão requisitos levantamento divulgar'],
['Programa de Parceiros','Programas','Consulta requisitos; propostas ainda indisponíveis','#parceiros','parcerias parceria colaboração proposta fornecedor'],
['Conta LampMind','Informação','Contas internas temporariamente indisponíveis','#conta','conta login registo entrar'],
['Definições gerais','Informação','Preferências locais disponíveis','#definicoes','notificações donna idioma língua moeda'],
['Política de privacidade','Informação','Informação pública sobre proteção de dados','./privacidade.html','privacidade cookies dados pessoais proteção'],
['Termos de utilização','Informação','Condições públicas de utilização','./termos.html','termos legal regras condições']
].map(([name,category,desc,route,aliases])=>({name,category,desc,route,aliases,kind:'page'}));
const aliases={
 'foco-diario-pwa':'foco diario first app mini course tutorial beginner première application cours débutant primera aplicación curso principiantes',
 'liga-os-pares':'liga os pares jogo de memoria simbolos electricos simbole elektrico electrical symbols matching memory game jeu symboles électriques mémoire asociación juego memoria símbolos eléctricos android iphone ios',
 'sim-eletrico':'rede circuito eletricidade electricidade ohm corrente tensão voltage simulator',
 'ia-pratica':'manual ia prompts inteligência artificial guia pago paid artificial intelligence practical guide intelligence artificielle inteligencia artificial',
 'website':'criar site webpage web página portefólio',
 'chatbot-service':'criar bot faq atendimento assistente',
 'curso-maquinas-electricas':'curso motor transformador electrical machines',
 'gestor-stock':'estoque inventário existências armazém inventory stock manager inventory gestionnaire stock inventaire gestor inventario',
 'gestor-orcamentos':'proposta cotação orçamento budget budget manager quotation estimate devis gestionnaire budget presupuestos cotizaciones',
 'calculadora-maquinas':'motor transformador escorregamento binário torque cálculo calculator electrical machines calculator electric motors calculatrice machines électriques calculadora máquinas eléctricas',
 'free-1':'clp plc ladder automação industrial programmable logic controller ladder programming programmation industrial programación',
 'free-2':'comandos arranque partida acionamento accionamento motor contactor contator estrela triângulo electrical controls motor starting commandes électriques arranque motores',
 'free-3':'universidade estudante carreira study university life student career vie universitaire estudiante universitario vida universitaria',
 'free-4':'negócios empreendedor startup business young entrepreneurs mozambique jeunes entrepreneurs mozambique jóvenes emprendedores mozambique',
 'free-5':'ciências experiências experimentos física química biologia science experiments expériences scientifiques experimentos científicos'
};
const groupMap={'E-books':'E-books','Aplicações':'Aplicativos','Cursos':'Cursos e aulas','Serviços':'Serviços','Simuladores':'Simuladores'};
const stops=new Set('a o os as um uma uns umas de do da dos das em no na nos nas e ou por para com que qual quais quem onde como posso pode consigo quero preciso gostaria gostaria saber tem existe encontrar ver mostra mostre encontrar gostaria abrir fazer meu minha teus suas teu tua gostaria se me nos eu voce voces gostaria the a an of for in on to and how where can i is are what please find show my le la les un une des du de en et ou comment ou est puis je quiero como donde puedo el los las una de del para y'.split(' '));
const rewrites=[[/\be books?\b/g,'ebook'],[/\b(?:livros?|books?|livres?|libros?|ebooks?)\b/g,'ebook'],[/\b(?:gratuit[oa]s?|grati[sz]|free|gratuite?s?|gratis)\b/g,'gratuito'],[/\b(?:aplicativos?|apps?|applications?|aplicaciones|aplicacao|aplicacoes)\b/g,'aplicacao'],[/\b(?:clp|plc)\b/g,'ladder'],[/\b(?:estoques?|stocks?|inventory|inventarios?|existencias)\b/g,'stock'],[/\b(?:electric[oa]s?|eletric[oa]s?)\b/g,'electrico'],[/\b(?:binarios?|torque)\b/g,'binario'],[/\b(?:arranque|partida|acionamento|accionamento)\b/g,'arranque'],[/\b(?:sites?|websites?|website)\b/g,'website'],[/\b(?:chatbots?|bots?)\b/g,'chatbot'],[/\b(?:orcamentos?|cotacoes?|cotacao|quotes?|devis|presupuesto)\b/g,'orcamento'],[/\b(?:alojamento|hosting|hospedagem|hebergement)\b/g,'alojamento'],[/\b(?:cursos?|courses?|cours)\b/g,'curso'],[/\b(?:simuladores?|simulators?|simulateur[s]?)\b/g,'simulador'],[/\b(?:documentos?|documents?)\b/g,'documento'],[/\b(?:servicos?|services?|servicios?)\b/g,'servico']];
function canonical(v){let x=norm(v);for(const [pattern,to] of rewrites)x=x.replace(pattern,to);return x}
const invalid=q=>!q||q.length>240||/\b(?:admin|administrador|administracao|administrator|administration|adminpanel|service role|secret|secrets|senha|password|palavra passe|token|nuit|saldo|saldos|registos internos|dados bancarios|bilhete de identidade|api key)\b/.test(q);
function getIndex(){const cat=(window.lmPublicCatalogue?.()||[]).filter(p=>p&&/^[a-z0-9-]+$/.test(p.id)&&Object.hasOwn(groupMap,p.category)).map(p=>({...p,category:groupMap[p.category],kind:'product',route:'#produto-'+p.id,aliases:[p.priceType==='free'?'gratuito grátis download descarregar':p.priceType==='paid'?'pago em preparação paid':'',p.category==='E-books'?'livro ebook pdf leitura':'',aliases[p.id]||''].join(' ')}));return [...pages,...cat]}
function intentBonus(item,raw){
 const q=canonical(raw);
 const paired=[...new Set(q.match(/\b(?:website|chatbot|documento)\b/g)||[])];
 if(paired.length!==1)return 0;
 const managed=/\b(?:contratar|contratacao|preco|precos|custo|orcamento|profissional|hire|pricing|price|devis|prix|presupuesto|precio)\b/.test(q);
 const self=/\b(?:criar|cria|fazer|faz|montar|construir|personalizar|editar|create|build|edit|creer|crear|hacer)\b/.test(q);
 const targets=q.includes('chatbot')?['./chatbot-studio.html','./servicos-digitais.html?servico=chatbot']:q.includes('website')?['./website-studio.html','./servicos-digitais.html?servico=website']:['./document-studio.html',''];
 if(managed)return item.route===targets[1]?50:item.kind==='product'&&item.category==='Serviços'?20:0;
 if(self)return item.route===targets[0]?55:0;
 return 0;
}
function tokensFor(raw){
 const q=canonical(raw),paired=/\b(?:website|chatbot|documento)\b/.test(q);
 const action=/^(?:criar|cria|fazer|faz|montar|construir|personalizar|editar|create|build|edit|creer|crear|hacer|contratar|contratacao|preco|precos|custo|orcamento|profissional|hire|pricing|price|devis|prix|presupuesto|precio)$/;
 return [...new Set(q.split(' ').filter(w=>!stops.has(w)&&w.length>1&&!(paired&&action.test(w))))];
}
function scored(raw){
 const normal=norm(raw);if(invalid(normal))return [];
 const q=canonical(raw),tokens=tokensFor(raw);if(!tokens.length)return [];
 return getIndex().map((item,i)=>{
   const title=canonical(item.name), cat=canonical(item.category), alias=canonical(item.aliases), desc=canonical([item.desc,item.tag,item.priceLabel].filter(Boolean).join(' '));
   const match=(hay,w)=>hay.split(' ').some(x=>x===w||w.length>=3&&x.startsWith(w));
   if(!tokens.every(w=>[title,cat,alias,desc].some(h=>match(h,w))))return null;
   const score=(title===q?100:title.startsWith(q)?60:title.includes(q)?35:0)+tokens.reduce((n,w)=>n+(match(title,w)?10:match(cat,w)?5:match(alias,w)?4:1),0)+(item.kind==='product'?2:0)+intentBonus(item,raw);
   return {item,score,i}
 }).filter(Boolean).sort((a,b)=>b.score-a.score||a.i-b.i);
}
// Correct at most one word, once, using a curated PUBLIC vocabulary only.
const spellingWords=Object.freeze(['ladder','chatbot','chatbots','website','websites','simulador','simuladores','orcamento','orcamentos','documento','documentos','stock','aplicacao','aplicacoes','gratuito','gratuitos','gratis','electricos','eletricos','electricidade','academia','parceiros','afiliados','programacao','contactor','contatores','motor','motores','transformador','biblioteca','engenharia','automatizacao','automacao','relatorio','relatorios','proposta','propostas','formacao','privacidade']);
function oneEdit(a,b){
 if(a===b||Math.abs(a.length-b.length)>1)return false;
 if(a.length===b.length){const diff=[];for(let i=0;i<a.length;i++)if(a[i]!==b[i])diff.push(i);return diff.length===1||(diff.length===2&&diff[1]===diff[0]+1&&a[diff[0]]===b[diff[1]]&&a[diff[1]]===b[diff[0]])}
 const [short,long]=a.length<b.length?[a,b]:[b,a];let i=0;while(i<short.length&&short[i]===long[i])i++;return short.slice(i)===long.slice(i+1);
}
function lookup(raw){
 const normal=norm(raw);if(invalid(normal))return {items:[],corrected:''};
 const direct=scored(raw);if(direct.length)return {items:direct.map(x=>x.item),corrected:''};
 const words=normal.split(' ');if(words.length>10)return {items:[],corrected:''};
 const choices=new Map();
 // Do not soften words that already occur in the public vocabulary or known sensitive requests.
 for(let i=0;i<words.length;i++){
  const w=words[i];if(w.length<5||stops.has(w)||spellingWords.includes(w))continue;
  for(const term of spellingWords){
   if(!oneEdit(w,term))continue;
   const alt=words.map((x,j)=>i===j?term:x).join(' ');
   if(invalid(alt))continue;
   const found=scored(alt);
   if(found.length){const canon=canonical(alt);if(!choices.has(canon))choices.set(canon,{items:found.map(x=>x.item),corrected:alt})}
  }
 }
 return choices.size===1?[...choices.values()][0]:{items:[],corrected:''};
}
function find(q){return lookup(q).items}
window.lmFindPublic=find;
window.lmFindPublicProduct=raw=>{
 if(invalid(norm(raw)))return null;
 const query=canonical(raw);if(/\bfoco diario\b/.test(query)){const exact=getIndex().find(p=>p.kind==='product'&&p.id==='foco-diario-pwa');if(exact)return exact;}
 const candidates=getIndex().filter(p=>p.kind==='product').filter(p=>{const title=canonical(p.name);const key=title.split(' ').filter(w=>w.length>=4&&!stops.has(w)&&!['lampmind','gratuito','pratico'].includes(w));return (title.length>=12&&query.includes(title))||(key.length>=2&&key.slice(0,2).every(w=>query.split(' ').includes(w)))});
 return candidates.length===1?candidates[0]:null
};
let results=[],active=-1;
const input=()=>document.getElementById('navSearch'),list=()=>document.getElementById('lm-global-search-results');
function close(clear=false){document.body.classList.remove('lm-search-active');const el=list(),i=input();if(el){el.hidden=true;el.replaceChildren()}if(i){i.setAttribute('aria-expanded','false');i.removeAttribute('aria-activedescendant')}results=[];active=-1;if(clear)window.lmClearSearch?.()}
function setActive(k){const el=list(),i=input();if(!el||!i||!results.length)return;active=(k+results.length)%results.length;el.querySelectorAll('[role=option]').forEach((b,j)=>b.setAttribute('aria-selected',String(j===active)));const target=document.getElementById('lm-search-result-'+active);if(target){i.setAttribute('aria-activedescendant',target.id);target.scrollIntoView({block:'nearest'})}}
function go(item){if(item.route.startsWith('#'))window.lmNavigateHash(item.route);else location.assign(item.route)}
function choose(j){const item=results[j];if(!item)return;close(true);go(item)}
window.lmUpdateGlobalSearch=q=>{
 const el=list(),i=input();if(!el||!i)return;i.setAttribute('role','combobox');i.setAttribute('aria-haspopup','listbox');
 if(!norm(q)){close();return}
 const {items:found,corrected}=lookup(q),groups=new Map();for(const item of found){if(!groups.has(item.category))groups.set(item.category,[]);groups.get(item.category).push(item)}
 results=[...groups.values()].flat();active=-1;el.replaceChildren();el.hidden=false;document.body.classList.add('lm-search-active');i.setAttribute('aria-expanded','true');i.removeAttribute('aria-activedescendant');
 if(!results.length){const p=document.createElement('p');p.className='lm-search-empty';p.setAttribute('role','status');p.textContent='Não encontrámos resultados públicos. Tenta outro nome, categoria ou palavra.';el.append(p);return}
 if(corrected){const note=document.createElement('p');note.className='lm-search-empty';note.setAttribute('role','status');note.textContent='Resultados aproximados para: '+corrected;el.append(note)}
 let j=0;for(const [category,items] of groups){const group=document.createElement('div');group.setAttribute('role','group');const heading=document.createElement('div');heading.className='lm-search-group-heading';heading.id='lm-search-group-'+j;heading.textContent=category+' · '+items.length;group.setAttribute('aria-labelledby',heading.id);group.append(heading);
 for(const item of items){const b=document.createElement('button');b.type='button';b.className='lm-search-result';b.id='lm-search-result-'+j;b.dataset.lmSearchResult=String(j++);b.setAttribute('role','option');b.setAttribute('aria-selected','false');b.tabIndex=-1;const h=document.createElement('strong');h.textContent=item.name;const m=document.createElement('small');m.textContent=item.priceLabel||item.desc;b.append(h,m);group.append(b)}el.append(group)}
};
document.addEventListener('keydown',e=>{if(e.target.id!=='navSearch')return;if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();close(true);return}if(e.key==='ArrowDown'||e.key==='ArrowUp'){if(!results.length)window.lmUpdateGlobalSearch(e.target.value);if(!results.length)return;e.preventDefault();setActive(active<0?(e.key==='ArrowDown'?0:results.length-1):active+(e.key==='ArrowDown'?1:-1));return}if(e.key==='Enter'){if(!results.length)return;e.preventDefault();choose(active<0?0:active)}if(e.key==='Tab')close()});
document.addEventListener('click',e=>{const b=e.target.closest('[data-lm-search-result]');if(b){choose(Number(b.dataset.lmSearchResult));return}if(!e.target.closest('.lm-search-wrap'))close()});
document.addEventListener('focusin',e=>{if(e.target.id==='navSearch'){e.target.setAttribute('role','combobox');e.target.setAttribute('aria-haspopup','listbox');if(e.target.value)window.lmUpdateGlobalSearch(e.target.value)}});
window.addEventListener('lampmind:route',()=>close(true));
// Donna is a public guide; add reviewed destinations beneath her latest existing answer.
// No generated claims, new inference calls, uploads, retention or external transmission.
const guideLabels={pt:'Acessos úteis',en:'Useful links',fr:'Liens utiles',es:'Enlaces útiles'};
const topicHints=[
 [/\b(ladder|plc|clp)\b/,'ladder'],[/\b(website|site|websites)\b/,'website'],[/\b(chatbot|chatbots|bot|bots)\b/,'chatbot'],
 [/\b(documentos?|documents?|reports?|relatorios?|slides|apresentacoes)\b/,'documento'],[/\b(fotos?|imagem|imagens|flyer|design|cartaz|banner)\b/,'designer gráfico'],
 [/\b(afiliad[oa]s?|afiliar|affiliate[s]?|affiliation)\b/,'programa afiliados'],[/\b(parceir[oa]s?|parceria|partner[s]?|partenaire[s]?)\b/,'programa parceiros'],
 [/\b(gratuit[a-z]*|gratis|free)\b.*\b(ebook[s]?|livro[s]?|book[s]?)\b|\b(ebook[s]?|livro[s]?|book[s]?)\b.*\b(gratuit[a-z]*|gratis|free)\b/,'ebook gratuito'],
 [/\b(calculadora|calculator|calculatrice)\b/,'calculadora máquinas'],[/\b(stock|estoque|inventory)\b/,'gestor stock'],
 [/\b(simuladores?|simulator[s]?|simulation)\b/,'simulador'],[/\b(cursos?|academia|academy|course[s]?|cours)\b/,'curso'],
 [/\b(produtos?|products?|loja|store|shop|boutique|tienda)\b/,'loja'],[/\b(servicos?|services?|servicios?)\b/,'serviços profissionais']];
function guide(){const body=document.getElementById('donna-body');if(!body)return;const lastUser=[...body.querySelectorAll('.donna-bubble.user')].at(-1),lastReply=[...body.querySelectorAll('.donna-bubble:not(.user)')].at(-1);if(!lastUser||!lastReply||body.lastElementChild!==lastReply||lastReply.dataset.lmGuideDone)return;lastReply.dataset.lmGuideDone='1';const q=norm(lastUser.textContent);if(invalid(q))return;let matches=find(q);if(!matches.length){const hint=topicHints.find(([re])=>re.test(q));if(hint)matches=find(hint[1]);}
 if(!matches.length)return;const lang=lastReply.lang||'pt',box=document.createElement('div');box.className='lm-donna-guide';const title=document.createElement('strong');title.textContent=guideLabels[lang]||guideLabels.pt;box.append(title);
 for(const item of matches.slice(0,3)){const button=document.createElement('button');button.type='button';button.className='lm-donna-guide-link';button.textContent=item.name;button.addEventListener('click',()=>{document.getElementById('donna-close')?.click();go(item)});box.append(button)}lastReply.append(box);body.scrollTop=body.scrollHeight
}
const body=document.getElementById('donna-body');if(body){new MutationObserver(guide).observe(body,{childList:true});guide()}
})();

// Adapted from the Sprint043 Chat Studio configuration and conversation workflow.
// No browser secrets, local storage, network provider calls or published bots.
const $=id=>document.getElementById(id);
const normalize=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[?!.,]/g,'').trim();
export function readKnowledge(value){return String(value??'').split(/\r?\n/).map(x=>{const i=x.indexOf('|');return i<0?null:{question:x.slice(0,i).trim(),answer:x.slice(i+1).trim()}}).filter(x=>x&&x.question&&x.answer).slice(0,30)}
export function replyLocally(message,config){const q=normalize(message);if(['ola','oi','bom dia','boa tarde','boa noite'].includes(q))return config.greeting;const match=config.knowledge.find(x=>normalize(x.question)===q);return match?.answer||'Ainda não tenho uma resposta definida para esta pergunta. Podes acrescentá-la à base de respostas.'}
let config={bot_name:'Assistente LampMind',instructions:'Responder em português de forma clara e respeitosa.',greeting:'Olá! Como posso ajudar?',knowledge:[],model:'local-demo'};
function bubble(role,text){const el=document.createElement('div');el.className='bubble '+(role==='user'?'user':'assistant');el.textContent=text;$('messages').append(el);$('messages').scrollTop=$('messages').scrollHeight;while($('messages').children.length>30)$('messages').firstChild.remove()}
function reset(){$('messages').replaceChildren();bubble('assistant',config.greeting);$('project-title').textContent='Área de testes · '+config.bot_name}
if(typeof document!=='undefined'){
 $('config-form').addEventListener('submit',e=>{e.preventDefault();config={bot_name:$('bot-name').value.trim(),instructions:$('instructions').value.trim(),greeting:$('greeting').value.trim(),knowledge:readKnowledge($('knowledge').value),model:'local-demo'};reset();$('config-status').textContent='Configuração aplicada na sessão actual.'});
 $('chat-form').addEventListener('submit',e=>{e.preventDefault();const msg=$('chat-message').value.trim();if(!msg)return;bubble('user',msg);bubble('assistant',replyLocally(msg,config));$('chat-message').value='';$('chat-status').textContent='Resposta de teste local.'});
 $('clear').addEventListener('click',reset);
 $('export-config').addEventListener('click',()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(config,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='lampmind-chatbot.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)});
 reset();
}

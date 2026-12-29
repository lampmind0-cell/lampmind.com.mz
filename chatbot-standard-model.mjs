const A='áàâãäéèêëíìîïóòôõöúùûüç',B='aaaaaeeeeiiiiooooouuuuc';
export const themeNames=Object.freeze({azul:'Azul',verde:'Verde',terracota:'Terracota',editorial:'Sóbrio'});
export function normalize(s){return String(s??'').toLowerCase().split('').map(c=>A.includes(c)?B[A.indexOf(c)]:c).join('').replace(/[^a-z0-9]+/g,' ').trim()}
const limits={business:60,bot:60,description:500,hours:160,contact:120,greeting:300,theme:30};
export function validateKnowledge(p){
 if(!p||typeof p!=='object'||Array.isArray(p)||Object.keys(p).length!==8||Object.keys(p).some(k=>k!=='faq'&&!Object.hasOwn(limits,k)))throw Error('Campos inválidos.');
 for(const [k,lim] of Object.entries(limits))if(typeof p[k]!=='string'||p[k].length>lim||/[<>\u0000-\u001f\u007f]/.test(p[k])||(['business','bot','greeting','theme'].includes(k)&&!p[k].trim()))throw Error('Revê '+k+'.');
 if(!Object.hasOwn(themeNames,p.theme)||!Array.isArray(p.faq)||p.faq.length>30)throw Error('Revê as respostas.');
 const seen=new Set();for(const f of p.faq){if(!f||Object.keys(f).sort().join('|')!=='a|q'||typeof f.q!=='string'||typeof f.a!=='string'||!f.q.trim()||!f.a.trim()||f.q.length>120||f.a.length>400||/[<>\u0000-\u001f\u007f]/.test(f.q+f.a))throw Error('Revê perguntas e respostas.');const q=normalize(f.q);if(!q||seen.has(q))throw Error('Perguntas repetidas.');seen.add(q)}
 return structuredClone(p)
}
export function answer(p,raw){if(typeof raw!=='string'||raw.length>160||!raw.trim())return 'Escreve uma pergunta curta.';const q=normalize(raw);
 if(/^(horario|horario de atendimento|qual e o horario|quando abrem|quando fecham)$/.test(q)&&p.hours)return p.hours;
 if(/^(contacto|contactos|telefone|qual e o contacto|como contactar)$/.test(q)&&p.contact)return p.contact;
 if(/^(sobre o negocio|sobre|o que fazem|o que oferecem)$/.test(q)&&p.description)return p.description;
 const found=p.faq.find(f=>normalize(f.q)===q);if(found)return found.a;
 return p.contact?'Ainda não tenho essa resposta. Podes contactar a equipa: '+p.contact:'Ainda não tenho essa resposta. A equipa pode configurar mais informações.';
}
// Knowledge seeds are honest editable replies, not facts about the customer's business.
const modelSeeds=Object.freeze({
 atendimento:{name:'Atendimento',focus:'atendimento, informações e encaminhamento',theme:'azul',faq:[
  {q:'O que podes fazer?',a:'Posso responder a perguntas que a equipa me ensina e orientar-te para os contactos que ela configurar.'},
  {q:'Como posso falar com alguém?',a:'O contacto da equipa ainda precisa de ser configurado.'},
  {q:'Onde vejo os serviços?',a:'A equipa pode adicionar a lista de serviços e as respectivas informações.'}]},
 restaurante:{name:'Assistente do restaurante',focus:'ementa, reservas e encomendas',theme:'terracota',faq:[
  {q:'Têm ementa?',a:'A ementa ainda não está configurada. A equipa pode adicionar os pratos, ingredientes e preços reais.'},
  {q:'Como faço uma reserva?',a:'O canal de reservas ainda precisa de ser configurado. Não confirmo reservas nesta prévia.'},
  {q:'Fazem entregas?',a:'A equipa deverá informar se oferece entregas e quais são as condições.'}]},
 negocio:{name:'Assistente do negócio',focus:'produtos, preços e informações comerciais',theme:'verde',faq:[
  {q:'Que produtos vendem?',a:'A equipa ainda precisa de adicionar o catálogo de produtos ou serviços.'},
  {q:'Como posso saber o preço?',a:'Os preços e condições devem ser configurados pela equipa. Não vou inventar valores.'},
  {q:'Como faço um pedido?',a:'A equipa pode ensinar-me os passos para pedir. Nesta prévia, nenhum pedido é enviado.'}]}
});
export function selectedModel(params){const found=new URLSearchParams(params).getAll('modelo');return found.length===1&&Object.hasOwn(modelSeeds,found[0])?found[0]:null}
export function seedForModel(id){if(!Object.hasOwn(modelSeeds,id))return null;return structuredClone(modelSeeds[id])}
export function quickQuestions(p){const basics=[['Horário',p.hours],['Contacto',p.contact],['Sobre o negócio',p.description]].filter(([,v])=>v).map(([q])=>q);return [...new Map([...basics,...p.faq.map(x=>x.q)].map(q=>[normalize(q),q])).values()].slice(0,6)}

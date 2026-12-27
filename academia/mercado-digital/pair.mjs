import {validate,series,question} from './lesson.mjs'
export function equivalent(a,b,parallel){
 if(![a,b].every(n=>Number.isFinite(n)&&n>0&&n<=1e6))throw Error('Resistências positivas apenas')
 return parallel?a*b/(a+b):a+b
}
const pages=[
 ['Um único caminho','Em série, a corrente é a mesma nos dois resistores. Somam-se as resistências. Com 3 e 6 ohms, o equivalente é 9 ohms.','welcome'],
 ['Dois caminhos em paralelo','Os dois ramos partilham a mesma tensão. Para dois resistores, divide o produto pela soma. O resultado é menor que a resistência mais pequena.','point'],
 ['Compara as associações','Mantém os resistores de 3 e 6 ohms. Alterna entre série e paralelo e compara a resistência equivalente.','explain'],
 ['Dois resistores iguais','Cada ramo tem um resistor de 6 ohms. Qual é a resistência equivalente em paralelo?','ask']
]
export function pairStep(i,selected=false,q=null){
 const [title,explanation,gesture]=pages[i],parallel=i===2?selected:i!==0,a=i===3?6:3,b=6
 let answer=null
 if(q!==null){
  const text=question(q).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
  answer=/paralel|ramo/.test(text)?'Em paralelo, a tensão é igual nos ramos. Para dois resistores, multiplica os valores e divide pela soma. Neste caso, '+a+' × 6 ÷ ('+a+' + 6) = '+equivalent(a,b,true)+' Ω.':
   /serie|somar/.test(text)?'Em série há um só caminho para a corrente. Somamos os valores: '+a+' Ω + 6 Ω = '+(a+b)+' Ω.':
   /calcul|equivalente|resist/.test(text)?'No quadro, em '+(parallel?'paralelo':'série')+', o conjunto equivale a um único resistor de '+equivalent(a,b,parallel)+' Ω.':
   'Nesta lição posso explicar a associação de resistores em série e em paralelo.'
 }
 return validate({lesson:series,sequence:i,title,explanation,answer,gesture:answer?'explain':gesture,board:{kind:'pair',a,b,parallel},voice:{locale:'pt-MZ',text:answer||title+' '+explanation}})
}
export function drawPair(step,$){
 const {a,b,parallel}=step.board,R=equivalent(a,b,parallel),quiz=step.sequence===3
 $('equation').textContent=quiz?'R = ?':parallel?'R = '+a+' × '+b+' / '+(a+b)+' = '+R+' Ω':'R = '+a+' + '+b+' = '+R+' Ω'
 const svg=$('pairBoard')
 svg.setAttribute('aria-label','Dois resistores de '+a+' e '+b+' ohms em '+(parallel?'paralelo':'série')+(quiz?'':'. Equivalente a '+R+' ohms.'))
 const resistor=(x,y,v)=>'<g transform="translate('+x+' '+y+')"><path stroke="#ffda8e" d="M-45 0l9 -12 12 24 12 -24 12 24 12 -24 12 24 12 -24 9 12"/><text fill="white" stroke="none" text-anchor="middle" font-size="24" y="-20">'+v+' Ω</text></g>'
 svg.innerHTML='<g stroke="#90e7da" fill="none" stroke-width="4" stroke-linejoin="round"><circle cx="26" cy="80" r="6"/><circle cx="414" cy="80" r="6"/>'+(parallel?'<path d="M32 80H90V45H175M90 80V117H175M265 45H350V117H265M350 80H408"/>'+resistor(220,45,a)+resistor(220,117,b):'<path d="M32 80H85M175 80H265M355 80H408"/>'+resistor(130,80,a)+resistor(310,80,b))+'</g>'
}

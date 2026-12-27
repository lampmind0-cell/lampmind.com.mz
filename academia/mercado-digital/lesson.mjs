export const lesson='ohm-01'
export const series='associacao-02'
export const choices=[2,3,4,6,12]
export function validate(x){
 const ok=b=>{if(!b)throw Error('Conteúdo da aula inválido')}
 function keys(obj,names){ok(obj&&typeof obj==='object'&&!Array.isArray(obj)&&Object.keys(obj).length===names.length&&names.every(n=>Object.hasOwn(obj,n)))}
 function text(s,max){ok(typeof s==='string'&&s.trim()&&s.length<=max&&!/[<>\u0000-\u001f]/.test(s))}
 keys(x,['lesson','sequence','title','explanation','answer','gesture','board','voice'])
 ok([lesson,series].includes(x.lesson)&&Number.isInteger(x.sequence)&&x.sequence>=0&&x.sequence<4)
 text(x.title,70);text(x.explanation,280);if(x.answer!==null)text(x.answer,280)
 ok(['welcome','point','explain','ask','rest'].includes(x.gesture))
 if(x.lesson===series){
  keys(x.board,['kind','a','b','parallel']);ok(x.board.kind==='pair'&&[3,6].includes(x.board.a)&&x.board.b===6&&typeof x.board.parallel==='boolean')
 }else{keys(x.board,['kind','voltage','resistance'])
 ok(['circuit','example','experiment','quiz'].includes(x.board.kind)&&x.board.voltage===12&&choices.includes(x.board.resistance))}
 keys(x.voice,['locale','text']);ok(x.voice.locale==='pt-MZ');text(x.voice.text,400)
 return x
}
export function question(q){
 if(typeof q!=='string'||!q.trim()||q.length>180||/[\u0000-\u001f]/.test(q))throw Error('Escreve uma pergunta curta, até 180 caracteres.')
 return q.trim()
}
const pages=[
 ['Como se relacionam U, R e I?','A tensão (U) impulsiona a corrente (I). Num resistor óhmico, quanto maior for a resistência (R), menor será a corrente para a mesma tensão.','welcome','circuit'],
 ['Da fórmula ao resultado','Divide a tensão pela resistência. Com 12 volts e 4 ohms, a corrente é de 3 amperes. Confere o resultado multiplicando 3 por 4.','point','example'],
 ['E se a resistência mudar?','Experimenta uma resistência diferente. Mantemos a tensão em 12 volts. Se duplicares a resistência, a corrente passa para metade.','explain','experiment'],
 ['Verifica o que aprendeste','Uma fonte ideal de 12 volts e uma resistência de 6 ohms. Qual é a corrente no circuito simulado?','ask','quiz']
]
export function localStep(i,r=4,q=null){
 const [title,explanation,gesture,kind]=pages[i],resistance=i===3?6:i===2?r:4
 let answer=null
 if(q!==null){
  const s=question(q).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
  answer=i===1&&/explic|outra vez|percebi|entendi/.test(s)?"Vamos inverter a conta. Que corrente, multiplicada por 4 Ω, dá 12 V? Como 4 × 3 = 12, temos 12 V ÷ 4 Ω = 3 A. Agora pensa: mantendo 12 V, quanto passa se a resistência subir para 6 Ω?":/duplic|dobr|metade/.test(s)?'Com 12 V, passar de 3 Ω para 6 Ω reduz a corrente de 4 A para 2 A. O produto R × I continua a ser 12 V.':
   /resist|ohm|^r$/.test(s)?'A resistência mede a oposição à corrente. Mede-se em ohms (Ω). Para encontrar R, divide a tensão pela corrente, se esta for diferente de zero.':
   /tens|volt|^u$/.test(s)?'A tensão é a diferença de potencial eléctrico entre dois pontos. Aqui a fonte ideal mantém 12 V.':
   /corrent|ampere|calcul|formula|exemplo|^i$/.test(s)?'A corrente mede-se em amperes (A). Neste exemplo, I = 12 V ÷ '+resistance+' Ω = '+12/resistance+' A.':
   'A aula local só responde sobre tensão, resistência, corrente e a relação entre elas. Experimenta perguntar «O que acontece se duplicar a resistência?»'
 }
 return validate({lesson,sequence:i,title,explanation,answer,gesture:answer?'explain':gesture,board:{kind,voltage:12,resistance},voice:{locale:'pt-MZ',text:answer||title+' '+explanation}})
}
export function restore(raw,course=lesson){
 const empty={i:0,r:4,done:false}
 try{
  const v=JSON.parse(raw)
  if(v?.lesson===course&&Number.isInteger(v.i)&&v.i>=0&&v.i<4&&choices.includes(v.r)&&typeof v.done==='boolean')return {i:v.i,r:v.r,done:v.done,...(course===series?{parallel:!!v.parallel}:{})}
 }catch{}
 return empty
}

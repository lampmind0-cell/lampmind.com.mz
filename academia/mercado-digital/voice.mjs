export function portuguese(list){
 return [...list].filter(v=>v.localService===true&&/^pt(-|$)/i.test(v.lang)).sort((a,b)=>Number(/^pt-MZ$/i.test(b.lang))-Number(/^pt-MZ$/i.test(a.lang)))[0]
}
export function spoken(text){
 return text.replace(/÷/g,' a dividir por ').replace(/×/g,' vezes ').replace(/=/g,' é igual a ').replace(/Ω/g,' ohms').replace(/(\d)\s*V\b/g,'$1 volts').replace(/(\d)\s*A\b/g,'$1 amperes')
}
export function lips(word){
 const v=word.normalize('NFD').toLowerCase().match(/[aeiou]/)?.[0]
 return [v==='a'?.72:v?.length?.46:.22,v==='o'||v==='u'?.59:.04]
}

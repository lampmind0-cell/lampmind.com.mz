const SUPPORT='lampmind0@gmail.com';
const SUBJECT='Pedido de recuperação de conta LampMind';
const PROBLEMS=Object.freeze({password:'Esqueci-me da palavra-passe',email:'Perdi o acesso ao e-mail associado',verification:'Não consigo confirmar o acesso',other:'Outro problema de acesso'});
export function recoveryDraft(problem,email,detail=''){
  if(!Object.hasOwn(PROBLEMS,problem))return null;
  email=String(email).trim();
  detail=String(detail).trim();
  if(email.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||detail.length>400)return null;
  const label=problem==='email'?'E-mail de contacto':'E-mail associado à conta';
  const body=['Olá, equipa LampMind,','','Solicito apoio para recuperar o acesso à minha conta.','Problema: '+PROBLEMS[problem],label+': '+email,'Descrição: '+(detail||'Não indicada.'),'','Peço que indiquem os passos oficiais para verificar a titularidade.'].join('\r\n');
  return 'mailto:'+SUPPORT+'?subject='+encodeURIComponent(SUBJECT)+'&body='+encodeURIComponent(body);
}
function mount(){
  const problem=document.getElementById('recovery-problem'),email=document.getElementById('recovery-email'),label=document.getElementById('recovery-email-label'),detail=document.getElementById('recovery-detail'),status=document.getElementById('recovery-status'),button=document.getElementById('recovery-compose');
  if(![problem,email,label,detail,status,button].every(Boolean))return;
  problem.addEventListener('change',()=>{
    label.textContent=problem.value==='email'?'E-mail de contacto':'E-mail associado à conta';
    email.value='';
    status.textContent='';
  });
  button.addEventListener('click',()=>{
    if(!problem.reportValidity()||!email.reportValidity())return;
    const draft=recoveryDraft(problem.value,email.value,detail.value);
    if(!draft){status.textContent='Confirma o tipo de problema, o e-mail e o limite da descrição.';return;}
    status.textContent='Mensagem preparada. Revê-a no teu aplicativo de e-mail antes de enviar.';
    window.location.href=draft;
  });
  button.disabled=false;
}
if(typeof document!=='undefined')mount();

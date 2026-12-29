import {accountController} from './account-core.mjs';
const by=id=>document.getElementById(id),form=by('login'),signin=by('signin'),status=by('status'),verified=by('verified'),logout=by('logout'),refresh=by('refresh');
const endpoint='https://fggxyjgwuybzagzzniwx.supabase.co';
const publicKey="sb_publishable_vUgDaZomXIX6kZgV2K7N_A_snj2GvZt";
const makeClient=()=>window.supabase.createClient(endpoint,publicKey,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false,storageKey:'lampmind-customer-memory-only'},global:{headers:{'X-Client-Info':'lampmind-customer-account'}}});
const controller=accountController(makeClient,({state,message})=>{
 status.textContent=message;form.hidden=!['signed-out','busy'].includes(state);signin.disabled=state==='busy';verified.hidden=state!=='verified';logout.hidden=['signed-out','busy'].includes(state);
 refresh.hidden=state==='busy-session';if(state==='unverified'){verified.hidden=false;verified.querySelector('h2').textContent='Sessão por verificar';verified.querySelector('p').textContent='Verifica novamente a sessão ou sai.';}else if(state==='verified'){verified.querySelector('h2').textContent='Conta verificada';verified.querySelector('p').textContent='A sessão desta conta foi confirmada. A associação de compras e os serviços reservados ainda não estão disponíveis.';}
});
if(window.supabase?.createClient&&location.origin==='https://lampmind.pages.dev'){signin.disabled=false;form.addEventListener('submit',e=>{e.preventDefault();const email=by('email').value,password=by('password').value;by('password').value='';controller.login(email,password)});refresh.onclick=()=>controller.refresh();logout.onclick=()=>controller.logout();setInterval(()=>controller.check(),1000);document.addEventListener('visibilitychange',()=>controller.check());addEventListener('pagehide',()=>controller.discard());}else{status.textContent='A entrada na conta não está disponível neste endereço.';}

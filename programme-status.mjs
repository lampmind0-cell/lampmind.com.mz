// Anonymous, read-only programme status projection. Does not authenticate, submit or issue rights.
const roles=['affiliate','partner'];
export function parseProgrammeStatus(value){
 if(!Array.isArray(value)||value.length!==2)return null;
 const out={};
 for(const row of value){
  if(!row||!roles.includes(row.programme)||Object.hasOwn(out,row.programme)||typeof row.applicationsEnabled!=='boolean')return null;
  for(const k of ['rulesPath','privacyPath','termsVersion','privacyNoticeVersion'])if(row[k]!==null&&(typeof row[k]!=='string'||!row[k]||row[k].length>250))return null;
  if(row.applicationsEnabled&&(!/^\/assets\/regulamentos\/[a-z0-9-]+\.pdf$/.test(row.rulesPath||'')||!/^\/[a-z0-9/_-]+\.html$/.test(row.privacyPath||'')||!row.termsVersion||!row.privacyNoticeVersion))return null;
  out[row.programme]=Object.freeze({applicationsEnabled:row.applicationsEnabled});
 }
 return Object.freeze(out);
}
export const statusText=row=>row==null?'Não foi possível confirmar a disponibilidade.':row.applicationsEnabled?'A inscrição nesta área ainda não está disponível.':'Candidaturas em breve.';
let inflight=null;
export async function readProgrammeStatus(){
 if(location.origin!=='https://lampmind.pages.dev')return null;
 if(inflight)return inflight;
 inflight=(async()=>{try{
  const {SUPABASE_URL,SUPABASE_ANON_KEY}=await import('./supabase-config.js');
  if(SUPABASE_URL!=='https://fggxyjgwuybzagzzniwx.supabase.co'||typeof SUPABASE_ANON_KEY!=='string')return null;
  const result=await fetch(SUPABASE_URL+'/rest/v1/rpc/lm_programme_public_status',{method:'GET',headers:{apikey:SUPABASE_ANON_KEY},credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(8000)});
  if(!result.ok)return null;
  return parseProgrammeStatus(await result.json());
 }catch{return null}})();
 try{return await inflight}finally{inflight=null}
}
export function showStatus(root,status){
 for(const role of roles){const slot=root.querySelector('[data-lm-programme-role="'+role+'"]');if(slot)slot.textContent=statusText(status?.[role]||null)}
 // Public gate is intentionally non-actionable until customer Auth/legal gates are approved.
 const overall=root.querySelector('[data-lm-programme-overall]');if(overall)overall.textContent=status?'As candidaturas ainda não estão disponíveis nesta área.':'Disponibilidade não confirmada. Não é possível candidatar-se nesta área.';
}
let activeRoot=null;
export async function refreshProgrammeStatus(){
 if(!['#programa','#afiliados','#parceiros'].includes(location.hash)){activeRoot=null;return}
 const root=document.querySelector('[data-lm-programme-live]');if(!root||root===activeRoot)return;
 activeRoot=root;const status=await readProgrammeStatus();
 if(root.isConnected&&root===activeRoot&&['#programa','#afiliados','#parceiros'].includes(location.hash))showStatus(root,status)
}
if(typeof window!=='undefined'){window.lmProgrammeStatusRefresh=refreshProgrammeStatus;window.addEventListener('lampmind:route',()=>void refreshProgrammeStatus());void refreshProgrammeStatus()}

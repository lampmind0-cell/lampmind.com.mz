const vm=require('vm'),assert=require('assert/strict'),code=require('node:fs').readFileSync(require('node:path').resolve(__dirname,'../../admin-founder-enrollment.js'),'utf8');
async function harness(origin,eligible=true,authz=true,initialAal='aal1'){
 const ids=['state','login','mfa','complete','enroll','mfa-form','qr','logout','password','code','email','mfa-help','login-form'];const el=Object.fromEntries(ids.map(id=>[id,{hidden:false,value:'',textContent:'',events:{},removeAttribute(k){delete this[k]},addEventListener(k,v){this.events[k]=v}}]));
 let creates=0,aal=initialAal,calls=[],factor=false;
 const sdk={createClient:(url,key,opt)=>{creates++;assert.equal(url,'https://fggxyjgwuybzagzzniwx.supabase.co');assert(key.startsWith('sb_publishable_'));assert.equal(opt.auth.persistSession,false);return {
 auth:{getUser:async()=>({data:{user:{id:'synthetic-only',is_anonymous:false}}}),signInWithPassword:async()=>{calls.push('login');return {data:{session:{}}}},signOut:async()=>{calls.push('signout')},onAuthStateChange:()=>{},mfa:{getAuthenticatorAssuranceLevel:async()=>({data:{currentLevel:aal}}),listFactors:async()=>({data:{totp:[]}}),enroll:async()=>{calls.push('enroll');factor=true;return {data:{id:'mock-factor',totp:{qr_code:'data:image/svg+xml;base64,AAAA'}}}},challengeAndVerify:async(x)=>{assert(factor);assert.equal(x.code,'123456');calls.push('verify');aal='aal2';return {data:{}}}}},
 rpc:async n=>{calls.push(n);return {data:n==='lm_admin_mfa_eligible'?eligible:authz&&aal==='aal2'}},
 from:()=>{throw Error('Any database table access forbidden in enrolment-only route')}
 }}};
 vm.runInNewContext(code,{window:{supabase:sdk,URL},location:{origin},document:{getElementById:id=>el[id],querySelectorAll:()=>[]},AbortSignal,fetch:()=>{throw Error('No network allowed in VM test')}});
 return {el,creates,calls,submit:async(id,event='submit')=>el[id].events[event]({preventDefault(){}})};
}
(async()=>{
 let invalid=await harness('https://staging-founder-admin.lampmind.pages.dev');assert.equal(invalid.creates,0);assert(invalid.el.login.hidden);
 let ordinary=await harness('https://lampmind.pages.dev',false);ordinary.el.email.value='test@example.invalid';ordinary.el.password.value='synthetic';await ordinary.submit('login-form');assert(ordinary.el.mfa.hidden);assert(ordinary.el.complete.hidden);
 let founder=await harness('https://lampmind.pages.dev');founder.el.email.value='test@example.invalid';founder.el.password.value='synthetic';await founder.submit('login-form');assert(!founder.el.mfa.hidden);assert(founder.el.complete.hidden);await founder.submit('enroll','click');assert(!founder.el.qr.hidden);founder.el.code.value='123456';await founder.submit('mfa-form');assert(!founder.el.complete.hidden);assert(founder.el.qr.hidden);assert(founder.calls.includes('lm_admin_authorized'));await founder.submit('logout','click');assert(founder.el.complete.hidden);
 let denied=await harness('https://lampmind.pages.dev',true,false,'aal2');denied.el.email.value='test@example.invalid';denied.el.password.value='synthetic';await denied.submit('login-form');assert(denied.el.complete.hidden);
 console.log('PASS enrollment-only frontend VM: wrong origin blocked, non-founder denied, founder AAL1 enroll then AAL2 guard required, logout clears; no DB table access or network.');
})().catch(e=>{console.error(e);process.exit(1)});
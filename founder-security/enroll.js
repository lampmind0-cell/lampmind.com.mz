"use strict";
(() => {
  const $=id=>document.getElementById(id);
  const tell=text=>{$("notice").textContent=text};
  // Never permit credentials, QR creation or Auth API calls from preview or local origins.
  if(location.origin!=="https://lampmind.pages.dev"){
    $("loginForm").hidden=true;tell("Por segurança, esta configuração está disponível exclusivamente no endereço oficial lampmind.pages.dev.");return;
  }
  // Password visibility is a local, explicit action only. Never persist or log it.
  const setPasswordVisibility=visible=>{const input=$("password"),toggle=$("passwordToggle");input.type=visible?"text":"password";toggle.setAttribute("aria-pressed",String(visible));toggle.title=visible?"Ocultar palavra-passe":"Mostrar palavra-passe";toggle.setAttribute("aria-label",toggle.title);$("eyeOpen").toggleAttribute("hidden",visible);$("eyeClosed").toggleAttribute("hidden",!visible)};
  const remaskPassword=()=>setPasswordVisibility(false);
  remaskPassword();
  $("passwordToggle").addEventListener("click",()=>{if(!$("passwordToggle").disabled)setPasswordVisibility($("password").type==="password")});
  const panels=["login","options","verify","success"];
  let client,factorId=null,busy=false,currentSection='dashboard',consultationTimer=null,consultationUntil=0;
  const display=id=>panels.forEach(p=>{$(p).hidden=p!==id});
  const sections=new Set(["dashboard","control","catalog","orders","clients","affiliates","partners","services","content","ai","feedback","notifications","security"]);
  let controlEpoch=0;const clearMetrics=()=>{controlEpoch++;$("ctrl").replaceChildren();window.LMOperatorOwner?.clear();window.LMRequestCentre?.clear();window.LMProgrammeQueue?.clear();window.LMGuestWebsiteReview?.clear();window.LMManualProject?.clear();window.lmOwnerServicePilot?.detach();clearDonna();document.querySelectorAll('[data-metric],[data-market-metric],[data-history-metric]').forEach(n=>n.textContent='');$('marketSnapshotMetrics').hidden=true;$('marketSnapshotStatus').textContent='';$('marketHistory').hidden=true;$('marketHistoryStatus').textContent=''};
  const clearTimer=()=>{if(consultationTimer!==null)clearTimeout(consultationTimer);consultationTimer=null};
  const clearSummary=()=>{window.lmOwnerServicePilot?.clear();clearTimer();consultationUntil=0;clearMetrics();$('workspace').hidden=true;$('protectedContent').hidden=true;$('authCard').hidden=false;$('workspaceNotice').textContent='';currentSection='dashboard'};
  const renderSection=(section,focus)=>{currentSection=sections.has(section)?section:'dashboard';document.querySelectorAll('[data-panel]').forEach(p=>p.hidden=p.id!=='section-'+currentSection);document.querySelectorAll('[data-section]').forEach(b=>{if(b.dataset.section===currentSection)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});if(focus)$('section-'+currentSection).querySelector('h2')?.focus({preventScroll:true})};
  const clearQR=()=>{$("qr").removeAttribute("src");$("secret").textContent="";$("qrArea").hidden=true};
  const lock=state=>{busy=state;document.querySelectorAll("button").forEach(b=>b.disabled=state)};
  const requireOK=r=>{if(r.error)throw Error("request");return r.data};
  const verifiedAdmin=async()=>{
    const {user}=requireOK(await client.auth.getUser());
    if(user?.app_metadata?.role!=="admin")throw Error("not-admin");
    return user;
  };
  async function reset(){
    remaskPassword();
    clearQR();clearSummary();factorId=null;$("code").value="";$("password").value="";$("email").value="";$("signout").hidden=true;display("login");
    if(client){try{await client.auth.signOut({scope:"local"})}catch(_){} client=null}
  }
  function build(){
    // The public/publishable key is not privileged. Only Auth and fixed guarded RPCs are called.
    return window.supabase.createClient("https://fggxyjgwuybzagzzniwx.supabase.co",
      "sb_publishable_vUgDaZomXIX6kZgV2K7N_A_snj2GvZt",
      {auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false,storageKey:"lampmind-founder-enrollment"},global:{headers:{"X-Client-Info":"lampmind-founder-enrollment"}}});
  }
  async function options(){
    await verifiedAdmin();
    const data=requireOK(await client.auth.mfa.listFactors());
    const factors=(data.totp||[]).filter(f=>f.status==="verified");
    const choice=$("factorChoice");choice.replaceChildren();
    factors.forEach((f,i)=>{const opt=document.createElement("option");opt.value=f.id;opt.textContent=f.friendly_name||"Autenticador "+(i+1);choice.append(opt)});
    $("existing").hidden=!factors.length;$("enrollBtn").hidden=!!factors.length;$("newText").hidden=!!factors.length;
    display("options");$("signout").hidden=false;
  }
  $("loginForm").addEventListener("submit",async e=>{
    e.preventDefault();if(busy)return;remaskPassword();lock(true);tell("");
    try{
      client=build();
      requireOK(await client.auth.signInWithPassword({email:$("email").value.trim(),password:$("password").value}));
      $("password").value="";await options();
    }catch(err){await reset();tell(err.message==="not-admin"?"Esta conta não tem autorização administrativa.":"Não foi possível iniciar sessão. Confirma os dados e tenta novamente.")}
    finally{$("password").value="";lock(false)}
  });
  $("enrollBtn").addEventListener("click",async()=>{
    if(busy||!client)return;lock(true);tell("");
    try{
      await verifiedAdmin();
      const data=requireOK(await client.auth.mfa.enroll({factorType:"totp",friendlyName:"LampMind",issuer:"LampMind"}));
      if(!data?.id||data.type!=="totp"||!data.totp?.qr_code||!data.totp?.secret)throw Error("enrollment");
      if(!data.totp.qr_code.startsWith("data:image/svg+xml;utf-8,"))throw Error("format");
      factorId=data.id;$("qr").src=data.totp.qr_code;$("secret").textContent=data.totp.secret;$("qrArea").hidden=false;display("verify");
    }catch(_){tell("Não foi possível iniciar a configuração. Termina sessão e tenta novamente.")}
    finally{lock(false)}
  });
  $("challengeBtn").addEventListener("click",()=>{
    if(busy||!client)return;factorId=$("factorChoice").value;if(!factorId)return;clearQR();display("verify");tell("");
  });
  $("verifyForm").addEventListener("submit",async e=>{
    e.preventDefault();if(busy||!client||!factorId)return;const code=$("code").value.trim();if(!/^[0-9]{6}$/.test(code))return;
    lock(true);tell("");
    try{
      await verifiedAdmin();
      requireOK(await client.auth.mfa.challengeAndVerify({factorId,code}));
      clearQR();$("code").value="";
      await verifiedAdmin();
      const factors=requireOK(await client.auth.mfa.listFactors());
      const {currentLevel}=requireOK(await client.auth.mfa.getAuthenticatorAssuranceLevel());
      if(currentLevel!=="aal2"||!(factors.totp||[]).some(f=>f.id===factorId&&f.status==="verified"))throw Error("not-verified");
      display("success");tell("Configuração confirmada. Termina a sessão quando acabares.");
    }catch(_){$("code").value="";tell("Não foi possível confirmar o autenticador. Usa um código novo; se persistir, termina a sessão e volta a entrar.")}
    finally{lock(false)}
  });
  async function terminateConsultation(message){if(busy)return;lock(true);await reset();tell(message);lock(false)}
  function armTimer(){clearTimer();consultationUntil=Date.now()+5*60*1000;consultationTimer=setTimeout(()=>void terminateConsultation("A sessão de consulta expirou. Volta a autenticar-te para continuar."),5*60*1000)}
  async function loadSummary(section="dashboard",{focus=false}={}){
    if(busy||!client||$("success").hidden||!sections.has(section))return;
    if(!$("workspace").hidden&&Date.now()>=consultationUntil){await terminateConsultation("A sessão de consulta expirou. Volta a autenticar-te para continuar.");return}
    lock(true);clearTimer();clearMetrics();$("protectedContent").hidden=true;
    if($("workspace").hidden)tell("A verificar a autorização no servidor…");else $("workspaceNotice").textContent="A verificar a sessão…";
    try{
      await verifiedAdmin();
      const {currentLevel}=requireOK(await client.auth.mfa.getAuthenticatorAssuranceLevel());
      if(currentLevel!=="aal2")throw Error("no-aal2");
      const result=requireOK(await client.rpc("lampmind_founder_operational_summary"));
      const keys=["legacy_free_materials","legacy_applications","legacy_service_requests","legacy_feedback"];
      if(result?.access!=="read_only"||result?.native_payments_enabled!==false||keys.some(key=>!Number.isSafeInteger(result[key])||result[key]<0))throw Error("invalid-summary");
      document.querySelectorAll("[data-metric]").forEach(n=>{const key=n.dataset.metric;if(keys.includes(key))n.textContent=String(result[key])});
      // Only the production founder's guarded RPC can read the cached verified source aggregate.
      let market=null;try{const r=await client.rpc("lampmind_founder_market_snapshot");if(!r.error)market=r.data}catch(_){}
      const snapshot=window.lmMarketSnapshot?.project(market)||{status:"unavailable",message:"Consulta comercial indisponível.",metrics:[]};
      $("marketSnapshotStatus").textContent=snapshot.message;
      if(snapshot.status==="ready"){document.querySelectorAll("[data-market-metric]").forEach(n=>{n.textContent=snapshot.metrics[Number(n.dataset.marketMetric)]||""});$("marketSnapshotMetrics").hidden=false;}

      if(snapshot.status==="ready"&&snapshot.reconciliation){$("marketHistoryStatus").textContent=snapshot.reconciliation.message;document.querySelectorAll("[data-history-metric]").forEach(n=>{n.textContent=snapshot.reconciliation.metrics[Number(n.dataset.historyMetric)]||""});$("marketHistory").hidden=false;}

      $("authCard").hidden=true;$("workspace").hidden=false;$("workspaceNotice").textContent="";
      $("protectedContent").hidden=document.hidden;renderSection(section,focus);armTimer();if(section==="affiliates"||section==="partners"){const ownerClient=client,role=section==="affiliates"?"affiliate":"partner";void window.LMProgrammeQueue?.mount(ownerClient,()=>client===ownerClient&&!$("workspace").hidden&&!$("protectedContent").hidden&&currentSection===section&&!document.hidden&&Date.now()<consultationUntil,role);}if(section==="orders"){const ownerClient=client;window.LMManualProject?.mount(ownerClient,()=>client===ownerClient&&!$("workspace").hidden&&!$("protectedContent").hidden&&currentSection==="orders"&&!document.hidden&&Date.now()<consultationUntil);}if(section==="security"){const ownerClient=client;window.LMOperatorOwner?.mount(ownerClient,()=>client===ownerClient&&!$("workspace").hidden&&!$("protectedContent").hidden&&currentSection==="security"&&!document.hidden&&Date.now()<consultationUntil);}if(section==="control"){const epoch=controlEpoch,ownerClient=client;window.LMControl?.($("ctrl"),ownerClient,()=>epoch===controlEpoch&&client===ownerClient&&!$("workspace").hidden&&!$("protectedContent").hidden&&!document.hidden&&currentSection==="control"&&Date.now()<consultationUntil);}if(section==="services"){const ownerClient=client,canConsult=()=>client===ownerClient&&!$("workspace").hidden&&!$("protectedContent").hidden&&currentSection==="services"&&!document.hidden&&Date.now()<consultationUntil;window.LMRequestCentre?.mount(ownerClient,canConsult);window.LMGuestWebsiteReview?.mount(ownerClient,canConsult);window.lmOwnerServicePilot?.mount($("ownerServicePilot"),ownerClient,()=>client===ownerClient&&!$("workspace").hidden&&!$("protectedContent").hidden&&currentSection==="services"&&!document.hidden&&Date.now()<consultationUntil,window.lmOwnerPilotHuman?.challenge);}
    }catch(_){clearSummary();tell("O servidor não autorizou esta consulta. Termina sessão e volta a autenticar-te para continuar.")}
    finally{lock(false)}
  }
  // Private founder-only experiment; normal authenticated session stays in memory.
  let donnaEpoch=0;
  function clearDonna(){donnaEpoch++;$("donnaFounderQuestion").value="";$("donnaFounderConsent").checked=false;$("donnaFounderAnswer").textContent="";$("donnaFounderStatus").textContent="Disponibilidade por confirmar."}
  $("donnaFounderVerify").addEventListener("click",async()=>{
    if(busy||!client||$("workspace").hidden||$("protectedContent").hidden||currentSection!=="ai"||Date.now()>=consultationUntil)return;
    const myClient=client,epoch=++donnaEpoch,btn=$("donnaFounderVerify");btn.disabled=true;$("donnaFounderStatus").textContent="A verificar acesso ao modelo, sem gerar texto…";
    try{const r=await myClient.functions.invoke("lm-donna-founder-preview",{body:{mode:"verify"}});if(epoch!==donnaEpoch||client!==myClient||$("workspace").hidden||$("protectedContent").hidden||currentSection!=="ai"||Date.now()>=consultationUntil)return;
      if(r.error||r.data?.status!=="metadata_verified")throw Error();
      $("donnaFounderStatus").textContent="Ligação Gemini confirmada (metadados). Quota e geração ainda por confirmar.";
    }catch(_){if(epoch===donnaEpoch&&client===myClient)$("donnaFounderStatus").textContent="Ligação Gemini indisponível ou não autorizada."}
    finally{if(epoch===donnaEpoch)btn.disabled=false}
  });
  $("donnaFounderForm").addEventListener("submit",async e=>{
    e.preventDefault();
    if(busy||!client||$("workspace").hidden||$("protectedContent").hidden||currentSection!=="ai"||Date.now()>=consultationUntil||!$("donnaFounderConsent").checked)return;
    const question=$("donnaFounderQuestion").value.trim(),language=$("donnaFounderLang").value,topic=$("donnaFounderTopic").value,epoch=++donnaEpoch;
    const myClient=client,btn=$("donnaFounderAsk");if(btn.disabled)return;btn.disabled=true;$("donnaFounderConsent").checked=false;$("donnaFounderQuestion").value="";$("donnaFounderAnswer").textContent="";$("donnaFounderStatus").textContent="A verificar acesso e quota gratuita…";
    try{
      const r=await myClient.functions.invoke("lm-donna-founder-preview",{body:{requestId:crypto.randomUUID(),question,language,topic,consent:true}});
      if(epoch!==donnaEpoch||client!==myClient||$("workspace").hidden||$("protectedContent").hidden||currentSection!=="ai"||Date.now()>=consultationUntil)return;
      if(r.error||r.data?.source!=="ai"||typeof r.data?.answer!=="string"||r.data.answer.length>1200)throw Error("unavailable");
      $("donnaFounderStatus").textContent="Resposta fundamentada com IA";$("donnaFounderAnswer").textContent=r.data.answer;
    }catch(_){if(epoch===donnaEpoch&&client===myClient)$("donnaFounderStatus").textContent="IA indisponível, quota ou autorização por confirmar. Nenhuma resposta simulada."}
    finally{if(epoch===donnaEpoch)btn.disabled=false}
  });
  $("summaryBtn").addEventListener("click",()=>void loadSummary("dashboard",{focus:true}));
  $("adminNav").addEventListener("click",e=>{const button=e.target.closest("button[data-section]");if(!button||$("workspace").hidden)return;void loadSummary(button.dataset.section,{focus:true})});
  $("refreshSummary").addEventListener("click",()=>{if(!$("workspace").hidden)void loadSummary(currentSection)});
  for(const id of ["signout","workspaceSignout"])$(id).addEventListener("click",()=>void terminateConsultation("Sessão terminada."));
  document.addEventListener("visibilitychange",()=>{if(document.hidden)remaskPassword();if($("workspace").hidden)return;if(document.hidden){clearMetrics();$("protectedContent").hidden=true}else if(!busy)void loadSummary(currentSection)});
  addEventListener("pagehide",()=>{remaskPassword();clearQR();clearSummary();$("code").value="";$("password").value="";$("email").value="";client=null;factorId=null});
  addEventListener("pageshow",e=>{if(e.persisted){remaskPassword();clearSummary();display("login");$("signout").hidden=true;tell("Inicia uma nova sessão para continuar.")}});
})();




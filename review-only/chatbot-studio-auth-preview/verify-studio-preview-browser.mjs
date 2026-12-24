import assert from 'node:assert/strict';import http from 'node:http';import {createRequire} from 'node:module';import {readFileSync} from 'node:fs';import {fixture,origin,email,pw} from './verify-studio-preview-auth.mjs';import {createStudioPreviewWorker} from './studio-preview-worker.mjs';
let pwlib;try{pwlib=createRequire(import.meta.url)('playwright')}catch{pwlib=createRequire(new URL('../managed-chatbot-review/package.json',import.meta.url))('playwright')}
const {chromium}=pwlib,mime={html:'text/html;charset=utf-8',css:'text/css;charset=utf-8',mjs:'text/javascript;charset=utf-8',js:'text/javascript;charset=utf-8',svg:'image/svg+xml'};
let x;let errors=[],browser,n=0;const check=(v,s)=>{assert.ok(v,s);console.log('PASS '+s);n++};
const serveAsset=async p=>{const f=p.slice(1),ext=f.split('.').pop();return new Response(readFileSync(new URL('./'+f,import.meta.url)),{headers:{'content-type':mime[ext]}})};
const server=http.createServer(async(req,res)=>{try{let body='';for await(let c of req)body+=c;let h=createStudioPreviewWorker({api:x.h,serveAsset});let r=await h(new Request(origin+req.url,{method:req.method,headers:{...req.headers,'cf-connecting-ip':'192.0.2.42'},...(req.method==='POST'?{body}:{})}),x.env);res.writeHead(r.status,Object.fromEntries(r.headers));res.end(Buffer.from(await r.arrayBuffer()))}catch(e){res.writeHead(500);res.end();errors.push(String(e))}});
await new Promise(r=>server.listen(18583,'127.0.0.1',r));
try{
 browser=await chromium.launch({executablePath:process.env.LM_CHROMIUM||'/tmp/chromium',headless:true,args:['--no-sandbox']});
 for(const width of [360,1366]){
  x=fixture({enabled:true});const c=await browser.newContext({viewport:{width,height:850}}),p=await c.newPage(),badNet=[];p.on('pageerror',e=>errors.push(e.message));c.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():(badNet.push(r.request().url()),r.abort()));
  await p.goto(origin+'/chatbot-studio.html');
  await p.getByRole('button',{name:'Iniciar sessão privada',exact:true}).waitFor();
  check(await p.locator('#studio-ai-ask').isDisabled(),width+' IA bloqueada sem sessão, login separado');
  await p.locator('#knowledge').fill('Qual é o horário? | Das 8h às 17h.');
  await p.getByRole('button',{name:'Aplicar configuração'}).click();
  await p.locator('#chat-message').fill('Qual é o horário?');await p.locator('#chat-send').click();
  check(await p.getByText('Das 8h às 17h.',{exact:true}).isVisible(),width+' FAQ local existente funciona sem rede/conta');
  await p.locator('#studio-auth-email').fill(email);await p.locator('#studio-auth-password').fill(pw);
  await p.getByRole('button',{name:'Iniciar sessão privada',exact:true}).click();
  await p.locator('#studio-auth-mfa').waitFor({state:'visible'});
  check(await p.locator('#studio-ai-ask').isDisabled(),width+' AAL1 não permite IA');
  check(await p.locator('#studio-auth-password').inputValue()==='',width+' palavra-passe limpa após submit');
  await p.locator('#studio-auth-code').fill('123456');await p.getByRole('button',{name:'Verificar código',exact:true}).click();
  await p.locator('#studio-auth-actions').waitFor({state:'visible'});await p.getByText('Sessão de teste',{exact:true}).waitFor();
  check(await p.locator('#studio-ai-ask').isEnabled(),width+' AAL2 fixture permite consulta');
  check((await c.cookies()).some(c=>c.name==='__Host-lm-studio-preview'&&c.httpOnly&&c.secure&&c.sameSite==='Strict'),width+' sessão de teste HttpOnly Secure Strict');
  await p.locator('#studio-ai-question').selectOption('apps');await p.locator('#studio-ai-ask').click();
  await p.getByText('Simulação de IA (teste técnico)',{exact:true}).waitFor();
  check(await p.getByText('Consulta as aplicações na Loja LampMind.',{exact:true}).isVisible(),width+' resposta fixture rotulada simulação, não IA real');
  check(await p.locator('#studio-ai-fact').innerText().then(s=>s.startsWith('Facto do catálogo:')),width+' facto oficial separado');
  await p.locator('#studio-ai').scrollIntoViewIfNeeded();await p.locator('#studio-ai').screenshot({path:'Studio_IA_Preview_'+width+'.png'});
  await p.locator('#studio-ai-language').selectOption('fr');await p.locator('#studio-ai-ask').click();
  await p.getByText('Réponse du catalogue (locale)',{exact:true}).waitFor();
  check(await p.locator('#studio-ai-answer').innerText().then(s=>/boutique LampMind/.test(s)),width+' quota esgotada fallback francês honesto');
  check(x.ai()===1,width+' máximo 1 fixture, sem segunda chamada');
  await p.getByRole('button',{name:'Terminar sessão privada'}).click();await p.getByRole('button',{name:'Iniciar sessão privada',exact:true}).waitFor();
  check(await p.locator('#studio-ai-ask').isDisabled(),width+' logout bloqueia nova consulta');
  check(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),width+' layout sem overflow');
  check(badNet.length===0,width+' nenhuma ligação externa do navegador');
  check(errors.length===0,width+' sem erro JavaScript');
  await c.close();x.db.close();x=null;
 }
 console.log('TOTAL '+n+' actual Chromium HTTP browser checks (mock identity and AI only)');
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r));if(x)x.db.close()}

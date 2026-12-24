import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
const {chromium}=createRequire(import.meta.url)('playwright');
const root=path.resolve(import.meta.dirname,'..');
const types={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.mjs':'text/javascript','.webp':'image/webp','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.json':'application/json','.mp4':'video/mp4'};
const server=http.createServer((req,res)=>{let file=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);if(fs.statSync(file,{throwIfNoEntry:false})?.isDirectory())file=path.join(file,'index.html');if(!file.startsWith(root+'/')||!fs.existsSync(file)){res.writeHead(404);return res.end()}res.setHeader('Content-Type',types[path.extname(file)]||'application/octet-stream');const range=req.headers.range;if(range&&path.extname(file)==='.mp4'){const size=fs.statSync(file).size,match=/bytes=(\d+)-(\d*)/.exec(range);if(match){const start=+match[1],end=match[2]?Math.min(+match[2],size-1):size-1;res.writeHead(206,{'Content-Range':`bytes ${start}-${end}/${size}`,'Accept-Ranges':'bytes','Content-Length':end-start+1});return fs.createReadStream(file,{start,end}).pipe(res)}}fs.createReadStream(file).pipe(res)});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
let checks=0;const check=(v,msg)=>{assert.ok(v,msg);checks++};let b;
try{
 b=await chromium.launch({executablePath:'/tmp/chromium',headless:true,args:['--no-sandbox']});
 for(const [w,h] of [[360,780],[390,844],[768,1024],[820,1180],[1280,900],[1440,900]]){
 const p=await b.newPage({viewport:{width:w,height:h},deviceScaleFactor:1,isMobile:w<=390,hasTouch:w<=820,reducedMotion:'reduce'});
 const errors=[];p.on('pageerror',e=>errors.push(String(e)));
 await p.route('**/*',r=>r.request().url().startsWith(base)||r.request().url().startsWith('data:')?r.continue():r.abort());
 await p.goto(base+'/#inicio');
 const home=p.locator('.lm-journey');
 check(await home.isVisible(),'home entry visible '+w);
 const carousel=p.locator('.lm65-real-highlights');
 check(await carousel.isVisible(),'highlights visible '+w);
 check(await carousel.locator('.lm65-dot').count()===5,'5 slides '+w);
 check(await carousel.locator('.lm65-screen img').count()===2,'authentic slideshow images '+w);
 check(await carousel.locator('.lm65-nav').evaluate(el=>el.scrollWidth<=el.clientWidth+1),'carousel controls fit '+w);
 check(await carousel.locator('.lm65-pause,.lm65-video-toggle,.lm65-credit,.lm65-media-caption').count()===0,'no internal media controls or credits '+w);
 check(await p.locator('footer #lm-motion-toggle').count()===1,'motion control located outside hero '+w);
 check(await p.locator('footer #lm-highlight-credits a[href*="sketchfab"]').count()===1,'source attribution outside hero '+w);
 check(await p.locator('footer #lm-highlight-credits a[href*="creativecommons"]').count()===1,'license outside hero '+w);
 await carousel.locator('[data-index="1"]').click();
 check(await carousel.locator('video').count()===1,'rotor video element '+w);
 check(await carousel.locator('video').evaluate(v=>!v.getAttribute('src')&&v.muted&&v.preload==='none'&&v.paused),'reduced motion no video download '+w);
 check(await carousel.locator('video').getAttribute('aria-describedby')==='lm-highlight-credits','accessible linkage to credit '+w);
 check(await carousel.locator('.lm65-pause,.lm65-video-toggle,.lm65-credit,.lm65-media-caption').count()===0,'zero internal controls/labels in rotor slide '+w);
 check(!/Blender|Pausar|MEDIAWITTROCK|CC BY/.test(await carousel.innerText()),'no visible technical labels on rotor '+w);
 if(w===390||w===1440){await carousel.scrollIntoViewIfNeeded();await p.screenshot({path:path.join(root,'compact-rotor-'+w+'.png')})}
 await carousel.locator('[data-index="2"]').click();
 check(await carousel.locator('video').evaluate(v=>!v.getAttribute('src')&&v.muted&&v.paused),'reduced motion no editor video download '+w);
 check(await carousel.locator('.lm65-pause,.lm65-video-toggle,.lm65-credit,.lm65-media-caption').count()===0,'no internal controls on editor '+w);
 if(w===390||w===1440){await carousel.scrollIntoViewIfNeeded();await p.screenshot({path:path.join(root,'compact-editor-'+w+'.png')})}
 await carousel.locator('[data-index="3"]').click();
 check(await carousel.locator('.lm65-screen img').count()===3,'book covers on slide '+w);
 await carousel.locator('[data-direction="1"]').click();
 check(await carousel.getByText('APLICAÇÕES LAMPMIND',{exact:true}).isVisible(),'manual next slide '+w);
 await carousel.locator('[data-direction="-1"]').click();
 check(await carousel.getByText('BIBLIOTECA DIGITAL',{exact:true}).isVisible(),'manual previous slide '+w);
 await carousel.locator('[data-index="0"]').click();
 await p.evaluate(()=>window.scrollTo(0,0));
 check(await home.getByRole('button').count()===3,'three routes '+w);
 check(await p.locator('.lm-explore-card').count()===6,'all six home discovery cards '+w);
 check(await p.locator('.lm-explore-card').evaluateAll(els=>els.every(e=>e.scrollWidth<=e.clientWidth+1)), 'home discovery cards no overflow '+w);
 check(await p.locator('.lm-explore-card button').evaluateAll(els=>els.every(e=>e.getBoundingClientRect().height>=44)), 'home discovery targets 44px '+w);
 if(w<=390)check(await p.locator('.lm-explore-card').evaluateAll(els=>els.every(e=>e.getBoundingClientRect().height<=205)), 'phone discovery cards compact '+w);
 if(w===768||w===820)check(await p.locator('.lm-explore-card-art').evaluateAll(els=>els.every(e=>e.getBoundingClientRect().height<=80)), 'tablet art compact '+w);

 const overflow=async()=>await p.evaluate(()=>Math.max(document.documentElement.scrollWidth,document.body.scrollWidth)<=innerWidth+1);
 check(await overflow(),'home overflow '+w);
 for(const [q,pattern] of [['chatbot',/Chatbot/i],['motor',/Máquinas|Motores/i],['Ladder',/Ladder/i]]){
  await p.getByRole('searchbox',{name:'Pesquisar na LampMind'}).fill(q);
  check(await p.locator('#lm-global-search-results').isVisible(),'global search '+q+' '+w);
  check(pattern.test(await p.locator('#lm-global-search-results').innerText()),'relevant destinations '+q+' '+w);
 }
 await p.getByRole('searchbox',{name:'Pesquisar na LampMind'}).press('Escape');await p.evaluate(()=>document.activeElement?.blur())
 await p.screenshot({path:path.join(root,'home-'+w+'.png')});
 await home.getByRole('button',{name:/Comprar/}).click();
 const shop=p.locator('#lm58-root');
 await shop.waitFor({state:'visible'});
 check(await p.locator('#lm59-catalog-grid article').count()===14,'all 14 '+w);
 check(await p.evaluate(()=>window.lmPublicCatalogue().filter(p=>p.priceType==='free').length)===8,'eight free '+w);
 check(await p.locator('#lm59-catalog-grid a[href*="go.hotmart.com"]').count()===2,'two Hotmart '+w);
 check(await p.locator('#lm59-catalog-grid a[href*="supabase.co/storage"]').count()===5,'five ebooks '+w);
 check(await p.locator('#lm59-catalog-grid a[href^="/apps/"]').count()===3,'three apps '+w);
 check(await p.locator('#lm59-catalog-grid img.lm-book-image').count()===5,'five real book covers '+w);
 check(await p.locator('#lm59-catalog-grid img.lm-shop-product-preview').count()===5,'five local authentic app/editor thumbnails '+w);
 check(await shop.evaluate(el=>el.scrollWidth<=el.clientWidth+1),'shop overflow '+w);
 check(await p.locator('#lm59-catalog-grid article').evaluateAll(els=>els.every(x=>x.scrollWidth<=x.clientWidth+1 && x.scrollHeight<=x.clientHeight+1)),'cards no clipping '+w);
 await p.mouse.move(1,1);await p.screenshot({path:path.join(root,'shop-'+w+'.png')});
 if(w===390){await shop.evaluate(el=>{el.scrollTop=310});await p.screenshot({path:path.join(root,'shop-products-390.png')});await shop.evaluate(el=>{el.scrollTop=0})}
 await shop.getByRole('button',{name:/Só gratuitos/}).click();
 check(await p.locator('#lm59-catalog-grid article').count()===8,'free chip '+w);
 check(await shop.getByRole('button',{name:/Só gratuitos/}).getAttribute('aria-pressed')==='true','free aria '+w);
 await shop.locator('[data-shop-category="E-books"]').click();
 check(await p.locator('#lm59-catalog-grid article').count()===5,'category + free '+w);
 check(await shop.locator('[data-shop-category="E-books"]').getAttribute('aria-pressed')==='true','category aria '+w);
 await shop.getByRole('searchbox').fill('ladder');
 check(await p.locator('#lm59-catalog-grid article').count()===1,'search '+w);
 await shop.getByRole('button',{name:'Limpar',exact:true}).click();
 check(await p.locator('#lm59-catalog-grid article').count()===14,'reset '+w);
 await shop.locator('summary').click();
 await shop.locator('#lm59-filter-price').selectOption('external');
 check(await p.locator('#lm59-catalog-grid article').count()===2,'advanced external '+w);
 await shop.getByRole('button',{name:'Limpar',exact:true}).click();
 check(await p.locator('#lm59-catalog-grid article').count()===14,'advanced reset '+w);
 if(w===1440){
 const ids=await p.locator('#lm59-catalog-grid [data-id]').evaluateAll(a=>a.map(el=>el.dataset.id));
 for(const id of ids){
 await p.locator('#lm59-catalog-grid [data-id="'+id+'"]').click();
 check(p.url().endsWith('#produto-'+id),'all detail routes '+id);
 const links=await shop.locator('a[href]').evaluateAll(a=>a.map(el=>el.getAttribute('href')));
 for(const href of links.filter(h=>h.startsWith('/')||h.startsWith('./'))){const response=await p.request.get(new URL(href,base).toString());check(response.ok(),'local resource '+href)}
 await shop.locator('[data-lm59="catalog"]').click();
 }
 check(await p.locator('#lm59-catalog-grid article').count()===14,'all details return');
 }
 await shop.getByRole('button',{name:/Ver detalhes de Programação Ladder/}).click();
 check(await shop.getByRole('heading',{name:/Programação Ladder/}).isVisible(),'detail route '+w);
 check(await shop.getByRole('button',{name:'Voltar à Loja',exact:true}).count()===1,'one back to shop '+w);
 check(await shop.locator('a[href*="supabase.co/storage"]').count()===1,'detail link unchanged '+w);
 await p.goBack();
 check(await p.locator('#lm59-catalog-grid article').count()===14,'browser back '+w);
 check(await shop.getByRole('button',{name:'Voltar à página anterior'}).isVisible(),'visible return control '+w);
 await p.keyboard.press('Escape');
 await p.waitForFunction(()=>!document.getElementById('lm58-root').classList.contains('lm58-open'));
 check(await home.isVisible(),'close/back home '+w);
 await home.getByRole('button',{name:/Criar com IA/}).click();check(p.url().endsWith('#studio'),'home create route '+w);
 check(await p.locator('.lm-quality-task').count()===5,'five actual task cards '+w);
 check(await p.locator('.lm-quality-task img').count()===5,'five actual task previews '+w);
 check(await p.locator('.lm-quality-task').evaluateAll(a=>a.every(el=>el.scrollWidth<=el.clientWidth+1)),'task cards no overflow '+w);
 check(await p.locator('.lm-studio-grid').evaluate(el=>el.compareDocumentPosition(document.querySelector('.lm67-trailers'))&Node.DOCUMENT_POSITION_FOLLOWING),'task choices before supplementary showcase '+w);
 await p.locator('.lm-quality-task img').first().scrollIntoViewIfNeeded();await p.waitForFunction(()=>{const i=document.querySelector('.lm-quality-task img');return i?.complete&&i.naturalWidth>0});check(await p.locator('.lm-quality-task img').first().evaluate(i=>i.naturalWidth>0),'first studio image decoded '+w);await p.evaluate(()=>scrollTo(0,0));await p.screenshot({path:path.join(root,'studio-'+w+'.png')});
 await p.goto(base+'/#inicio');
 await home.getByRole('button',{name:/Aprender e simular/}).click();check(p.url().endsWith('#academia'),'home learning route '+w);
 check(await p.locator('.lm-quality-course-visual img').count()===1,'authentic lesson preview '+w);
 check(await p.locator('.lm-quality-course-goals span').count()===3,'three factual learning outcomes '+w);
 check(await p.locator('.lm-quality-course').evaluate(el=>el.scrollWidth<=el.clientWidth+1),'course card no overflow '+w);
 await p.locator('.lm-quality-course-visual img').scrollIntoViewIfNeeded();await p.waitForFunction(()=>{const i=document.querySelector('.lm-quality-course-visual img');return i?.complete&&i.naturalWidth>0});check(await p.locator('.lm-quality-course-visual img').evaluate(i=>i.naturalWidth>0),'real course image decoded '+w);await p.evaluate(()=>scrollTo(0,0));await p.screenshot({path:path.join(root,'academy-'+w+'.png')});
 await p.getByRole('button',{name:'Explorar simuladores e ferramentas de cálculo'}).click();check(p.url().endsWith('#simuladores'),'academy simulation route '+w);
 await p.goto(base+'/#inicio');
 if(w<=390){
 check(await p.locator('.bottom').isVisible(),'bottom nav mobile '+w);
 await p.locator('.bottom [data-nav="academy"]').click();
 check(p.url().endsWith('#academia'),'mobile learn navigation '+w);
 await p.locator('.bottom [data-nav="home"]').click();
 check(p.url().endsWith('#inicio'),'mobile home nav '+w);
 check(await p.locator('#donna-fab').isVisible(),'Donna still visible '+w);
 const fab=p.locator('#donna-fab');const before=await fab.boundingBox();
 check(before.y+before.height<=h-56,'Donna above bottom nav '+w);
 const client=await p.context().newCDPSession(p);
 const x=Math.round(before.x+before.width/2),y=Math.round(before.y+before.height/2);
 await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
 await client.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x-95,y:y-150}]});
 await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 const after=await fab.boundingBox();
 check(after.x<before.x-50&&after.y<before.y-100,'Donna dragged touch '+w);
 check(after.width===before.width&&after.height===before.height,'Donna no stretch '+w);
 check(!await p.locator('#donna-panel').evaluate(el=>el.classList.contains('open')),'no accidental panel during drag '+w);
 await fab.tap();check(await p.locator('#donna-panel').evaluate(el=>el.classList.contains('open')),'Donna tap opens '+w);await p.locator('#donna-close').tap();
 check(!await p.locator('#donna-panel').evaluate(el=>el.classList.contains('open')),'Donna closes '+w);
 }
 for(const [file,hash] of [['website-studio.html','#studio'],['chatbot-studio.html','#studio'],['document-studio.html','#studio'],['media-studio.html','#studio'],['servicos-digitais.html','#servicos']]){
  await p.goto(base+'/'+file);
  const back=p.locator('header .lm-nav-back');
 if(file==='document-studio.html')check(await p.locator('header .brand img').evaluate(i=>i.complete&&i.naturalWidth>0),'official logo loaded '+w);
  check(await back.count()===1&&await back.isVisible(),'single consistent back '+file+' '+w);
  check((await back.boundingBox()).height>=44,'reachable back '+file+' '+w);
 check(await p.locator('header').first().evaluate(el=>el.scrollWidth<=innerWidth+1),'header no overflow '+file+' '+w);
 if(w===390&&['website-studio.html','media-studio.html','servicos-digitais.html'].includes(file))await p.screenshot({path:path.join(root,'nav-'+file.replace('.html','')+'-390.png')});
  await back.click();check(p.url().endsWith(hash),'correct back target '+file+' '+w);
 }
 check(errors.length===0, 'no page errors: '+errors.join(';'));
 await p.close(); console.log('PASS '+w+'x'+h);
 }
 for(const [w,h] of [[390,844],[1440,900]]){
 const auto=await b.newPage({viewport:{width:w,height:h},reducedMotion:'no-preference',isMobile:w===390,hasTouch:w===390});
 await auto.route('**/*',r=>r.request().url().startsWith(base)||r.request().url().startsWith('data:')?r.continue():r.abort());
 await auto.goto(base+'/#inicio');const autoHero=auto.locator('.lm65-real-highlights');await autoHero.scrollIntoViewIfNeeded();await auto.mouse.move(1,1);
 check(await autoHero.locator('.lm65-pause,.lm65-video-toggle').count()===0,'no media controls in normal hero '+w);
 check(await autoHero.locator('[data-index="0"]').getAttribute('aria-current')==='true','normal initial slide '+w);
 if(w===1440){
 await auto.waitForFunction(()=>document.querySelector('.lm65-real-highlights [data-index="1"]')?.getAttribute('aria-current')==='true',null,{timeout:11000});
 check(await autoHero.locator('[data-index="1"]').getAttribute('aria-current')==='true','normal autoplay advanced '+w);
 }else await autoHero.locator('[data-index="1"]').tap();
 await auto.waitForFunction(()=>{const v=document.querySelector('.lm65-real-highlights video');return v?.currentTime>0&&!v.paused&&v.muted},null,{timeout:12000});
 check(await autoHero.locator('video').evaluate(v=>v.currentTime>0&&!v.paused&&v.muted),'rotor auto plays, silent '+w);
 await autoHero.locator('[data-index="2"]').click();await auto.waitForFunction(()=>{const v=document.querySelector('.lm65-real-highlights video');return v?.currentTime>0&&!v.paused&&v.muted},null,{timeout:12000});
 check(await autoHero.locator('video').evaluate(v=>v.currentTime>0&&!v.paused&&v.muted),'editor auto plays, silent '+w);
 const toggle=auto.locator('footer #lm-motion-toggle');check(await toggle.count()===1,'explicit footer motion control '+w);await toggle.click();
 check(await toggle.getAttribute('aria-pressed')==='true','footer motion pause '+w);
 await autoHero.scrollIntoViewIfNeeded();await auto.waitForFunction(()=>document.querySelector('.lm65-real-highlights video')?.paused);
 check(await autoHero.locator('video').evaluate(v=>v.paused),'motion pause stops video '+w);
 if(w===1440){await auto.waitForTimeout(8100);check(await autoHero.locator('[data-index="2"]').getAttribute('aria-current')==='true','footer pause persists across visible interval')}
 await toggle.click();check(await toggle.getAttribute('aria-pressed')==='false','footer motion resume '+w);await autoHero.scrollIntoViewIfNeeded();await auto.evaluate(()=>document.activeElement?.blur());
 await auto.waitForFunction(()=>{const v=document.querySelector('.lm65-real-highlights video');return v&&!v.paused},null,{timeout:12000});
 check(await autoHero.locator('video').evaluate(v=>!v.paused),'footer resume restores autoplay '+w);
 await auto.close();console.log('PASS normal motion '+w+' autoplay clips, footer stop/resume');}
 console.log('PASS '+checks+' checks');
}finally{await b?.close();server.close()}

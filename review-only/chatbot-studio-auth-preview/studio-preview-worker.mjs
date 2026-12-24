import {createStudioAuthHandler} from './studio-preview-auth.mjs';
const route=createStudioAuthHandler(),assets=new Set(['/','/chatbot-studio.html','/chatbot-studio.mjs','/ai-workbench.css','/studio-draft.mjs','/public-language.js','/chatbot-ai-preview.mjs','/chatbot-ai-preview.css','/lampmind-favicon-v2.svg']);
const headers={'cache-control':'no-store','x-content-type-options':'nosniff','referrer-policy':'no-referrer','x-robots-tag':'noindex, nofollow','content-security-policy':"default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'"};
export function createStudioPreviewWorker({api=route,serveAsset}={}){
 return async(req,env)=>{
  const u=new URL(req.url),p=u.pathname;
  if(env.STUDIO_PREVIEW_ONLY!=='true'||u.origin!==env.STUDIO_PREVIEW_ORIGIN||u.search)return new Response('Not found',{status:404,headers});
  if(p.startsWith('/api/'))return api(req,env);
  if(req.method!=='GET'||!assets.has(p))return new Response('Not found',{status:404,headers});
  const assetPath=p==='/'?'/chatbot-studio.html':p;
  const r=serveAsset?await serveAsset(assetPath):await env.STUDIO_PREVIEW_ASSETS.fetch(new Request(u.origin+assetPath,{method:'GET'}));
  const out=new Headers(r.headers);for(const [k,v] of Object.entries(headers))out.set(k,v);return new Response(r.body,{status:r.status,headers:out});
 };
}
export default {fetch:createStudioPreviewWorker()};

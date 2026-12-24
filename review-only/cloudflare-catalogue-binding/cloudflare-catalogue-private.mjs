// Private wrapper: shut off if missing secret; do not expose access token in URL or JS.
import catalogue from './cloudflare-catalogue-preview.mjs';
import {scheduled} from './cloudflare-catalogue-binding-smoke.mjs';
const enc=new TextEncoder();
const equal=async(a,b)=>{if(typeof a!=='string'||typeof b!=='string'||a.length>256||b.length<32||b.length>256)return false;const x=new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(a))),y=new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(b)));let diff=0;for(let i=0;i<x.length;i++)diff|=x[i]^y[i];return diff===0};
const headers={'cache-control':'no-store','x-content-type-options':'nosniff','referrer-policy':'no-referrer'};
export default {scheduled,async fetch(req,env){
 let credential='';try{const h=req.headers.get('authorization');if(h?.startsWith('Basic ')&&h.length<=512){let x=atob(h.slice(6));if(x.startsWith('review:'))credential=x.slice(7)}}catch{}
 if(!await equal(credential,env?.CATALOGUE_PREVIEW_ACCESS))return new Response('Acesso privado necessário.',{status:401,headers:{...headers,'www-authenticate':'Basic realm="LampMind private review", charset="UTF-8"','content-type':'text/plain;charset=UTF-8'}});
 const u=new URL(req.url);
 if(req.method==='GET'&&u.pathname==='/private-health'&&!u.search){
  let control=null;try{control=await env.CATALOGUE_AI_DB.prepare('SELECT enabled,free_plan_verified,approved_marker FROM (SELECT enabled,free_plan_verified,utc_day AS approved_marker FROM catalogue_ai_control WHERE singleton=1)').first()}catch{}
  return Response.json({preview:'isolated_private',aiBinding:typeof env.AI?.run==='function',d1Control:control!==null,aiEnabled:env.CATALOGUE_AI_ENABLED==='true'&&control?.enabled===1&&control?.free_plan_verified===1,invokedModel:false},{status:control!==null?200:503,headers});
 }
 // No inference possible while flag disabled; UI local fallback.
 return catalogue.fetch(req,env);
}};

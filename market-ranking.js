/* LampMind marketplace ranking; public payload holds only eligible product IDs, no customer data. */
(function (scope) {
  'use strict';
  const SKU = /^[a-z0-9-]{1,80}$/;
  const EMPTY = Object.freeze({trend:Object.freeze([]), best:Object.freeze([]), new:Object.freeze([])});
  function validate(payload, now=Date.now()) {
    if (!payload || payload.version!==1 || !Number.isFinite(now)) return EMPTY;
    const created=Date.parse(payload.generatedAt), expires=Date.parse(payload.expiresAt);
    if (!Number.isFinite(created)||!Number.isFinite(expires)||expires<=now||created>now+30000||expires<=created||expires-created>86400000) return EMPTY;
    const ids=key=>Array.isArray(payload[key]) && payload[key].length<=2000 && payload[key].every(v=>typeof v==='string'&&SKU.test(v)) && new Set(payload[key]).size===payload[key].length ? Object.freeze(payload[key].slice()) : EMPTY[key];
    return Object.freeze({trend:ids('trend'),best:ids('best'),new:ids('new')});
  }
  function eligible(items, snapshot, available) {
    const ids=new Set(items.filter(available).map(p=>p.id));
    return Object.fromEntries(['trend','best','new'].map(k=>[k,(snapshot[k]||[]).filter(id=>ids.has(id))]));
  }
  function modes(items, snapshot, available) {
    const e=eligible(items,snapshot,available), out=['featured'];
    if(e.trend.length>=2)out.unshift('trend');
    if(e.best.length>=2)out.push('best');
    if(e.new.length>=2)out.push('new');
    return out;
  }
  function resolve(items,snapshot,available,preferred='auto') {
    const choices=modes(items,snapshot,available);
    return choices.includes(preferred)?preferred:choices[0];
  }
  function order(items,{snapshot=EMPTY,mode='auto',available=()=>true,editorialRank=()=>0}={}) {
    const selected=resolve(items,snapshot,available,mode);
    const ranks=new Map((snapshot[selected]||[]).map((id,i)=>[id,i]));
    return items.map((p,i)=>({p,i})).sort((a,b)=>{
      const av=Number(available(b.p))-Number(available(a.p));
      if(av) return av;
      const signal=(ranks.get(a.p.id)??Infinity)-(ranks.get(b.p.id)??Infinity);
      if(!Number.isNaN(signal)&&signal) return signal;
      return editorialRank(a.p)-editorialRank(b.p)||a.i-b.i;
    }).map(x=>x.p);
  }
  const api=Object.freeze({EMPTY,validate,eligible,modes,resolve,order});
  if(typeof module==='object'&&module.exports)module.exports=api;
  else scope.LampMindMarketRanking=api;
})(typeof globalThis!=='undefined'?globalThis:this);

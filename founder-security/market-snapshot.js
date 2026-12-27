"use strict";
(function(root){
 const project=(v,now=Date.now())=>{
  const no={status:"unavailable",message:"Os indicadores comerciais ainda não estão disponíveis.",metrics:[]};
  const n=x=>Number.isSafeInteger(x)&&x>=0;
  if(!v||v.status!=="ready"||v.version!==1||v.source!=="catalogue-confirmed"||v.currency!=="MZN"||typeof v.checkedAt!=="string"||!/^\d{4}-\d\d-\d\dT/.test(v.checkedAt))return no;
  const checked=Date.parse(v.checkedAt);
  if(!Number.isFinite(checked)||checked>now+5*60*1000||![v.orders,v.grossMinor,v.feeMinor,v.netMinor,v.entitlements,v.reconciledOrders].every(n)||v.orders<v.entitlements||v.orders<v.reconciledOrders||v.grossMinor!==v.feeMinor+v.netMinor||v.walletMinor!==null)return no;
  if((v.orders===0&&v.grossMinor!==0)||(v.orders>0&&v.grossMinor===0))return no;
  if(v.orders>0&&v.orders===v.reconciledOrders){
   if(!n(v.availableCreditMinor)||!n(v.maturingCreditMinor)||v.availableCreditMinor+v.maturingCreditMinor!==v.netMinor)return no;
  }else if(v.availableCreditMinor!==null||v.maturingCreditMinor!==null)return no;
  const money=new Intl.NumberFormat("pt-MZ",{style:"currency",currency:"MZN",minimumFractionDigits:2,maximumFractionDigits:2});
  const date=new Intl.DateTimeFormat("pt-MZ",{dateStyle:"short",timeStyle:"short",timeZone:"Africa/Maputo"});
  const fmt=x=>x===null?"Por confirmar":money.format(x/100);
  const stale=now-checked>45*60*1000;
  return {status:"ready",message:"Última consulta confirmada: "+date.format(new Date(checked))+" (Maputo). "+(stale?"Aguardando nova actualização.":"Os valores não representam o saldo disponível da carteira."),metrics:[String(v.orders),fmt(v.grossMinor),fmt(v.feeMinor),fmt(v.netMinor),String(v.entitlements),String(v.reconciledOrders),fmt(v.availableCreditMinor),fmt(v.maturingCreditMinor),"Por confirmar"]};
 };
 if(typeof module!=="undefined"&&module.exports)module.exports={project};
 else root.lmMarketSnapshot=Object.freeze({project});
})(typeof window!=="undefined"?window:globalThis);

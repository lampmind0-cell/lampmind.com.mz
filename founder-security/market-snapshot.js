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
  const historical=v.historicalReconciliation;
  let reconciliation=null;
  if(historical&&historical.version===1&&historical.source==="paired-archive-and-catalogue"&&historical.currency==="MZN"&&historical.providerSource==="epay-dashboard-observation"&&historical.providerScope==="all-time"&&typeof historical.providerObservedAt==="string"){
   const t=Date.parse(historical.providerObservedAt),a=historical.catalogue,b=historical.pilots,c=historical.total,p=historical.provider;
   const valid=z=>z&&[z.orders,z.grossMinor,z.feeMinor,z.netMinor].every(n)&&z.grossMinor===z.feeMinor+z.netMinor;
   if(Number.isFinite(t)&&t<=now+5*60*1000&&valid(a)&&valid(b)&&valid(c)&&p&&[p.orders,p.netMinor,p.availableMinor].every(n)&&["orders","grossMinor","feeMinor","netMinor"].every(k=>c[k]===a[k]+b[k])&&n(historical.uniqueProviderPayments)&&historical.uniqueProviderPayments===c.orders){
    const delta=p.netMinor-c.netMinor,countDelta=p.orders-c.orders;
    reconciliation={message:"Consulta histórica da ePay: "+date.format(new Date(t))+" (Maputo; minuto aproximado). Não é uma leitura em tempo real. "+(delta===0&&countDelta===0?"Totais agregados coincidem; a liquidação individual não foi conciliada.":"Totais agregados divergem; é necessária revisão."),metrics:[String(a.orders),fmt(a.grossMinor),fmt(a.feeMinor),fmt(a.netMinor),String(b.orders),fmt(b.grossMinor),fmt(b.feeMinor),fmt(b.netMinor),String(c.orders),fmt(c.grossMinor),fmt(c.feeMinor),fmt(c.netMinor),String(p.orders),fmt(p.netMinor),fmt(p.availableMinor),money.format(delta/100)]};
   }
  }
  const stale=now-checked>45*60*1000;
  return {status:"ready",message:"Última consulta confirmada: "+date.format(new Date(checked))+" (Maputo). "+(stale?"Aguardando nova actualização.":"Os valores não representam o saldo disponível da carteira."),reconciliation,metrics:[String(v.orders),fmt(v.grossMinor),fmt(v.feeMinor),fmt(v.netMinor),String(v.entitlements),String(v.reconciledOrders),fmt(v.availableCreditMinor),fmt(v.maturingCreditMinor),"Por confirmar"]};
 };
 if(typeof module!=="undefined"&&module.exports)module.exports={project};
 else root.lmMarketSnapshot=Object.freeze({project});
})(typeof window!=="undefined"?window:globalThis);

"""Local, isolated payment sandbox. No provider connections or real money."""
import os, time, hmac, hashlib
from dataclasses import dataclass, asdict
from threading import RLock
from typing import Literal
from uuid import uuid4
from fastapi import APIRouter, Header, HTTPException, Request, Depends
from pydantic import BaseModel, ConfigDict, Field
from app.unit_economics import EconomicsInput, quote as economics_quote

ACTORS = {"test-client":"client","test-client-b":"client","test-affiliate":"affiliate","test-partner":"partner","test-founder":"founder"}
CATALOG = {"test-product": (10000, "test-partner", 8000, "test-affiliate", 500)}
REFS = {"test-ref":"test-affiliate"}
Method = Literal["mpesa", "emola", "bank"]

def signature(secret, data):
    return hmac.new(secret.encode(), data, hashlib.sha256).hexdigest()

def issue_test_token(secret, actor, expiry):
    payload = f"{actor}.{expiry}"
    return f"{payload}.{signature(secret,payload.encode())}"

class Strict(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)
class OrderIn(Strict):
    product_id: str = Field(max_length=64)
    referral: str | None = Field(default=None,max_length=64)
    method: Method = "mpesa"
class PaymentEvent(Strict):
    event_id: str = Field(min_length=1,max_length=128)
    order_id: str = Field(max_length=64)
    amount_minor: int = Field(gt=0, le=1_000_000_000)
    currency: Literal["MZN"]
    status: Literal["settled","failed"]
class WithdrawalIn(Strict):
    amount_minor: int = Field(gt=0,le=1_000_000_000)
    method: Method = "mpesa"
class ReviewIn(Strict):
    decision: Literal["approve","reject"]

@dataclass(frozen=True)
class Ledger:
    actor_id: str
    source: str
    delta_minor: int
    reason: str
    bucket: str = "available"

def build_router(enabled=None, auth_secret=None, webhook_secret=None, min_withdraw_minor=500):
    if enabled is None:
        enabled = os.getenv("LAMPMIND_PAYMENT_MODE") == "local-sandbox" and os.getenv("LAMPMIND_ENV") == "development"
    auth_secret = auth_secret or os.getenv("LAMPMIND_SANDBOX_AUTH_SECRET","")
    webhook_secret = webhook_secret or os.getenv("LAMPMIND_SANDBOX_WEBHOOK_SECRET","")
    ready = enabled and len(auth_secret)>=32 and len(webhook_secret)>=32 and auth_secret != webhook_secret
    router=APIRouter(prefix="/api/payments/sandbox",tags=["SYNTHETIC ONLY"])
    lock=RLock()
    orders,withdrawals,events,idem={}, {}, {}, {}
    ledger=[]
    reconciled=set()
    if not isinstance(min_withdraw_minor,int) or min_withdraw_minor<=0: ready=False
    def unavailable():
        if not ready: raise HTTPException(503,"Local payment sandbox disabled")
    def auth(authorization: str | None = Header(default=None)):
        unavailable()
        try:
            if not authorization or not authorization.startswith("Bearer "): raise ValueError()
            actor,expiry,sig=authorization[7:].split(".")
            now=int(time.time())
            if actor not in ACTORS or not now < int(expiry) <= now+3600 or not hmac.compare_digest(sig,signature(auth_secret,f"{actor}.{expiry}".encode())): raise ValueError()
            return actor
        except (ValueError,TypeError):
            raise HTTPException(401,"Invalid synthetic session")
    def role(actor,*roles):
        if ACTORS[actor] not in roles: raise HTTPException(403,"Role not permitted")
    def idem_result(actor,action,key,body,fn):
        k=(actor,action,key)
        marker=body.model_dump_json()
        if k in idem:
            old,result=idem[k]
            if marker!=old: raise HTTPException(409,"Idempotency conflict")
            return dict(result)
        result=fn()
        idem[k]=(marker,dict(result))
        return dict(result)
    def balance(actor,bucket="available"):
        return sum(x.delta_minor for x in ledger if x.actor_id==actor and x.bucket==bucket)
    def get_owned(items,rid,actor):
        item=items.get(rid)
        if item is None or (item["actor_id"]!=actor and ACTORS[actor]!="founder"): raise HTTPException(404,"Not found")
        return item
    @router.post("/economics/quote")
    def quote_economics(body:EconomicsInput,actor:str=Depends(auth)):
        role(actor,"founder")
        try:
            return economics_quote(body)
        except ValueError:
            raise HTTPException(422,"Invalid simulation: costs exceed sale or payout")
    @router.post("/orders",status_code=201)
    def create_order(body:OrderIn, actor:str=Depends(auth), key:str=Header(alias="Idempotency-Key", min_length=8,max_length=128)):
        role(actor,"client")
        with lock:
            def create():
                if body.product_id not in CATALOG: raise HTTPException(404,"Synthetic product not found")
                if body.referral is not None and body.referral not in REFS: raise HTTPException(422,"Invalid synthetic referral")
                amount,_,_,affiliate,_=CATALOG[body.product_id]
                if body.referral is not None and REFS[body.referral]!=affiliate: raise HTTPException(422,"Referral not eligible")
                item={"id":"TEST-"+uuid4().hex,"actor_id":actor,"product_id":body.product_id,"amount_minor":amount,"currency":"MZN","status":"pending","referral":body.referral,"method":body.method,"provider":"mock","synthetic":True}
                orders[item["id"]]=item
                return item
            return idem_result(actor,"order",key,body,create)
    @router.get("/orders/{rid}")
    def order_status(rid:str,actor:str=Depends(auth)):
        with lock: return dict(get_owned(orders,rid,actor))
    @router.post("/webhooks/mock")
    async def mock_webhook(request:Request, x_mock_signature:str=Header(default="")):
        unavailable()
        raw=await request.body()
        if len(raw)>8192: raise HTTPException(413,"Payload too large")
        if not hmac.compare_digest(x_mock_signature,signature(webhook_secret,raw)): raise HTTPException(401,"Invalid mock signature")
        try: event=PaymentEvent.model_validate_json(raw)
        except ValueError: raise HTTPException(422,"Invalid mock event")
        digest=hashlib.sha256(raw).hexdigest()
        with lock:
            if event.event_id in events:
                old,result=events[event.event_id]
                if old!=digest: raise HTTPException(409,"Event id collision")
                return dict(result)
            item=orders.get(event.order_id)
            if item is None: raise HTTPException(404,"Order not found")
            if item["amount_minor"]!=event.amount_minor or item["currency"]!=event.currency: raise HTTPException(409,"Amount/currency mismatch")
            if item["status"]!="pending": raise HTTPException(409,"Order already terminal")
            if event.status=="settled":
                _,partner,share,affiliate,commission=CATALOG[item["product_id"]]
                ledger.append(Ledger(partner,item["id"],share,"synthetic partner payable","pending"))
                if item["referral"]: ledger.append(Ledger(affiliate,item["id"],commission,"synthetic affiliate commission","pending"))
            item["status"]=event.status
            result={"order_id":item["id"],"status":item["status"],"synthetic":True}
            events[event.event_id]=(digest,result)
            return dict(result)
    @router.post("/orders/{rid}/reconcile")
    def reconcile_order(rid:str,actor:str=Depends(auth)):
        role(actor,"founder")
        with lock:
            item=get_owned(orders,rid,actor)
            if item["status"]!="settled": raise HTTPException(409,"Only settled orders can be reconciled")
            if rid not in reconciled:
                for entry in tuple(ledger):
                    if entry.source==rid and entry.bucket=="pending" and entry.delta_minor>0:
                        ledger.append(Ledger(entry.actor_id,rid,-entry.delta_minor,"synthetic hold released","pending"))
                        ledger.append(Ledger(entry.actor_id,rid,entry.delta_minor,"synthetic payable available"))
                reconciled.add(rid)
            return {"order_id":rid,"status":"reconciled_simulation_only","synthetic":True}
    @router.get("/balance")
    def actor_balance(actor:str=Depends(auth)):
        role(actor,"affiliate","partner")
        with lock:
            return {"available_minor":balance(actor),"pending_minor":balance(actor,"pending"),"minimum_withdrawal_minor":min_withdraw_minor,"currency":"MZN","synthetic":True}
    @router.get("/ledger")
    def actor_ledger(actor:str=Depends(auth)):
        role(actor,"affiliate","partner","founder")
        with lock: return {"synthetic":True,"entries":[asdict(x) for x in ledger if x.actor_id==actor or ACTORS[actor]=="founder"]}
    @router.post("/withdrawals",status_code=201)
    def request_withdrawal(body:WithdrawalIn,actor:str=Depends(auth),key:str=Header(alias="Idempotency-Key",min_length=8,max_length=128)):
        role(actor,"affiliate","partner")
        with lock:
            def create():
                if body.amount_minor<min_withdraw_minor: raise HTTPException(422,"Below synthetic withdrawal minimum")
                if balance(actor)<body.amount_minor: raise HTTPException(409,"Insufficient synthetic balance")
                item={"id":"TEST-"+uuid4().hex,"actor_id":actor,"amount_minor":body.amount_minor,"currency":"MZN","status":"pending_review","method":body.method,"provider":"mock","synthetic":True}
                withdrawals[item["id"]]=item
                ledger.append(Ledger(actor,item["id"],-body.amount_minor,"synthetic reservation"))
                return item
            return idem_result(actor,"withdrawal",key,body,create)
    @router.get("/withdrawals/{rid}")
    def withdrawal_status(rid:str,actor:str=Depends(auth)):
        with lock: return dict(get_owned(withdrawals,rid,actor))
    @router.post("/withdrawals/{rid}/review")
    def review_withdrawal(rid:str,body:ReviewIn,actor:str=Depends(auth)):
        role(actor,"founder")
        with lock:
            item=get_owned(withdrawals,rid,actor)
            target="approved_simulation_only" if body.decision=="approve" else "rejected"
            if item["status"]==target: return dict(item)
            if item["status"]!="pending_review": raise HTTPException(409,"Withdrawal already reviewed")
            if body.decision=="reject": ledger.append(Ledger(item["actor_id"],rid,item["amount_minor"],"synthetic reservation released"))
            item["status"]=target
            return dict(item)
    return router

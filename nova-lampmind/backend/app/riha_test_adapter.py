"""RIHA test contract. Never accepts live credentials or makes live payments.

No router is exposed. Tests inject an HTTP mock; connecting a provider's actual
sandbox is a distinct, approved step. Source: https://riha.co.mz/docs.
"""
import hashlib
import hmac
import json
import re
import time
from dataclasses import dataclass
from urllib.parse import urlsplit
import httpx

BASE = "https://riha.co.mz/v1"
CHECKOUT_HOST = "pay.riha.co.mz"
ID = re.compile(r"^[A-Za-z0-9_-]{1,100}$")

class ContractError(ValueError):
    pass

@dataclass(frozen=True)
class Order:
    reference: str
    amount_minor: int
    description: str

    def __post_init__(self):
        if not isinstance(self.reference,str) or not ID.fullmatch(self.reference):
            raise ContractError("Invalid order reference")
        if type(self.amount_minor) is not int or not 1000<=self.amount_minor<=1_000_000_000:
            raise ContractError("Invalid amount")
        if not self.description or len(self.description)>150:
            raise ContractError("Invalid description")

def verify_test_webhook(raw: bytes, header: str, secret: str, *, now=None):
    if len(raw)>65536 or len(header)>256 or not secret.startswith("whsec_") or len(secret)<20:
        raise ContractError("Invalid signature")
    parts = header.split(",")
    if len(parts)!=2 or len(set(p.split("=",1)[0] for p in parts))!=2:
        raise ContractError("Invalid signature")
    try:
        fields = dict(p.split("=",1) for p in parts)
        stamp = fields["t"]
        sig = fields["v1"]
        if not re.fullmatch(r"[0-9]{1,12}",stamp) or not re.fullmatch(r"[0-9a-f]{64}",sig):
            raise ValueError()
        current = int(time.time() if now is None else now)
        if abs(current-int(stamp))>300:
            raise ValueError()
        expected = hmac.new(secret.encode(),stamp.encode()+b"."+raw,hashlib.sha256).hexdigest()
        if not hmac.compare_digest(sig,expected):
            raise ValueError()
        event=json.loads(raw)
        if not isinstance(event,dict) or event.get("livemode") is not False:
            raise ValueError()
        if not isinstance(event.get("id"),str) or not ID.fullmatch(event["id"]):
            raise ValueError()
        if not isinstance(event.get("data"),dict) or not isinstance(event["data"].get("object"),dict):
            raise ValueError()
        return event
    except (KeyError,TypeError,ValueError):
        raise ContractError("Invalid signature, event or test mode") from None

class RihaTestAdapter:
    def __init__(self, *, key, verified_return_origin, transport):
        if not isinstance(key,str) or not key.startswith("sk_test_") or len(key)<16:
            raise ContractError("Only test keys permitted")
        # This first iteration accepts only an injected mock transport. No
        # network requests until the provider and its sandbox are approved.
        if not isinstance(transport,httpx.MockTransport):
            raise ContractError("Offline mock transport required")
        origin=urlsplit(verified_return_origin)
        if origin.scheme!="https" or not origin.hostname or origin.username or origin.password or origin.path not in ("","/") or origin.query or origin.fragment or origin.port is not None:
            raise ContractError("Expected verified HTTPS origin")
        self._origin=verified_return_origin.rstrip("/")
        self._client=httpx.Client(base_url=BASE,transport=transport,timeout=10,
            follow_redirects=False,trust_env=False,headers={"Authorization":"Bearer "+key,"Accept":"application/json"})

    def close(self):
        self._client.close()

    def _request(self, method,path,**kwargs):
        try:
            response=self._client.request(method,path,**kwargs)
            response.raise_for_status()
            data=response.json()
        except (httpx.HTTPError,ValueError):
            raise ContractError("Provider response unavailable; reconcile before retry") from None
        if not isinstance(data,dict) or data.get("livemode") is not False:
            raise ContractError("Unexpected provider mode")
        return data

    def create_checkout(self, order:Order, *, idempotency_key:str):
        if not isinstance(idempotency_key,str) or not ID.fullmatch(idempotency_key) or len(idempotency_key)<8:
            raise ContractError("Stable idempotency key required")
        body={"amount":order.amount_minor,"currency":"MZN","client_reference_id":order.reference,
            "description":order.description,"success_url":self._origin+"/checkout/resultado?s={CHECKOUT_SESSION_ID}",
            "cancel_url":self._origin+"/checkout","callback_url":self._origin+"/api/webhooks/riha",
            "payment_method_types":["mpesa","emola","bim"],"locale":"pt-MZ"}
        data=self._request("POST","/checkout/sessions",json=body,headers={"Idempotency-Key":idempotency_key})
        sid=data.get("id")
        if not isinstance(sid,str) or not sid.startswith("cs_test_") or not ID.fullmatch(sid):
            raise ContractError("Unexpected checkout session")
        self._validate_session(data,order,sid)
        if data.get("status")!="open" or data.get("url")!="https://"+CHECKOUT_HOST+"/c/"+sid:
            raise ContractError("Unexpected checkout URL or state")
        return {"session_id":sid,"checkout_url":data["url"],"synthetic":True}

    def _validate_session(self,d,order,sid):
        if d.get("id")!=sid or d.get("object")!="checkout.session" or type(d.get("amount")) is not int or d["amount"]!=order.amount_minor or d.get("currency")!="MZN" or d.get("client_reference_id")!=order.reference:
            raise ContractError("Session/order mismatch")

    def confirm_checkout(self,order:Order,session_id:str):
        if not isinstance(session_id,str) or not session_id.startswith("cs_test_") or not ID.fullmatch(session_id):
            raise ContractError("Invalid test session")
        session=self._request("GET","/checkout/sessions/"+session_id)
        self._validate_session(session,order,session_id)
        if session.get("status")!="complete":
            return {"settled":False,"synthetic":True}
        pid=session.get("payment")
        if not isinstance(pid,str) or not pid.startswith("pay_") or not ID.fullmatch(pid):
            raise ContractError("Missing payment reference")
        p=self._request("GET","/payments/"+pid)
        source=p.get("source")
        if p.get("id")!=pid or p.get("object")!="payment" or type(p.get("amount")) is not int or p.get("amount")!=order.amount_minor or p.get("client_reference_id")!=order.reference or not isinstance(source,dict) or source.get("type")!="api_checkout" or source.get("checkout_session")!=session_id:
            raise ContractError("Payment/order mismatch")
        if p.get("status")!="succeeded":
            return {"settled":False,"synthetic":True}
        fee,net=p.get("fee"),p.get("net")
        if type(fee) is not int or type(net) is not int or fee<0 or net<0 or fee+net!=order.amount_minor:
            raise ContractError("Invalid settlement amounts")
        return {"settled":True,"synthetic":True,"payment_id":pid,"amount_minor":order.amount_minor,"fee_minor":fee,"net_minor":net}

    # The provider payout API transfers only to the verified merchant bank.
    # Affiliate payouts remain manual and MUST NOT call the provider here.

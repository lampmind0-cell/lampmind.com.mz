"""Anonymous product review ingress; off until staging secrets and edge limits exist."""
from dataclasses import dataclass
from datetime import datetime, timezone
import hashlib
import hmac
import ipaddress
import os
import re

STAGE_URL = "https://rcmzqvcdiaiiwxkgnwqt.supabase.co"
STAGE_HOST = "staging-guest-reviews.lampmind.pages.dev"
TEST_SECRET = "1x0000000000000000000000000000000AA"
from uuid import UUID

import httpx
from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel, ConfigDict, Field, StrictInt

class ReviewIn(BaseModel):
    model_config=ConfigDict(extra="forbid",str_strip_whitespace=True)
    request_id: UUID
    product_id: str=Field(pattern=r"^[a-z0-9][a-z0-9_-]{0,79}$")
    rating: StrictInt=Field(ge=1,le=5)
    comment: str=Field(default="",max_length=500)
    token: str=Field(min_length=1,max_length=2048)

@dataclass(frozen=True)
class Settings:
    project_url: str
    service_key: str
    turnstile_secret: str
    rate_secret: str
    hostnames: frozenset[str]
    test_mode: bool = False

    def ready(self):
        return bool(self.project_url == STAGE_URL
            and ((self.test_mode and self.turnstile_secret == TEST_SECRET and not self.service_key) or
                 (not self.test_mode and len(self.service_key)>=32 and len(self.turnstile_secret)>=24
                  and not re.fullmatch(r"[123]x0+AA",self.turnstile_secret)))
            and len(self.rate_secret)>=32 and self.service_key!=self.rate_secret
            and self.turnstile_secret!=self.rate_secret
            and self.hostnames == frozenset({STAGE_HOST}))

    @classmethod
    def from_staging_env(cls):
        # Production deliberately unsupported by this first implementation.
        if os.getenv("LM_REVIEWS_ENABLED")!="1" or os.getenv("LAMPMIND_ENV")!="staging":
            return None
        return cls(os.getenv("LM_REVIEWS_SUPABASE_URL",""),
            os.getenv("LM_REVIEWS_SERVICE_KEY",""),os.getenv("LM_REVIEWS_TURNSTILE_SECRET",""),
            os.getenv("LM_REVIEWS_RATE_SECRET",""),
            frozenset(h.strip().lower() for h in os.getenv("LM_REVIEWS_HOSTNAMES","").split(",") if h.strip()),
            os.getenv("LM_REVIEWS_TEST_MODE")=="1")

def daily_rate_key(secret: str, client_ip: str, now:datetime | None=None):
    """Do not log or persist the raw address. Day must agree with SQL UTC date."""
    ip=ipaddress.ip_address(client_ip)
    if isinstance(ip,ipaddress.IPv6Address) and ip.ipv4_mapped:
        ip=ip.ipv4_mapped
    addr=str(ipaddress.ip_network(f'{ip}/64',strict=False).network_address) if ip.version==6 else str(ip)
    day=(now or datetime.now(timezone.utc)).astimezone(timezone.utc).date().isoformat()
    return hmac.new(secret.encode(),f"lampmind-review:{day}:{addr}".encode(),hashlib.sha256).hexdigest()

def build_review_router(settings: Settings | None=None, *, transport=None):
    router=APIRouter(prefix="/api/product-reviews",tags=["anonymous-product-reviews"])
    ready=bool(settings and settings.ready())

    @router.post("",status_code=202)
    async def submit(payload:ReviewIn,request:Request):
        if not ready:
            raise HTTPException(503,"Avaliações temporariamente indisponíveis.")
        if request.headers.get("origin") != "https://" + STAGE_HOST:
            raise HTTPException(403,"Não foi possível validar o pedido.")
        if payload.comment and (len(payload.comment)<5 or re.search(r"(<|>|https?://|www\.|@|(?:[0-9][ +().-]*){6}[0-9])",payload.comment,re.I)):
            raise HTTPException(422,"Não foi possível aceitar a avaliação.")
        # ASGI must receive the vetted client IP from the trusted ingress;
        # never parse arbitrary request X-Forwarded-For/CF-Connecting-IP here.
        try:
            pseudonym=daily_rate_key(settings.rate_secret,request.client.host)
        except (ValueError,AttributeError):
            raise HTTPException(403,"Não foi possível validar o pedido.") from None
        async with httpx.AsyncClient(transport=transport,follow_redirects=False,trust_env=False,timeout=10) as client:
            try:
                verification=await client.post("https://challenges.cloudflare.com/turnstile/v0/siteverify",
                    data={"secret":settings.turnstile_secret,"response":payload.token})
                verification.raise_for_status()
                verified=verification.json()
                if not isinstance(verified,dict) or verified.get("success") is not True:
                    raise ValueError()
                if settings.test_mode:
                    # Official dummy keys return example.com and no action; never allow a DB write.
                    if verified.get("hostname") != "example.com" or verified.get("action") is not None:
                        raise ValueError()
                    return {"status":"test_only","message":"Verificação de ensaio concluída; nenhuma avaliação foi guardada."}
                if verified.get("action")!="product_review" or verified.get("hostname")!=STAGE_HOST:
                    raise ValueError()
            except (ValueError,httpx.HTTPError):
                raise HTTPException(403,"Não foi possível validar o pedido.") from None
            rpc_body={"p_request":str(payload.request_id),"p_product":payload.product_id,
                "p_rating":payload.rating,"p_comment":payload.comment,"p_rate_key":pseudonym}
            try:
                rpc=await client.post(settings.project_url+"/rest/v1/rpc/lm_product_review_submit",json=rpc_body,
                    headers={"Authorization":"Bearer "+settings.service_key,"apikey":settings.service_key})
                if rpc.status_code>=400:
                    message=rpc.json().get("message","")
                    if message=="review_rate_limit":
                        raise HTTPException(429,"Limite de avaliações atingido. Tenta mais tarde.")
                    if message=="review_unavailable":
                        raise HTTPException(404,"Avaliações indisponíveis neste produto.")
                    if message in {"invalid_review","invalid_review_comment","request_conflict"}:
                        raise HTTPException(422,"Não foi possível aceitar a avaliação.")
                    rpc.raise_for_status()
                # Validate response as an internal UUID, never expose it or service data.
                UUID(rpc.json())
            except HTTPException:
                raise
            except (ValueError,TypeError,AttributeError,httpx.HTTPError):
                raise HTTPException(503,"Avaliações temporariamente indisponíveis.") from None
        return {"status":"pending_moderation","message":"Avaliação recebida. Aguarda moderação."}
    return router

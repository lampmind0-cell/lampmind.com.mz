"""LampMind API — gateway de serviços, sem expor chaves no navegador."""
import os
from typing import Literal

import httpx
from fastapi import FastAPI, HTTPException, Request
from pydantic import BaseModel, Field

from app.payments_sandbox import build_router as create_payment_sandbox_router
from app.chatbot_demo import create_router as create_chatbot_demo_router
from app.reviews_gateway import build_review_router, Settings as ReviewSettings

app = FastAPI(title="LampMind API", version="0.1.0")
app.include_router(create_payment_sandbox_router())
app.include_router(create_chatbot_demo_router(enabled=False))
app.include_router(build_review_router(ReviewSettings.from_staging_env()))

class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=4000)
    mode: Literal["general", "website", "engineering"] = "general"

@app.get("/api/health")
def health():
    return {"status": "ok", "service": "lampmind-api"}

@app.get("/api/capabilities")
def capabilities():
    # Nunca revelar segredos ou tokens ao cliente.
    return {
        "chat": {"enabled": False, "reason": "Autenticação, quotas e ligação ao fornecedor pendentes"},
        "website": {"enabled": False, "reason": "Geração de IA e publicação ainda não integradas"},
        "chatbot": {"enabled": False, "mode": "local-demo"},
        "payments": {"enabled": False, "mode": "sandbox-only", "real_money": False},
        "video": {"enabled": False, "reason": "API ainda não configurada"},
    }

@app.post("/api/chat")
async def chat(body: ChatRequest, request: Request):
    # Endpoint desactivado até adicionar autenticação, quotas e rate limiting
    # no gateway. Não permitir chamadas anónimas a APIs pagas.
    raise HTTPException(status_code=503, detail="Chat temporariamente indisponível: autenticação e limites pendentes")

@app.get("/")
def root():
    return {"service": "LampMind API", "docs": "/docs"}

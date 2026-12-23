"""LampMind API — gateway de serviços, sem expor chaves no navegador."""
import os
from typing import Literal

import httpx
from fastapi import FastAPI, HTTPException, Request
from pydantic import BaseModel, Field

app = FastAPI(title="LampMind API", version="0.1.0")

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
        "chat": {"enabled": bool(os.getenv("GEMINI_API_KEY")), "provider": "gemini"},
        "website": {"enabled": False, "reason": "Ferramentas de publicação ainda não integradas"},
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

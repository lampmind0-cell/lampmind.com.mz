"""Chatbot Studio: demonstração isolada, sem fornecedores externos."""
import json, sqlite3, threading, time, uuid
from typing import Literal
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, ConfigDict, Field

class Config(BaseModel):
    model_config=ConfigDict(extra="forbid",str_strip_whitespace=True,strict=True)
    bot_name:str=Field(min_length=2,max_length=80)
    instructions:str=Field(default="Responder de forma clara e respeitosa.",min_length=10,max_length=6000)
    greeting:str=Field(default="Olá! Como posso ajudar?",min_length=1,max_length=400)
    model:Literal["local-demo"]="local-demo"
class Message(BaseModel):
    model_config=ConfigDict(extra="forbid",str_strip_whitespace=True,strict=True)
    message:str=Field(min_length=1,max_length=3000)
def unavailable_owner():
    raise HTTPException(401,"Autenticação verificada necessária.")
class Store:
    def __init__(self,path):
        self.db=sqlite3.connect(path,check_same_thread=False)
        self.db.row_factory=sqlite3.Row
        self.lock=threading.RLock()
        self.db.executescript("""PRAGMA foreign_keys=ON;
        CREATE TABLE IF NOT EXISTS bots(id TEXT PRIMARY KEY,owner_id TEXT NOT NULL,config TEXT NOT NULL,created_at INTEGER NOT NULL,updated_at INTEGER NOT NULL);
        CREATE INDEX IF NOT EXISTS bots_owner ON bots(owner_id,id);
        CREATE TABLE IF NOT EXISTS turns(id INTEGER PRIMARY KEY AUTOINCREMENT,bot_id TEXT NOT NULL REFERENCES bots(id) ON DELETE CASCADE,owner_id TEXT NOT NULL,role TEXT NOT NULL CHECK(role IN ('user','assistant')),text TEXT NOT NULL,created_at INTEGER NOT NULL);
        CREATE INDEX IF NOT EXISTS turns_owner ON turns(owner_id,bot_id,id);""")
    def row(self,owner,bid):
        r=self.db.execute("SELECT * FROM bots WHERE owner_id=? AND id=?",(owner,bid)).fetchone()
        if r is None: raise HTTPException(404,"Chatbot não encontrado.")
        return r
    def public(self,r):
        return dict(id=r['id'],config=json.loads(r['config']),created_at=r['created_at'],updated_at=r['updated_at'],mode='local-demo',production_enabled=False,published=False)
    def create(self,own,cfg):
        with self.lock,self.db:
            if self.db.execute("SELECT COUNT(*) FROM bots WHERE owner_id=?",(own,)).fetchone()[0]>=10:raise HTTPException(409,"Limite de 10 chatbots de teste atingido.")
            bid=str(uuid.uuid4());now=int(time.time());self.db.execute("INSERT INTO bots VALUES(?,?,?,?,?)",(bid,own,cfg.model_dump_json(),now,now));return self.public(self.row(own,bid))
    def list(self,own):
        with self.lock:return [self.public(r) for r in self.db.execute("SELECT * FROM bots WHERE owner_id=? ORDER BY updated_at DESC",(own,))]
    def get(self,own,bid):
        with self.lock:
            r=self.public(self.row(own,bid));r['messages']=[dict(t) for t in self.db.execute("SELECT role,text AS content,created_at FROM turns WHERE owner_id=? AND bot_id=? ORDER BY id",(own,bid))];return r
    def configure(self,own,bid,cfg):
        with self.lock,self.db:
            self.row(own,bid);self.db.execute("UPDATE bots SET config=?,updated_at=? WHERE owner_id=? AND id=?",(cfg.model_dump_json(),int(time.time()),own,bid));return self.public(self.row(own,bid))
    def chat(self,own,bid,msg):
        with self.lock,self.db:
            cfg=json.loads(self.row(own,bid)['config'])
            reply="Demonstração local (sem IA): "+(cfg['greeting'] if msg.strip().casefold() in {'olá','ola','oi','bom dia'} else 'mensagem recebida. O fornecedor de IA está desactivado.')
            now=int(time.time());self.db.executemany("INSERT INTO turns(bot_id,owner_id,role,text,created_at) VALUES(?,?,?,?,?)",[(bid,own,'user',msg,now),(bid,own,'assistant',reply,now)])
            self.db.execute("DELETE FROM turns WHERE owner_id=? AND bot_id=? AND id NOT IN (SELECT id FROM turns WHERE owner_id=? AND bot_id=? ORDER BY id DESC LIMIT 30)",(own,bid,own,bid));return dict(reply=reply,mode='local-demo',production_enabled=False)
    def clear(self,own,bid):
        with self.lock,self.db:self.row(own,bid);self.db.execute("DELETE FROM turns WHERE owner_id=? AND bot_id=?",(own,bid))
    def delete(self,own,bid):
        with self.lock,self.db:self.row(own,bid);self.db.execute("DELETE FROM bots WHERE owner_id=? AND id=?",(own,bid))
def create_router(*,resolve_owner=unavailable_owner,enabled=False,db_path=':memory:'):
    def require_enabled():
        if not enabled:raise HTTPException(503,"Chatbot Studio indisponível; demonstração não activada.")
    router=APIRouter(prefix='/api/chatbots',tags=['chatbot-demo'],dependencies=[Depends(require_enabled)])
    store=Store(db_path) if enabled else None
    def owner(identity=Depends(resolve_owner)):
        if not isinstance(identity,str):raise HTTPException(401,"Sessão inválida.")
        try:return str(uuid.UUID(identity))
        except(ValueError,AttributeError):raise HTTPException(401,"Sessão inválida.")
    @router.post('',status_code=201)
    def create(cfg:Config,own=Depends(owner)):return store.create(own,cfg)
    @router.get('')
    def list_bots(own=Depends(owner)):return store.list(own)
    @router.get('/{bid}')
    def get(bid:str,own=Depends(owner)):return store.get(own,bid)
    @router.put('/{bid}')
    def configure(bid:str,cfg:Config,own=Depends(owner)):return store.configure(own,bid,cfg)
    @router.post('/{bid}/chat')
    def chat(bid:str,body:Message,own=Depends(owner)):return store.chat(own,bid,body.message)
    @router.delete('/{bid}/history',status_code=204)
    def clear(bid:str,own=Depends(owner)):store.clear(own,bid)
    @router.delete('/{bid}',status_code=204)
    def delete(bid:str,own=Depends(owner)):store.delete(own,bid)
    return router

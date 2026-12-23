from fastapi import FastAPI
from fastapi.testclient import TestClient
from app.chatbot_demo import create_router

def test_chatbot_owner_isolation_and_configuration():
    owner_id=['00000000-0000-4000-8000-000000000101']
    app=FastAPI(); app.include_router(create_router(resolve_owner=lambda:owner_id[0],enabled=True));client=TestClient(app)
    r=client.post('/api/chatbots',json={'bot_name':'Teste'});assert r.status_code==201
    bid=r.json()['id'];assert r.json()['production_enabled'] is False
    assert client.post(f'/api/chatbots/{bid}/chat',json={'message':'Oi'}).json()['reply'].startswith('Demonstração local')
    assert client.get(f'/api/chatbots/{bid}').json()['messages'][0]['content']=='Oi'
    assert client.put(f'/api/chatbots/{bid}',json={'bot_name':'Alterado','model':'paid'}).status_code==422
    assert client.put(f'/api/chatbots/{bid}',json={'bot_name':'Alterado','owner_id':'forjado'}).status_code==422
    owner_id[0]='00000000-0000-4000-8000-000000000102';assert client.get('/api/chatbots').json()==[]
    for method,path,body in [('get',f'/{bid}',None),('put',f'/{bid}',{'bot_name':'Outro'}),('post',f'/{bid}/chat',{'message':'Oi'}),('delete',f'/{bid}/history',None),('delete',f'/{bid}',None)]:
        assert client.request(method,'/api/chatbots'+path,json=body).status_code==404
    owner_id[0]='00000000-0000-4000-8000-000000000101';assert client.delete(f'/api/chatbots/{bid}/history').status_code==204
    assert client.get(f'/api/chatbots/{bid}').json()['messages']==[]
    assert client.delete(f'/api/chatbots/{bid}').status_code==204
    assert client.get(f'/api/chatbots/{bid}').status_code==404
    disabled=FastAPI();disabled.include_router(create_router());assert TestClient(disabled).get('/api/chatbots').status_code==503

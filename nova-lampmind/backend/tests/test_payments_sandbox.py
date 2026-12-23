import time,json
from fastapi import FastAPI
from fastapi.testclient import TestClient
from app.payments_sandbox import build_router,issue_test_token,signature

def test_sandbox_workflow():
    A='a'*32; B='b'*32
    app=FastAPI(); app.include_router(build_router(True,A,B)); client=TestClient(app)
    def head(actor,key=None):
        d={'Authorization':'Bearer '+issue_test_token(A,actor,int(time.time())+120)}
        if key:d['Idempotency-Key']=key
        return d
    base='/api/payments/sandbox'; p={'product_id':'test-product','referral':'test-ref','method':'emola'}
    assert client.post(base+'/orders',json=p,headers={'Idempotency-Key':'test-order-key'}).status_code==401
    r=client.post(base+'/orders',json=p,headers=head('test-client','test-order-key'))
    assert r.status_code==201,r.text
    assert r.json()['method']=='emola' and r.json()['provider']=='mock'
    oid=r.json()['id']
    assert client.post(base+'/orders',json=p,headers=head('test-client','test-order-key')).json()['id']==oid
    assert client.post(base+'/orders',json={'product_id':'test-product'},headers=head('test-client','test-order-key')).status_code==409
    assert client.get(base+'/orders/'+oid,headers=head('test-client-b')).status_code==404
    assert client.post(base+'/orders',json={**p,'amount_minor':1},headers=head('test-client','test-order-x')).status_code==422
    def post_event(d,signed=True):
        raw=json.dumps(d).encode()
        return client.post(base+'/webhooks/mock',content=raw,headers={'X-Mock-Signature':signature(B,raw) if signed else 'wrong'})
    event={'event_id':'synthetic-event-1','order_id':oid,'amount_minor':10000,'currency':'MZN','status':'settled'}
    assert post_event(event,False).status_code==401
    assert post_event({**event,'amount_minor':1}).status_code==409
    assert post_event(event).status_code==200
    assert post_event(event).status_code==200
    assert post_event({**event,'event_id':'duplicate'}).status_code==409
    assert client.get(base+'/balance',headers=head('test-affiliate')).json()['available_minor']==0
    assert client.get(base+'/balance',headers=head('test-affiliate')).json()['pending_minor']==500
    assert client.post(base+'/withdrawals',json={'amount_minor':500},headers=head('test-affiliate','test-pending-key')).status_code==409
    assert client.post(base+'/orders/'+oid+'/reconcile',headers=head('test-affiliate')).status_code==403
    assert client.post(base+'/orders/'+oid+'/reconcile',headers=head('test-founder')).status_code==200
    assert client.post(base+'/orders/'+oid+'/reconcile',headers=head('test-founder')).status_code==200
    assert client.get(base+'/balance',headers=head('test-affiliate')).json()['pending_minor']==0
    assert client.get(base+'/balance',headers=head('test-affiliate')).json()['available_minor']==500
    assert client.get(base+'/balance',headers=head('test-partner')).json()['available_minor']==8000
    assert client.post(base+'/withdrawals',json={'amount_minor':499},headers=head('test-affiliate','test-minimum-1')).status_code==422
    w=client.post(base+'/withdrawals',json={'amount_minor':500,'method':'bank'},headers=head('test-affiliate','test-withdrawal-1'))
    assert w.status_code==201,w.text
    wid=w.json()['id']
    assert w.json()['method']=='bank' and w.json()['provider']=='mock'
    assert client.post(base+'/withdrawals',json={'amount_minor':500,'method':'bank'},headers=head('test-affiliate','test-withdrawal-1')).json()['id']==wid
    assert client.post(base+'/withdrawals',json={'amount_minor':500},headers=head('test-affiliate','test-withdrawal-2')).status_code==409
    assert client.post(base+'/withdrawals/'+wid+'/review',json={'decision':'approve'},headers=head('test-affiliate')).status_code==403
    assert client.post(base+'/withdrawals/'+wid+'/review',json={'decision':'reject'},headers=head('test-founder')).status_code==200
    assert client.get(base+'/balance',headers=head('test-affiliate')).json()['available_minor']==500
    assert client.post(base+'/withdrawals/'+wid+'/review',json={'decision':'reject'},headers=head('test-founder')).status_code==200
    assert client.get(base+'/balance',headers=head('test-affiliate')).json()['available_minor']==500
    w2=client.post(base+'/withdrawals',json={'amount_minor':500},headers=head('test-affiliate','test-withdrawal-2'))
    assert w2.status_code==201,w2.text
    wid2=w2.json()['id']
    assert client.post(base+'/withdrawals/'+wid2+'/review',json={'decision':'approve'},headers=head('test-founder')).json()['status']=='approved_simulation_only'
    assert client.get(base+'/balance',headers=head('test-affiliate')).json()['available_minor']==0
    assert len(client.get(base+'/ledger',headers=head('test-affiliate')).json()['entries'])==6
    closed=FastAPI();closed.include_router(build_router(False,A,B))
    assert TestClient(closed).get(base+'/balance',headers=head('test-affiliate')).status_code==503

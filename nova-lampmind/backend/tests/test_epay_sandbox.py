import unittest
from unittest.mock import Mock
from app.epay_sandbox import *
KEY = "sk_test_" + "x" * 32
WH = "whsec_" + "y" * 32
PAYMENT = {"id":"synthetic-payment","origin":"api","livemode":False,
           "external_reference":"synthetic-order","currency":"MZN",
           "amount":"100.25","status":"pending",
           "payment_url":"https://checkout.epay.co.mz/p/synthetic-payment"}
def api(response):
    def handler(req):
        assert req.headers["Authorization"] == "Bearer " + KEY
        if req.method == "POST":
            assert req.url == BASE + "/payments"
            assert req.headers["Idempotency-Key"] == "synthetic-idem"
            assert req.headers["Content-Type"] == "application/json"
            assert json.loads(req.content)["amount"] == 100.25
        return httpx.Response(201 if req.method == "POST" else 200,json=response)
    return EPaySandbox(KEY,httpx.Client(transport=httpx.MockTransport(handler)),
                       environment="staging",enabled=True)
def create(client):
    return client.create(amount_minor=10025,order_id="synthetic-order",
                  description="Synthetic",idempotency_key="synthetic-idem",
                  return_url="https://example.invalid/return",
                  callback_url="https://example.invalid/callback")
def sign(key,body):
    return hmac.new(key.encode(),body,hashlib.sha256).hexdigest()

class ContractTests(unittest.TestCase):
    def test_create(self):
        self.assertEqual(create(api(PAYMENT)),PAYMENT)
    def test_livekey_disabled(self):
        for env,key,enabled in [("staging","sk_live_"+"x"*32,True),
                              ("production",KEY,True),("staging",KEY,False)]:
            with self.assertRaises(EPayError):
                EPaySandbox(key,Mock(),environment=env,enabled=enabled)
    def test_bad_provider_response(self):
        for fields in [{"livemode":True},{"origin":"checkout"},{"amount":"100.26"},
                       {"currency":"USD"},{"external_reference":"foreign"},
                       {"payment_url":"https://evil.invalid/"},{"status":"paid"}]:
            with self.assertRaises(EPayError):
                create(api(dict(PAYMENT,**fields)))
    def test_get(self):
        paid=dict(PAYMENT,status="paid",fee="7.52",net_amount="92.73",paid_at="2026-01-01")
        kwargs=dict(payment_id="synthetic-payment",order_id="synthetic-order",amount_minor=10025)
        self.assertEqual(api(paid).get(**kwargs)["status"],"paid")
        with self.assertRaises(EPayError):
            api(dict(paid,net_amount="92.72")).get(**kwargs)
        with self.assertRaises(EPayError):
            api(dict(paid,id="other")).get(**kwargs)
    def test_callback_raw(self):
        raw=b'{"id":"synthetic-payment", "status":"paid"}'
        self.assertEqual(callback_event(raw,sign(KEY,raw),KEY)["status"],"paid")
        with self.assertRaises(EPayError):
            callback_event(raw+b" ",sign(KEY,raw),KEY)
    def test_store_event(self):
        raw=b'{"id":"evt_synthetic","event":"payment.paid","data":{}}'
        sig="t=1000,v1="+sign(WH,b"1000."+raw)
        def run(**kwargs):
            args=dict(raw=raw,signature=sig,delivery="evt_synthetic",event_header="payment.paid",webhook_secret=WH,now=1200)
            args.update(kwargs); return store_event(**args)
        self.assertEqual(run()["id"], "evt_synthetic")
        for update in [{"now":1301},{"delivery":"evt_other"},{"event_header":"payment.failed"},{"raw":raw+b" "},{"signature":"bad"}]:
            with self.assertRaises(EPayError): run(**update)

if __name__=="__main__":
    unittest.main()

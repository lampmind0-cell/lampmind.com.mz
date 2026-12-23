import unittest, json, hashlib, hmac
import httpx
from app.riha_test_adapter import RihaTestAdapter, Order, verify_test_webhook, ContractError

class RihaContractTests(unittest.TestCase):
    order=Order("synthetic-order",100000,"Produto sintético")
    session={"id":"cs_test_123","object":"checkout.session","amount":100000,"currency":"MZN",
             "client_reference_id":"synthetic-order","livemode":False}
    payment={"id":"pay_demo","object":"payment","status":"succeeded","amount":100000,"fee":6000,
             "net":94000,"client_reference_id":"synthetic-order","livemode":False,
             "source":{"type":"api_checkout","checkout_session":"cs_test_123"}}
    def adapter(self,handler,key="sk_test_mock_only_0000"):
        self.client=RihaTestAdapter(key=key,verified_return_origin="https://lampmind-test.example.invalid",
            transport=httpx.MockTransport(handler))
        self.addCleanup(self.client.close)
        return self.client
    def test_create_and_confirm(self):
        def handle(r):
            self.assertEqual(r.headers["authorization"],"Bearer sk_test_mock_only_0000")
            if r.method=="POST":
                self.assertEqual(r.url.path,"/v1/checkout/sessions")
                self.assertEqual(r.headers["Idempotency-Key"],"synthetic-key")
                body=json.loads(r.content)
                self.assertEqual(body["amount"],100000)
                self.assertEqual(body["payment_method_types"],["mpesa","emola","bim"])
                return httpx.Response(200,json={**self.session,"status":"open","url":"https://pay.riha.co.mz/c/cs_test_123"})
            if r.url.path.endswith("cs_test_123"):
                return httpx.Response(200,json={**self.session,"status":"complete","payment":"pay_demo"})
            return httpx.Response(200,json=self.payment)
        c=self.adapter(handle)
        self.assertEqual(c.create_checkout(self.order,idempotency_key="synthetic-key")["session_id"],"cs_test_123")
        self.assertEqual(c.confirm_checkout(self.order,"cs_test_123")["net_minor"],94000)
    def test_live_key_and_network_rejected(self):
        with self.assertRaises(ContractError):
            self.adapter(lambda r:httpx.Response(200),key="sk_live_test_mock_only")
        with self.assertRaises(ContractError):
            RihaTestAdapter(key="sk_test_mock_only_0000",verified_return_origin="https://a.example.invalid",transport=None)
    def test_incorrect_amount_and_mode_rejected(self):
        for data in ({**self.session,"amount":20000},{**self.session,"livemode":True}):
            c=self.adapter(lambda r:httpx.Response(200,json=data))
            with self.assertRaises(ContractError):
                c.confirm_checkout(self.order,"cs_test_123")
    def test_unsettled_not_delivered(self):
        c=self.adapter(lambda r:httpx.Response(200,json={**self.session,"status":"open"}))
        self.assertFalse(c.confirm_checkout(self.order,"cs_test_123")["settled"])
    def test_bad_checkout_url_rejected(self):
        c=self.adapter(lambda r:httpx.Response(200,json={**self.session,"status":"open",
            "url":"https://evil.example.invalid/c/cs_test_123"}))
        with self.assertRaises(ContractError): c.create_checkout(self.order,idempotency_key="synthetic-key")
    def test_signature_mode_tamper_and_stale(self):
        secret="whsec_synthetic_test_only"
        raw=json.dumps({"id":"evt_demo","type":"checkout.session.completed","livemode":False,"data":{"object":{}}}).encode()
        stamp="1000"
        sig=hmac.new(secret.encode(),stamp.encode()+b"."+raw,hashlib.sha256).hexdigest()
        header="t="+stamp+",v1="+sig
        self.assertEqual(verify_test_webhook(raw,header,secret,now=1000)["id"],"evt_demo")
        for payload,when in ((raw+b" ",1000),(raw,1400),(raw,600)):
            with self.assertRaises(ContractError): verify_test_webhook(payload,header,secret,now=when)

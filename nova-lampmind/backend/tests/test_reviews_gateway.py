import unittest, json
from datetime import datetime, timezone
from uuid import uuid4
import httpx
from fastapi import FastAPI
from fastapi.testclient import TestClient
from app.reviews_gateway import Settings, build_review_router, daily_rate_key, STAGE_HOST, STAGE_URL, TEST_SECRET

class AnonymousReviewGatewayTests(unittest.TestCase):
    config=Settings(STAGE_URL,"s"*36,"t"*36,"r"*36,frozenset({STAGE_HOST}))
    body={"request_id":"30303030-1111-4444-8000-000000000001","product_id":"sample","rating":5,"comment":"Bom produto","token":"synthetic"}

    def client(self,handler,settings=None):
        app=FastAPI()
        app.include_router(build_review_router(settings,transport=httpx.MockTransport(handler)))
        return TestClient(app,client=("192.0.2.1",5000),headers={"Origin":"https://"+STAGE_HOST})

    def test_disabled_default(self):
        def no_call(_): self.fail("No remote calls allowed")
        r=self.client(no_call).post("/api/product-reviews",json=self.body)
        self.assertEqual(r.status_code,503)

    def test_verified_and_no_raw_ip_or_token_in_db(self):
        sent=[]
        def mock(r):
            sent.append(r)
            if r.url.host=="challenges.cloudflare.com":
                return httpx.Response(200,json={"success":True,"hostname":STAGE_HOST,"action":"product_review"})
            self.assertEqual(r.url.path,"/rest/v1/rpc/lm_product_review_submit")
            body=json.loads(r.content)
            self.assertNotIn("192.0.2.1",str(body))
            self.assertNotIn("token",body)
            self.assertEqual(len(body["p_rate_key"]),64)
            return httpx.Response(200,json=str(uuid4()))
        r=self.client(mock,self.config).post("/api/product-reviews",json=self.body)
        self.assertEqual(r.status_code,202)
        self.assertEqual(r.json()["status"],"pending_moderation")
        self.assertEqual(len(sent),2)

    def test_bad_token_hostname_action_no_database(self):
        for verify in ({"success":False},{"success":True,"hostname":"wrong.invalid","action":"product_review"},{"success":True,"hostname":STAGE_HOST,"action":"other"}):
            def mock(r):
                self.assertEqual(r.url.host,"challenges.cloudflare.com")
                return httpx.Response(200,json=verify)
            self.assertEqual(self.client(mock,self.config).post("/api/product-reviews",json=self.body).status_code,403)

    def test_rate_limit_and_validation(self):
        def mock(r):
            if r.url.host=="challenges.cloudflare.com":
                return httpx.Response(200,json={"success":True,"hostname":STAGE_HOST,"action":"product_review"})
            return httpx.Response(400,json={"message":"review_rate_limit"})
        c=self.client(mock,self.config)
        self.assertEqual(c.post("/api/product-reviews",json=self.body).status_code,429)
        self.assertEqual(c.post("/api/product-reviews",json={**self.body,"rating":6}).status_code,422)
        self.assertEqual(c.post("/api/product-reviews",json={**self.body,"email":"a@example.invalid"}).status_code,422)

    def test_daily_rate_changes(self):
        one=daily_rate_key("r"*36,"192.0.2.1",datetime(2026,12,23,tzinfo=timezone.utc))
        two=daily_rate_key("r"*36,"192.0.2.1",datetime(2026,12,24,tzinfo=timezone.utc))
        self.assertNotEqual(one,two)

    def test_dummy_mode_never_calls_db_and_not_write_compatible(self):
        config=Settings(STAGE_URL,"",TEST_SECRET,"r"*36,frozenset({STAGE_HOST}),True)
        def mock(r):
            self.assertEqual(r.url.host,"challenges.cloudflare.com")
            return httpx.Response(200,json={"success":True,"hostname":"example.com"})
        c=self.client(mock,config)
        r=c.post("/api/product-reviews",json=self.body)
        self.assertEqual(r.status_code,202)
        self.assertEqual(r.json()["status"],"test_only")
        self.assertFalse(Settings(STAGE_URL,"s"*36,TEST_SECRET,"r"*36,frozenset({STAGE_HOST})).ready())
        self.assertFalse(Settings(STAGE_URL,"s"*36,TEST_SECRET,"r"*36,frozenset({STAGE_HOST}),True).ready())

    def test_exact_stage_configuration_and_origin(self):
        def no_call(_): self.fail("No external calls allowed")
        c=self.client(no_call,self.config)
        self.assertEqual(c.post("/api/product-reviews",json=self.body,headers={"Origin":"https://lampmind.pages.dev"}).status_code,403)
        self.assertFalse(Settings("https://fggxyjgwuybzagzzniwx.supabase.co","s"*36,"t"*36,"r"*36,frozenset({STAGE_HOST})).ready())
        self.assertFalse(Settings(STAGE_URL,"s"*36,"t"*36,"r"*36,frozenset({"lampmind.pages.dev"})).ready())

    def test_replay_and_pii_rejected(self):
        def mock(r):
            self.assertEqual(r.url.host,"challenges.cloudflare.com")
            return httpx.Response(200,json={"success":False,"error-codes":["timeout-or-duplicate"]})
        c=self.client(mock,self.config)
        self.assertEqual(c.post("/api/product-reviews",json=self.body).status_code,403)
        for comment in ("email@example.invalid","Telefone 821234567","https://example.invalid","<script>"):
            self.assertEqual(c.post("/api/product-reviews",json={**self.body,"comment":comment}).status_code,422)

    def test_ipv6_prefix_and_ipv4_mapping(self):
        self.assertEqual(daily_rate_key("r"*36,"2001:db8:abc:1234::1"),daily_rate_key("r"*36,"2001:db8:abc:1234::2"))
        self.assertEqual(daily_rate_key("r"*36,"::ffff:192.0.2.1"),daily_rate_key("r"*36,"192.0.2.1"))

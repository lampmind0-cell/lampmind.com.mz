import unittest

from app.unit_economics import EconomicsInput, quote

class UnitEconomicsTests(unittest.TestCase):
    def test_every_centavo_reconciles(self):
        q=quote(EconomicsInput(gross_minor=100000,gateway_bps=600,
            seller_tax_reserve_bps=1500,refund_reserve_bps=200,
            affiliate_share_bps=1500,partner_share_bps=2000,
            affiliate_withholding_bps=1000,affiliate_payout_bps=100,
            partner_payout_bps=100,founder_payout_bps=100,direct_cost_minor=5000))
        deductions=sum(q[k] for k in ("gateway_fee_minor","included_vat_minor","seller_tax_reserve_minor","refund_reserve_minor","direct_cost_minor"))
        payouts=sum(sum(q[role][k] for k in ("withholding_minor","payout_fee_minor","net_minor","rounding_remainder_minor")) for role in ("affiliate","partner","founder"))
        self.assertEqual(q["gross_minor"], deductions+payouts)
        self.assertEqual(q["seller_tax_reserve_minor"],15000)
        self.assertEqual(q["affiliate"]["gross_minor"],10800)
        self.assertEqual(q["affiliate"]["withholding_minor"],1080)
        self.assertEqual(q["affiliate"]["net_minor"],9623)

    def test_invalid_shares_and_costs(self):
        with self.assertRaises(ValueError):
            EconomicsInput(gross_minor=1000,affiliate_share_bps=6000,partner_share_bps=5000)
        with self.assertRaises(ValueError):
            quote(EconomicsInput(gross_minor=1000,gateway_fixed_minor=1001))

    def test_vat_is_extracted_not_added(self):
        q=quote(EconomicsInput(gross_minor=11600,vat_included_bps=1600))
        self.assertEqual(q["included_vat_minor"],1600)
        self.assertEqual(q["founder"]["net_minor"],10000)

    def test_surcharge_based_on_sent_amount(self):
        q=quote(EconomicsInput(gross_minor=101000,founder_payout_bps=100,founder_payout_fee_basis="on_sent_amount"))
        self.assertEqual(q["founder"]["net_minor"],100000)
        self.assertEqual(q["founder"]["payout_fee_minor"],1000)
        self.assertEqual(q["founder"]["rounding_remainder_minor"],0)

    def test_zero_partner_and_unused_fee(self):
        q=quote(EconomicsInput(gross_minor=1000,partner_payout_fixed_minor=100))
        self.assertEqual(q["partner"]["payout_fee_minor"],0)
        self.assertEqual(q["founder"]["net_minor"],1000)


class QuoteEndpointTests(unittest.TestCase):
    def test_founder_only_and_disabled(self):
        import time
        from fastapi import FastAPI
        from fastapi.testclient import TestClient
        from app.payments_sandbox import build_router, issue_test_token
        key="a"*32
        app=FastAPI(); app.include_router(build_router(enabled=True,auth_secret=key,webhook_secret="b"*32))
        client=TestClient(app)
        url="/api/payments/sandbox/economics/quote"
        body={"gross_minor":100000,"gateway_bps":500}
        for actor,expected in (("test-client",403),("test-affiliate",403),("test-partner",403),("test-founder",200)):
            token=issue_test_token(key,actor,int(time.time())+60)
            response=client.post(url,json=body,headers={"Authorization":"Bearer "+token})
            self.assertEqual(response.status_code,expected)
            if expected==200:
                self.assertEqual(response.json()["founder"]["net_minor"],95000)
        closed=FastAPI(); closed.include_router(build_router(enabled=False))
        self.assertEqual(TestClient(closed).post(url,json=body).status_code,503)

if __name__=="__main__": unittest.main()

"""Illustrative MZN settlement/commission calculator; never determines tax liability."""
from typing import Literal
from pydantic import BaseModel, ConfigDict, Field, model_validator

class EconomicsInput(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)
    gross_minor: int = Field(gt=0, le=1_000_000_000)
    gateway_bps: int = Field(default=0, ge=0, le=10_000)
    gateway_fixed_minor: int = Field(default=0, ge=0)
    vat_included_bps: int = Field(default=0, ge=0, le=10_000)
    seller_tax_reserve_bps: int = Field(default=0, ge=0, le=10_000)
    refund_reserve_bps: int = Field(default=0, ge=0, le=10_000)
    affiliate_share_bps: int = Field(default=0, ge=0, le=10_000)
    partner_share_bps: int = Field(default=0, ge=0, le=10_000)
    affiliate_withholding_bps: int = Field(default=0, ge=0, le=10_000)
    partner_withholding_bps: int = Field(default=0, ge=0, le=10_000)
    affiliate_payout_bps: int = Field(default=0, ge=0, le=10_000)
    partner_payout_bps: int = Field(default=0, ge=0, le=10_000)
    founder_payout_bps: int = Field(default=0, ge=0, le=10_000)
    affiliate_payout_fee_basis: Literal["gross_deduction","on_sent_amount"] = "gross_deduction"
    partner_payout_fee_basis: Literal["gross_deduction","on_sent_amount"] = "gross_deduction"
    founder_payout_fee_basis: Literal["gross_deduction","on_sent_amount"] = "gross_deduction"
    affiliate_payout_fixed_minor: int = Field(default=0, ge=0)
    partner_payout_fixed_minor: int = Field(default=0, ge=0)
    founder_payout_fixed_minor: int = Field(default=0, ge=0)
    direct_cost_minor: int = Field(default=0, ge=0)

    @model_validator(mode="after")
    def shares_fit(self):
        if self.affiliate_share_bps + self.partner_share_bps > 10000:
            raise ValueError("Aggregate shares exceed 100%")
        return self

def round_ratio(amount: int, numerator: int, denominator: int = 10_000) -> int:
    # Exact integer half-up rounding in centavos; shares are floored separately.
    return (amount * numerator * 2 + denominator) // (2 * denominator)

def payout(gross: int, withholding_bps: int, fee_bps: int, fixed_fee: int, basis: str) -> dict:
    if not gross:
        return {"gross_minor":0,"withholding_minor":0,"payout_fee_minor":0,"net_minor":0,"rounding_remainder_minor":0}
    withholding = round_ratio(gross, withholding_bps)
    transfer = gross - withholding
    if transfer and fixed_fee > transfer:
        raise ValueError("Payout fees exceed transferable amount")
    remainder = 0
    if not transfer:
        fee = net = 0
    elif basis == "on_sent_amount":
        # Some providers surcharge the amount actually sent. Find the largest
        # payable amount inside the assigned budget, retaining any centavo.
        low, high = 0, transfer - fixed_fee
        while low < high:
            mid = (low + high + 1)//2
            if mid + round_ratio(mid, fee_bps) + fixed_fee <= transfer:
                low = mid
            else:
                high = mid-1
        net = low
        fee = round_ratio(net, fee_bps)+fixed_fee
        remainder = transfer-net-fee
    else:
        fee = round_ratio(transfer,fee_bps)+fixed_fee
        if fee > transfer:
            raise ValueError("Payout fees exceed transferable amount")
        net = transfer-fee
    return {"gross_minor": gross, "withholding_minor": withholding,
            "payout_fee_minor": fee, "net_minor": net, "rounding_remainder_minor": remainder}

def quote(x: EconomicsInput) -> dict:
    gross = x.gross_minor
    gateway = round_ratio(gross,x.gateway_bps) + x.gateway_fixed_minor
    vat = round_ratio(gross,x.vat_included_bps,10000+x.vat_included_bps)
    seller_reserve = round_ratio(gross-vat,x.seller_tax_reserve_bps)
    refund_reserve = round_ratio(gross,x.refund_reserve_bps)
    distributable = gross - gateway - vat - seller_reserve - refund_reserve - x.direct_cost_minor
    if distributable < 0:
        raise ValueError("Costs and reserves exceed sale")
    affiliate_gross = distributable*x.affiliate_share_bps//10000
    partner_gross = distributable*x.partner_share_bps//10000
    founder_gross = distributable-affiliate_gross-partner_gross
    a=payout(affiliate_gross,x.affiliate_withholding_bps,x.affiliate_payout_bps,x.affiliate_payout_fixed_minor,x.affiliate_payout_fee_basis)
    p=payout(partner_gross,x.partner_withholding_bps,x.partner_payout_bps,x.partner_payout_fixed_minor,x.partner_payout_fee_basis)
    f=payout(founder_gross,0,x.founder_payout_bps,x.founder_payout_fixed_minor,x.founder_payout_fee_basis)
    return {"currency":"MZN","simulation_only":True,"gross_minor":gross,
        "gateway_fee_minor":gateway,"included_vat_minor":vat,
        "seller_tax_reserve_minor":seller_reserve,"refund_reserve_minor":refund_reserve,
        "direct_cost_minor":x.direct_cost_minor,"distributable_minor":distributable,
        "affiliate":a,"partner":p,"founder":f,"founder_net_margin_bps":f["net_minor"]*10000//gross}

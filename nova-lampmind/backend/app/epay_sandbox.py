"""Unwired ePay staging adapter. No live keys or withdrawal operations.
Contract: https://painel.epay.co.mz/docs/api
Caller persists expected order/payment identity and processes events atomically.
"""
import hashlib
import hmac
import json
import re
import time
from decimal import Decimal
from urllib.parse import urlsplit

import httpx

BASE = "https://checkout.epay.co.mz/api/v1"
ID = re.compile(r"[A-Za-z0-9_-]{1,128}\Z")
HEX = re.compile(r"[0-9a-f]{64}\Z")
MONEY = re.compile(r"[0-9]{1,9}\.[0-9]{2}\Z")

class EPayError(ValueError):
    pass

def require(ok, message="Invalid ePay contract"):
    if not ok:
        raise EPayError(message)

def money(value):
    require(isinstance(value, str) and MONEY.fullmatch(value))
    return int(Decimal(value) * 100)

def safe_id(value):
    require(isinstance(value, str) and ID.fullmatch(value))
    return value

def key_check(key, prefix):
    require(isinstance(key, str) and key.startswith(prefix) and len(key) >= 24,
            "Missing sandbox secret")

def sigcheck(key, raw, signature):
    require(isinstance(raw, bytes) and len(raw) <= 128_000)
    require(isinstance(signature, str) and HEX.fullmatch(signature))
    expected = hmac.new(key.encode(), raw, hashlib.sha256).hexdigest()
    require(hmac.compare_digest(expected, signature), "Invalid signature")

def object_json(raw):
    try:
        parsed = json.loads(raw)
    except (ValueError, UnicodeError):
        raise EPayError("Invalid JSON") from None
    require(isinstance(parsed, dict))
    return parsed

def callback_event(raw, signature, api_key):
    key_check(api_key, "sk_test_")
    sigcheck(api_key, raw, signature)
    event = object_json(raw)
    safe_id(event.get("id"))
    require(event.get("status") in ("paid", "failed"))
    # callback lacks livemode and event ID; never directly credit.
    return event

def store_event(raw, signature, delivery, event_header, webhook_secret, *, now=None):
    key_check(webhook_secret, "whsec_")
    require(isinstance(raw, bytes) and len(raw) <= 128_000)
    require(isinstance(signature, str) and len(signature) <= 256)
    match = re.fullmatch(r"t=([0-9]{1,12}),v1=([0-9a-f]{64})", signature)
    require(match is not None)
    stamp, digest = match.groups()
    require(abs((time.time() if now is None else now) - int(stamp)) <= 300,
            "Stale webhook")
    sigcheck(webhook_secret, stamp.encode() + b"." + raw, digest)
    event = object_json(raw)
    require(safe_id(event.get("id")) == safe_id(delivery))
    require(event.get("event") == event_header)
    require(event_header in ("payment.paid", "payment.failed", "payment.delivered",
                            "refund.approved", "refund.rejected"))
    require(isinstance(event.get("data"), dict))
    # Store webhook lacks livemode in documented body; use only as a GET trigger.
    return event

class EPaySandbox:
    def __init__(self, api_key, http, *, environment, enabled=False):
        require(enabled is True and environment == "staging", "Sandbox disabled")
        key_check(api_key, "sk_test_")
        self._key = api_key
        self._http = http  # explicitly injected; no network at import

    def _request(self, method, path, *, idempotency=None, payload=None):
        headers = {"Authorization": "Bearer " + self._key,
                   "Accept": "application/json"}
        if idempotency is not None:
            headers["Idempotency-Key"] = safe_id(idempotency)
            headers["Content-Type"] = "application/json"
        try:
            response = self._http.request(method, BASE + path, headers=headers,
                                          content=payload, follow_redirects=False,
                                          timeout=10.0)
        except httpx.HTTPError:
            raise EPayError("ePay transport failure") from None
        require(response.status_code == (201 if method == "POST" else 200),
                "ePay request failed; reconcile before retry")
        return object_json(response.content)

    def create(self, *, amount_minor, order_id, description, idempotency_key,
               return_url, callback_url):
        # All args must originate in trusted server catalog/config, not client.
        require(type(amount_minor) is int and 100 <= amount_minor <= 25_000_000)
        safe_id(order_id)
        require(isinstance(description, str) and 1 <= len(description) <= 255)
        for url in (return_url, callback_url):
            require(isinstance(url, str))
            parsed = urlsplit(url)
            require(parsed.scheme == "https" and parsed.hostname and not parsed.username
                    and not parsed.password and not parsed.fragment)
        # exact JSON numeric decimal, no float conversion.
        body = {"currency":"MZN", "description":description,
                "external_reference":order_id, "return_url":return_url,
                "callback_url":callback_url}
        units = f"{amount_minor // 100}.{amount_minor % 100:02d}"
        payload = ('{"amount":' + units + ',' + json.dumps(body)[1:]).encode()
        # POST must have JSON content-type; _request handles content below.
        result = self._request("POST", "/payments", idempotency=idempotency_key,
                               payload=payload)
        self._validate(result, order_id, amount_minor)
        require(result["status"] == "pending")
        url = urlsplit(result.get("payment_url", ""))
        require(url.scheme == "https" and url.netloc == "checkout.epay.co.mz"
                and url.path == "/p/" + result["id"] and not url.query and not url.fragment)
        return result

    def _validate(self, payment, order_id, amount_minor):
        safe_id(payment.get("id"))
        require(payment.get("livemode") is False and payment.get("origin") == "api")
        require(payment.get("external_reference") == order_id and payment.get("currency") == "MZN")
        require(money(payment.get("amount")) == amount_minor)
        require(payment.get("status") in ("pending", "paid", "failed", "cancelled"))
        if payment["status"] == "paid":
            require(money(payment.get("fee")) + money(payment.get("net_amount")) == amount_minor
                    and bool(payment.get("paid_at")))
        return payment

    def get(self, *, payment_id, order_id, amount_minor):
        safe_id(payment_id); safe_id(order_id)
        require(type(amount_minor) is int and 100 <= amount_minor <= 25_000_000)
        payment = self._request("GET", "/payments/" + payment_id)
        require(payment.get("id") == payment_id)
        return self._validate(payment, order_id, amount_minor)
    
    def balance(self):
        result = self._request("GET", "/balance")
        require(result.get("livemode") is False)
        return result

from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_health():
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"

def test_capabilities_do_not_leak_secrets():
    response = client.get("/api/capabilities")
    assert response.status_code == 200
    assert "key" not in str(response.json()).lower()

def test_chat_closed_until_secure():
    response = client.post("/api/chat", json={"message": "Olá"})
    assert response.status_code == 503

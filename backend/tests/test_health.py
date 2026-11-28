from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def test_health_endpoint():
    response = client.get("/api/health")
    assert response.status_code == 200
    payload = response.json()
    assert payload["status"] == "ok"
    assert payload["service"] == "FORGEAI"


def test_metrics_endpoint():
    response = client.get("/api/metrics")
    assert response.status_code == 200
    payload = response.json()
    assert "total_agents" in payload
    assert "avg_quality" in payload

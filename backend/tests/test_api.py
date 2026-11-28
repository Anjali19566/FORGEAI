from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def test_health():
    response = client.get('/api/health')
    assert response.status_code == 200
    assert response.json()['status'] == 'ok'


def test_empty_metrics():
    response = client.get('/api/metrics')
    assert response.status_code == 200
    body = response.json()
    assert body['total_agents'] >= 0


def test_list_runs():
    response = client.get('/api/runs')
    assert response.status_code == 200
    assert isinstance(response.json(), list)


def test_create_run_requires_documents():
    response = client.post('/api/runs', data={'brief': 'A sufficiently detailed employee assistant brief.'})
    assert response.status_code == 400

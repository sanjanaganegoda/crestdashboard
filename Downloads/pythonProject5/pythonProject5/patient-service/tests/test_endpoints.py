from patient.main import app
import pytest

@pytest.fixture
def client():
    with app.test_client() as client:
        yield client

def test_create_patient(client, mocker):
    mock_insert = mocker.patch("patient.redshift_client.RedshiftClient.insert_patient")
    data = {"id": 1, "name": "John Doe", "age": 30, "gender": "Male"}
    response = client.post("/patients", json=data)
    assert response.status_code == 201
    mock_insert.assert_called_once_with(data)

from appointment.main import app
import pytest

@pytest.fixture
def client():
    with app.test_client() as client:
        yield client

def test_create_appointment(client, mocker):
    mock_send_message = mocker.patch("appointment.mq_client.send_message")
    data = {
        "id": 1,
        "patient_name": "John Doe",
        "doctor": "Dr. Smith",
        "date": "2024-12-20",
        "email": "john.doe@example.com"
    }
    response = client.post("/appointments", json=data)
    assert response.status_code == 201
    mock_send_message.assert_called_once_with({
        "recipient": "john.doe@example.com",
        "subject": "Appointment Confirmation",
        "content": "Your appointment with Dr. Smith is scheduled for 2024-12-20."
    })

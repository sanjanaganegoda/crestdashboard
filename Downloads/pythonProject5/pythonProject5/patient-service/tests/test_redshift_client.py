from patient.redshift_client import RedshiftClient
import pytest

def test_insert_patient(mocker):
    mock_connect = mocker.patch("patient.redshift_client.RedshiftClient.connect")
    mock_cursor = mock_connect.return_value.cursor.return_value
    client = RedshiftClient()

    test_data = {"id": 1, "name": "John Doe", "age": 30, "gender": "Male"}
    client.insert_patient(test_data)

    mock_cursor.execute.assert_called_once_with(
        """
        INSERT INTO patients (id, name, age, gender, contact_info, medical_history, prescriptions, lab_results)
        VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
        """,
        (1, "John Doe", 30, "Male", None, None, None, None)
    )

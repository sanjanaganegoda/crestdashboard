from flask import Flask, request, jsonify
from models import Patient
from redshift_client import RedshiftClient
from utils import validate_patient_data

app = Flask(__name__)
db_client = RedshiftClient()

@app.route('/patients', methods=['POST'])
def create_patient():
    data = request.json
    if not validate_patient_data(data):
        return jsonify({"error": "Invalid patient data"}), 400
    try:
        db_client.insert_patient(data)
        return jsonify({"message": "Patient created successfully"}), 201
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/patients/<int:patient_id>', methods=['GET'])
def get_patient(patient_id):
    try:
        patient = db_client.get_patient(patient_id)
        if not patient:
            return jsonify({"error": "Patient not found"}), 404
        return jsonify(patient), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/patients', methods=['GET'])
def get_all_patients():
    try:
        patients = db_client.get_all_patients()
        return jsonify(patients), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000)

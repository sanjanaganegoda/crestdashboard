from flask import Flask, request, jsonify
from models import Appointment
from mq_client import send_message
from utils import validate_appointment_data

app = Flask(__name__)

# In-memory database for demo (replace with persistent DB in production)
appointments = {}

@app.route('/appointments', methods=['POST'])
def create_appointment():
    data = request.json
    if not validate_appointment_data(data):
        return jsonify({"error": "Invalid appointment data"}), 400
    if data["id"] in appointments:
        return jsonify({"error": "Appointment ID already exists"}), 400

    appointment = Appointment(**data)
    appointments[data["id"]] = appointment

    # Send a message to the notification service
    try:
        send_message({
            "recipient": data["email"],
            "subject": "Appointment Confirmation",
            "content": f"Your appointment with {data['doctor']} is scheduled for {data['date']}."
        })
    except Exception as e:
        return jsonify({"error": f"Message sending failed: {str(e)}"}), 500

    return jsonify({"message": "Appointment created successfully", "id": data["id"]}), 201

@app.route('/appointments/<int:appointment_id>', methods=['GET'])
def get_appointment(appointment_id):
    appointment = appointments.get(appointment_id)
    if not appointment:
        return jsonify({"error": "Appointment not found"}), 404
    return jsonify(appointment.to_dict()), 200

@app.route('/appointments', methods=['GET'])
def get_all_appointments():
    return jsonify([appointment.to_dict() for appointment in appointments.values()]), 200

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5001)

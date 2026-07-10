from dotenv import load_dotenv
import os

# Load environment variables
load_dotenv()

def get_env_var(var_name, default=None):
    return os.getenv(var_name, default)

def validate_appointment_data(data):
    required_fields = {"id", "patient_name", "doctor", "date", "email"}
    return required_fields.issubset(data.keys())

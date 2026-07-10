import psycopg2
from psycopg2.extras import RealDictCursor
from utils import get_redshift_credentials
from shared.config import Config

class RedshiftClient:
    def __init__(self):
        self.creds = get_redshift_credentials()

    def connect(self):
        return psycopg2.connect(
            dbname=Config.REDSHIFT_DB,
            user=Config.REDSHIFT_USER,
            password=Config.REDSHIFT_PASSWORD,
            host=Config.REDSHIFT_HOST,
            port=Config.REDSHIFT_PORT
        )

    def insert_patient(self, patient_data):
        query = """
        INSERT INTO patients (id, name, age, gender, contact_info, medical_history, prescriptions, lab_results)
        VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
        """
        with self.connect() as conn:
            with conn.cursor() as cur:
                cur.execute(query, (
                    patient_data["id"],
                    patient_data["name"],
                    patient_data["age"],
                    patient_data["gender"],
                    patient_data.get("contact_info"),
                    patient_data.get("medical_history"),
                    patient_data.get("prescriptions"),
                    patient_data.get("lab_results")
                ))
                conn.commit()

    def get_patient(self, patient_id):
        query = "SELECT * FROM patients WHERE id = %s"
        with self.connect() as conn:
            with conn.cursor(cursor_factory=RealDictCursor) as cur:
                cur.execute(query, (patient_id,))
                return cur.fetchone()

    def get_all_patients(self):
        query = "SELECT * FROM patients"
        with self.connect() as conn:
            with conn.cursor(cursor_factory=RealDictCursor) as cur:
                cur.execute(query)
                return cur.fetchall()

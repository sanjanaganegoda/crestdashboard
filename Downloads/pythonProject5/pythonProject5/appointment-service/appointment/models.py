from dataclasses import dataclass

@dataclass
class Appointment:
    id: int
    patient_name: str
    doctor: str
    date: str
    email: str

    def to_dict(self):
        return {
            "id": self.id,
            "patient_name": self.patient_name,
            "doctor": self.doctor,
            "date": self.date,
            "email": self.email
        }

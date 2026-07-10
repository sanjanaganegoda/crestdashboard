from dataclasses import dataclass

@dataclass
class Patient:
    id: int
    name: str
    age: int
    gender: str
    contact_info: dict
    medical_history: str
    prescriptions: list
    lab_results: dict

    def to_dict(self):
        return {
            "id": self.id,
            "name": self.name,
            "age": self.age,
            "gender": self.gender,
            "contact_info": self.contact_info,
            "medical_history": self.medical_history,
            "prescriptions": self.prescriptions,
            "lab_results": self.lab_results,
        }

import csv
from pathlib import Path
from sqlalchemy.orm import Session
from app.modules.users.models import User
from app.database.session import SessionLocal
from app.modules.students.models import Student
from app.modules.teachers.models import Teacher
from app.core.security import hash_password

BASE_DIR = Path(__file__).resolve().parent.parent

IMPORT_DIR = BASE_DIR / "private_import"

STUDENTS_FILE = IMPORT_DIR / "students.csv"
TEACHERS_FILE = IMPORT_DIR / "teachers.csv"

def read_csv_file(file_path: Path, required_columns: set) -> list[dict]:

    if not file_path.exists():
        raise FileNotFoundError(
            f"CSV file not found: {file_path.name}"
        )

    with open(file_path, mode="r", encoding="utf-8-sig", newline="") as file:
        reader = csv.DictReader(file)

        if reader.fieldnames is None:
            raise ValueError(
                f"{file_path.name} is empty"
            )

        missing_columns = required_columns - set(reader.fieldnames)

        if missing_columns:
            raise ValueError(
                f"Missing columns in {file_path.name}: {missing_columns}"
            )

        rows = list(reader)

    if not rows:
        raise ValueError(
            f"No data found in {file_path.name}"
        )

    return rows

def import_students(db: Session, rows: list[dict]) -> int:

    imported_count = 0
    seen_numbers = set()

    for row in rows:
        student_number = row["student_number"].strip()
        first_name = row["first_name"].strip()
        last_name = row["last_name"].strip()
        registration_code = row["registration_code"].strip()

        if not all([
            student_number,
            first_name,
            last_name,
            registration_code
        ]):
            raise ValueError(
                "Student CSV contains empty required values"
            )

        if student_number in seen_numbers:
            raise ValueError(
                "Duplicate student number in CSV file"
            )

        seen_numbers.add(student_number)

        existing_student = db.query(Student).filter(
            Student.student_number == student_number
        ).first()

        if existing_student is not None:
            raise ValueError(
                "A student number already exists in the database"
            )

        student = Student(
            student_number=student_number,
            first_name=first_name,
            last_name=last_name,
            registration_code_hash=hash_password(
                registration_code
            )
        )

        db.add(student)
        imported_count += 1

    return imported_count


def import_teachers(db: Session, rows: list[dict]) -> int:

    imported_count = 0
    seen_numbers = set()

    for row in rows:
        employee_number = row["employee_number"].strip()
        first_name = row["first_name"].strip()
        last_name = row["last_name"].strip()
        registration_code = row["registration_code"].strip()

        if not all([
            employee_number,
            first_name,
            last_name,
            registration_code
        ]):
            raise ValueError(
                "Teacher CSV contains empty required values"
            )

        if employee_number in seen_numbers:
            raise ValueError(
                "Duplicate employee number in CSV file"
            )

        seen_numbers.add(employee_number)

        existing_teacher = db.query(Teacher).filter(
            Teacher.employee_number == employee_number
        ).first()

        if existing_teacher is not None:
            raise ValueError(
                "An employee number already exists in the database"
            )

        teacher = Teacher(
            employee_number=employee_number,
            first_name=first_name,
            last_name=last_name,
            registration_code_hash=hash_password(
                registration_code
            )
        )

        db.add(teacher)
        imported_count += 1

    return imported_count


def main():

    db = SessionLocal()

    try:
        student_rows = read_csv_file(
            STUDENTS_FILE,
            {
                "student_number",
                "first_name",
                "last_name",
                "registration_code"
            }
        )

        teacher_rows = read_csv_file(
            TEACHERS_FILE,
            {
                "employee_number",
                "first_name",
                "last_name",
                "registration_code"
            }
        )

        students_count = import_students(db, student_rows)
        teachers_count = import_teachers(db, teacher_rows)

        db.commit()

        print("Import completed successfully")
        print(f"Students imported: {students_count}")
        print(f"Teachers imported: {teachers_count}")

    except Exception:
        db.rollback()
        print("Import failed. No data was saved.")
        raise

    finally:
        db.close()


if __name__ == "__main__":
    main()
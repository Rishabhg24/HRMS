from __future__ import annotations

from datetime import date
from enum import Enum

from pydantic import EmailStr
from sqlmodel import Field, SQLModel, UniqueConstraint


class AttendanceStatus(str, Enum):
    present = "Present"
    absent = "Absent"


class EmployeeBase(SQLModel):
    employee_id: str = Field(index=True, min_length=1, max_length=50)
    full_name: str = Field(min_length=1, max_length=120)
    email: EmailStr
    department: str = Field(min_length=1, max_length=80)


class Employee(EmployeeBase, table=True):
    employee_id: str = Field(primary_key=True)


class EmployeeCreate(EmployeeBase):
    pass


class EmployeeRead(EmployeeBase):
    pass


class AttendanceBase(SQLModel):
    employee_id: str = Field(index=True, min_length=1, max_length=50)
    date: date
    status: AttendanceStatus


class Attendance(AttendanceBase, table=True):
    __table_args__ = (UniqueConstraint("employee_id", "date", name="uq_att_employee_date"),)

    id: int | None = Field(default=None, primary_key=True)


class AttendanceMark(AttendanceBase):
    pass


class AttendanceRead(AttendanceBase):
    id: int

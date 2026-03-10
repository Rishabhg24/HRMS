from __future__ import annotations

from datetime import date

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlmodel import Session, select

from app.core.config import ErrorResponse
from app.db import get_session
from app.models import Attendance, AttendanceMark, AttendanceRead, Employee

router = APIRouter(prefix="/attendance", tags=["attendance"])


@router.post(
    "",
    response_model=AttendanceRead,
    status_code=status.HTTP_201_CREATED,
    responses={404: {"model": ErrorResponse}},
)
def mark_attendance(payload: AttendanceMark, session: Session = Depends(get_session)):
    employee = session.get(Employee, payload.employee_id)
    if employee is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"error": "not_found", "details": "Employee not found."},
        )

    existing = session.exec(
        select(Attendance).where(
            Attendance.employee_id == payload.employee_id,
            Attendance.date == payload.date,
        )
    ).first()

    if existing is not None:
        existing.status = payload.status
        session.add(existing)
        session.commit()
        session.refresh(existing)
        return existing

    record = Attendance.model_validate(payload)
    session.add(record)
    session.commit()
    session.refresh(record)
    return record


@router.get(
    "/employee/{employee_id}",
    response_model=list[AttendanceRead],
    responses={404: {"model": ErrorResponse}},
)
def list_attendance_for_employee(
    employee_id: str,
    session: Session = Depends(get_session),
    start_date: date | None = Query(default=None),
    end_date: date | None = Query(default=None),
):
    employee = session.get(Employee, employee_id)
    if employee is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"error": "not_found", "details": "Employee not found."},
        )

    stmt = select(Attendance).where(Attendance.employee_id == employee_id)
    if start_date is not None:
        stmt = stmt.where(Attendance.date >= start_date)
    if end_date is not None:
        stmt = stmt.where(Attendance.date <= end_date)

    return session.exec(stmt.order_by(Attendance.date.desc())).all()


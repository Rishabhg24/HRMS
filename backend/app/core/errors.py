from __future__ import annotations

from fastapi import Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette import status
from starlette.exceptions import HTTPException as StarletteHTTPException


def http_exception_handler(_request: Request, exc: StarletteHTTPException):
    # Standardize error shape across the API.
    details = None
    if isinstance(exc.detail, dict):
        details = exc.detail.get("details") or exc.detail.get("message")
        error = exc.detail.get("error") or "error"
    else:
        error = "error"
        details = str(exc.detail) if exc.detail else None

    return JSONResponse(
        status_code=exc.status_code,
        content={"error": error, "details": details},
    )


def validation_exception_handler(_request: Request, exc: RequestValidationError):
    return JSONResponse(
        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        content={"error": "validation_error", "details": str(exc)},
    )


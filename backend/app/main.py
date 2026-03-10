from __future__ import annotations

from fastapi import FastAPI
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from starlette.exceptions import HTTPException as StarletteHTTPException

from app.api.attendance import router as attendance_router
from app.api.employees import router as employees_router
from app.core.config import settings
from app.core.errors import http_exception_handler, validation_exception_handler
from app.db import create_db_and_tables


def create_app() -> FastAPI:
    app = FastAPI(title="HRMS Lite API", version="1.0.0")

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins_list(),
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    app.add_exception_handler(StarletteHTTPException, http_exception_handler)
    app.add_exception_handler(RequestValidationError, validation_exception_handler)

    app.include_router(employees_router)
    app.include_router(attendance_router)

    @app.get("/health")
    def health():
        return {"ok": True}

    return app


app = create_app()


@app.on_event("startup")
def on_startup():
    create_db_and_tables()


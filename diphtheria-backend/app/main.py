"""FastAPI app: secure defaults, investigation routes, and safe errors."""

from uuid import UUID

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy.exc import IntegrityError, SQLAlchemyError

from app.api.routes.diphtheria import router as investigation_router
from app.core.config import SecuritySettings, get_security_settings
from app.core.security import (
    RequestBodyLimitMiddleware,
    SecurityHeadersMiddleware,
)
from app.validation.diphtheria import SubmissionValidationError


def create_app(
    settings: SecuritySettings | None = None,
) -> FastAPI:
    security = (
        settings if settings is not None
        else get_security_settings()
    )

    app = FastAPI(
        title="Diphtheria CIF API",
        description="NDSS Diphtheria Case Investigation Form backend.",
        version="0.8.0",
    )

    app.include_router(investigation_router)

    @app.get("/health", tags=["System"])
    def health() -> dict[str, str]:
        return {"status": "ok"}

    @app.exception_handler(RequestValidationError)
    async def request_validation_handler(request: Request, exc: RequestValidationError) -> JSONResponse:
        errors: dict[str, str] = {}
        body = exc.body if isinstance(exc.body, dict) else {}
        for issue in exc.errors():
            loc = list(issue.get("loc", ()))
            if loc and loc[0] == "body":
                loc.pop(0)
            field = "form"
            if loc:
                section = str(loc[0]); field = section
                if len(loc) > 1:
                    field = f"{section}-{loc[1]}"
                    if section == "treatment" and loc[1] == "dat" and len(loc) > 2:
                        field = f"treatment-dat-{loc[2]}"
                    elif section == "background" and loc[1] == "contacts":
                        field = "background-contacts"
                        if len(loc) >= 4 and isinstance(loc[2], int):
                            rows = body.get("background", {}).get("contacts", []) if isinstance(body.get("background"), dict) else []
                            if isinstance(rows, list) and loc[2] < len(rows) and isinstance(rows[loc[2]], dict):
                                try:
                                    field = f"background-contact-{UUID(rows[loc[2]]['id'])}-{loc[3]}"
                                except (KeyError, ValueError, TypeError):
                                    pass
                    elif section == "treatment" and loc[1] == "antibioticRows":
                        field = "treatment-antibioticRows"
                        if len(loc) >= 4 and isinstance(loc[2], int):
                            rows = body.get("treatment", {}).get("antibioticRows", []) if isinstance(body.get("treatment"), dict) else []
                            if isinstance(rows, list) and loc[2] < len(rows) and isinstance(rows[loc[2]], dict):
                                try:
                                    field = f"treatment-{UUID(rows[loc[2]]['id'])}-{loc[3]}"
                                except (KeyError, ValueError, TypeError):
                                    pass
            errors.setdefault(field, "Invalid or missing field value.")
        return JSONResponse(status_code=422, content={"errors": errors})

    @app.exception_handler(SubmissionValidationError)
    async def submission_validation_handler(
        request: Request,
        exc: SubmissionValidationError,
    ) -> JSONResponse:
        return JSONResponse(
            status_code=422,
            content={"errors": exc.errors},
        )

    @app.exception_handler(IntegrityError)
    async def constraint_error_handler(
        request: Request,
        exc: IntegrityError,
    ) -> JSONResponse:
        return JSONResponse(
            status_code=409,
            content={
                "detail": (
                    "Investigation conflicts with a "
                    "database constraint."
                )
            },
        )

    @app.exception_handler(SQLAlchemyError)
    async def database_error_handler(
        request: Request,
        exc: SQLAlchemyError,
    ) -> JSONResponse:
        return JSONResponse(
            status_code=503,
            content={
                "detail": "Database operation unavailable."
            },
        )

    app.add_middleware(
        RequestBodyLimitMiddleware,
        max_body_bytes=security.max_request_body_bytes,
    )

    app.add_middleware(SecurityHeadersMiddleware)

    app.add_middleware(
        CORSMiddleware,
        allow_origins=security.allowed_origins,
        allow_credentials=False,
        allow_methods=["GET", "POST", "PUT"],
        allow_headers=[
            "Authorization",
            "Content-Type",
            "If-Match",
            "X-Diphtheria-Local-Dev",
        ],
        expose_headers=["ETag", "Location"],
    )

    return app


app = create_app()

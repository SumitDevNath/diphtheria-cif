
"""DGHS authentication and trusted NDSS context dependencies."""

import httpx
from fastapi import Depends, HTTPException, Header, Request
from fastapi.security import (
    HTTPAuthorizationCredentials,
    HTTPBearer,
)

from app.core.config import get_security_settings
from app.core.dghs_auth import (
    FacilityPrincipal,
    unauthorized,
    validate_dghs_token,
)
from app.validation.diphtheria import SubmissionContext

bearer_scheme = HTTPBearer(auto_error=False)


async def require_ndss_access(
    request: Request,
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    local_dev: str | None = Header(default=None, alias="X-Diphtheria-Local-Dev"),
) -> FacilityPrincipal:
    """Authenticate and authorize one DGHS facility user."""

    settings = get_security_settings()
    if settings.diph_local_api_enabled:
        # Local testing only: refuse non-loopback requests even if a proxy forwards
        # a forged header. Also bind uvicorn to 127.0.0.1, never 0.0.0.0.
        if request.client is None or request.client.host not in {"127.0.0.1", "::1"}:
            raise HTTPException(403, "Local API can be accessed only from loopback.")
        # Explicit opt-in header is a development signal, NOT authentication.
        if local_dev != "true":
            raise unauthorized()
        return FacilityPrincipal(
            id=1, role="facility", facility_id=settings.diph_local_facility_id,
            is_active=True, status="active",
        )

    if (
        credentials is None
        or not credentials.credentials.strip()
    ):
        raise unauthorized()

    if not settings.dghs_auth_validate_url:
        raise HTTPException(
            status_code=503,
            detail="DGHS authentication integration not configured.",
        )

    async with httpx.AsyncClient(
        timeout=httpx.Timeout(5.0, connect=3.0),
        follow_redirects=False,
        trust_env=False,
    ) as client:
        return await validate_dghs_token(
            credentials.credentials,
            settings.dghs_auth_validate_url,
            client,
        )


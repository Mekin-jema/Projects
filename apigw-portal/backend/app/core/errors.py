"""API errors with a stable JSON shape."""

from fastapi import Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse


async def handle_http_error(request: Request, exc: Exception) -> JSONResponse:
    """Return a short error without forwarding potentially sensitive upstream bodies."""
    from fastapi import HTTPException

    if not isinstance(exc, HTTPException):
        raise exc
    detail = exc.detail if isinstance(exc.detail, str) else "The request could not be completed."
    return JSONResponse(
        status_code=exc.status_code,
        content={"error": {"code": exc.status_code, "message": detail}},
        headers=exc.headers,
    )


async def handle_validation_error(request: Request, exc: RequestValidationError) -> JSONResponse:
    """Keep validation responses stable without echoing user-supplied values."""
    return JSONResponse(
        status_code=422,
        content={"error": {"code": "VALIDATION_ERROR", "message": "The request parameters are invalid."}},
    )

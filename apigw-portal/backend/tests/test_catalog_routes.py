"""API contract tests for the catalog endpoints."""

import httpx
import pytest
from pydantic import SecretStr

from app.core.config import Settings
from app.main import app

pytestmark = pytest.mark.anyio


@pytest.fixture
def anyio_backend() -> str:
    return "asyncio"


async def test_catalog_route_forwards_collection_filters() -> None:
    seen: list[httpx.Request] = []

    def respond(request: httpx.Request) -> httpx.Response:
        seen.append(request)
        return httpx.Response(200, json={"productOfferings": [{"id": "p-7"}], "total": 12})

    app.state.settings = Settings(
        apigw_product_base_url="https://gateway.example",
        apigw_access_token=SecretStr("local-test"),
    )
    async with httpx.AsyncClient(transport=httpx.MockTransport(respond)) as backend:
        app.state.http_client = backend
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as client:
            response = await client.get("/api/v1/catalog/product-offers?productFamily.id=1&productSubGroup.id=6")

    assert response.status_code == 200
    assert response.json() == {"payload": {"productOfferings": [{"id": "p-7"}], "total": 12}}
    assert dict(seen[0].url.params) == {"productFamily.id": "1", "productSubGroup.id": "6"}


async def test_invalid_catalog_filter_is_a_validation_error() -> None:
    app.state.settings = Settings(apigw_product_base_url="https://gateway.example")
    transport = httpx.MockTransport(lambda request: httpx.Response(200, json=[]))
    async with httpx.AsyncClient(transport=transport) as backend:
        app.state.http_client = backend
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as client:
            response = await client.get("/api/v1/catalog/product-offers?productFamily.id=" + ("x" * 81))

    assert response.status_code == 422
    assert response.json()["error"]["code"] == "VALIDATION_ERROR"


async def test_offer_translation_route_quotes_identifier() -> None:
    seen: list[httpx.Request] = []

    def respond(request: httpx.Request) -> httpx.Response:
        seen.append(request)
        return httpx.Response(200, json={"name": "Offer"})

    app.state.settings = Settings(
        apigw_product_base_url="https://gateway.example",
        apigw_access_token=SecretStr("local-test"),
    )
    async with httpx.AsyncClient(transport=httpx.MockTransport(respond)) as backend:
        app.state.http_client = backend
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as client:
            response = await client.get("/api/v1/catalog/product-offers/p-7/translations")

    assert response.status_code == 200
    assert seen[0].url.path == "/UPC/PoNameOtherLanguagesExternal/p-7"

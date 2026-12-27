"""Tests for the read-only APIGW catalog adapter."""

import httpx
import pytest
from fastapi import HTTPException
from pydantic import SecretStr

from app.core.config import Settings
from app.schemas.catalog import CatalogQuery
from app.services.catalog import CatalogService

pytestmark = pytest.mark.anyio


@pytest.fixture
def anyio_backend() -> str:
    return "asyncio"


async def test_product_offers_maps_filters_and_bearer_auth() -> None:
    requests: list[httpx.Request] = []

    def respond(request: httpx.Request) -> httpx.Response:
        requests.append(request)
        return httpx.Response(200, json=[{"id": "42", "name": "Sample offer"}])

    settings = Settings(
        apigw_product_base_url="https://gateway.example",
        apigw_access_token=SecretStr("test-token"),
        apigw_x_authorization=SecretStr("gateway-token"),
    )
    async with httpx.AsyncClient(transport=httpx.MockTransport(respond)) as client:
        service = CatalogService(settings, client)
        payload = await service.product_offers(
            CatalogQuery(product_family_id="1", product_sub_group_id="6", customer_type="2")
        )

    request = requests[0]
    assert payload == [{"id": "42", "name": "Sample offer"}]
    assert dict(request.url.params) == {"productFamily.id": "1", "productSubGroup.id": "6"}
    assert request.headers["authorization"] == "Bearer test-token"
    assert request.headers["X-Authorization"] == "gateway-token"
    assert request.headers["customertype"] == "2"


async def test_missing_gateway_configuration_is_explicit() -> None:
    async with httpx.AsyncClient() as client:
        service = CatalogService(Settings(), client)
        with pytest.raises(HTTPException) as exc_info:
            await service.product_offers(CatalogQuery())
    assert exc_info.value.status_code == 503

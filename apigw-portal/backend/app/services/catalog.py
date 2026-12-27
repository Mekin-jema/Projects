"""Read-only adapter for product catalog endpoints documented in Postman."""

import asyncio
import time
from typing import cast
from urllib.parse import quote

import httpx
from fastapi import HTTPException

from app.core.config import Settings
from app.schemas.catalog import CatalogQuery, JsonValue

QUERY_KEYS = {
    "product_specifications_type_id": "productSpecifications.type.id",
    "product_family_id": "productFamily.id",
    "product_offer_group_id": "productOfferGroup.id",
    "product_sub_group_id": "productSubGroup.id",
    "language": "language",
    "request_id": "requestId",
    "po_status_id": "poStatus.id",
}
HEADER_KEYS = {
    "customer_type": "customertype",
    "product_family": "productFamily",
    "product_offer_group": "productOfferGroup",
    "package_type": "packageType",
    "channel": "Channel",
    "frequency": "Frequency",
    "service_type": "serviceType",
    "connection_type": "ConnectionType",
    "customer_profile_type": "customerprofiletype",
    "customer_category": "customercategory",
    "customer_subcategory": "customersubcategory",
    "transport_type": "TransportType",
    "zones": "Zones",
}


class CatalogService:
    """Call APIGW without assuming undocumented response fields or write operations."""

    def __init__(self, settings: Settings, client: httpx.AsyncClient) -> None:
        self.settings = settings
        self.client = client
        self._token: str | None = (
            settings.apigw_access_token.get_secret_value() if settings.apigw_access_token else None
        )
        self._token_expires_at = float("inf") if self._token else 0
        self._token_lock = asyncio.Lock()

    async def product_offers(self, query: CatalogQuery) -> JsonValue:
        """Return the raw response from the documented ProductOffering GET."""
        base_url = self.settings.apigw_product_base_url
        if not base_url:
            raise HTTPException(status_code=503, detail="APIGW product catalog is not configured.")
        values = query.model_dump(exclude_none=True)
        params = [(upstream, values[key]) for key, upstream in QUERY_KEYS.items() if key in values]
        headers = self._headers({upstream: values[key] for key, upstream in HEADER_KEYS.items() if key in values})
        response = await self._request(
            "GET",
            f"{base_url.rstrip('/')}/UPC/ProductOffering",
            params=params,
            headers=headers,
        )
        return cast(JsonValue, response.json())

    async def translations(self, offer_id: str) -> JsonValue:
        """Return translations from the collection's external offer-name lookup."""
        base_url = self.settings.apigw_product_base_url
        if not base_url:
            raise HTTPException(status_code=503, detail="APIGW product catalog is not configured.")
        response = await self._request(
            "GET",
            f"{base_url.rstrip('/')}/UPC/PoNameOtherLanguagesExternal/{quote(offer_id, safe='')}",
            headers=self._headers(),
        )
        return cast(JsonValue, response.json())

    def _headers(self, extra: dict[str, str] | None = None) -> dict[str, str]:
        headers = {"Accept": "application/json"}
        if self.settings.apigw_x_authorization:
            headers["X-Authorization"] = self.settings.apigw_x_authorization.get_secret_value()
        if extra:
            headers.update(extra)
        return headers

    async def _request(
        self,
        method: str,
        url: str,
        *,
        params: list[tuple[str, str]] | None = None,
        headers: dict[str, str],
    ) -> httpx.Response:
        token = await self._access_token()
        request_headers = dict(headers)
        request_headers["Authorization"] = f"Bearer {token}"
        try:
            response = await self.client.request(
                method,
                url,
                params=params,
                headers=request_headers,
                timeout=self.settings.apigw_timeout_seconds,
            )
        except httpx.TimeoutException as exc:
            raise HTTPException(status_code=504, detail="APIGW request timed out.") from exc
        except httpx.RequestError as exc:
            raise HTTPException(status_code=502, detail="APIGW could not be reached.") from exc
        if response.is_error:
            raise HTTPException(status_code=502, detail=f"APIGW returned HTTP {response.status_code}.")
        try:
            response.json()
        except ValueError as exc:
            raise HTTPException(status_code=502, detail="APIGW returned an invalid JSON response.") from exc
        return response

    async def _access_token(self) -> str:
        if self._token and time.monotonic() < self._token_expires_at:
            return self._token
        config = self.settings
        if not (config.apigw_token_url and config.apigw_client_id and config.apigw_client_secret):
            raise HTTPException(
                status_code=503,
                detail="Configure an APIGW access token or OAuth client credentials.",
            )
        async with self._token_lock:
            if self._token and time.monotonic() < self._token_expires_at:
                return self._token
            try:
                response = await self.client.post(
                    config.apigw_token_url,
                    data={"grant_type": "client_credentials"},
                    auth=(
                        config.apigw_client_id.get_secret_value(),
                        config.apigw_client_secret.get_secret_value(),
                    ),
                    timeout=config.apigw_timeout_seconds,
                )
                response.raise_for_status()
                data = response.json()
                token = data.get("access_token") if isinstance(data, dict) else None
            except httpx.TimeoutException as exc:
                raise HTTPException(status_code=504, detail="APIGW token request timed out.") from exc
            except (httpx.RequestError, httpx.HTTPStatusError) as exc:
                raise HTTPException(status_code=502, detail="APIGW authentication failed.") from exc
            except ValueError as exc:
                raise HTTPException(status_code=502, detail="APIGW returned an invalid token response.") from exc
            if not isinstance(token, str) or not token:
                raise HTTPException(status_code=502, detail="APIGW token response did not contain an access token.")
            self._token = token
            expires_in = data.get("expires_in", 300)
            lifetime = expires_in if isinstance(expires_in, (int, float)) else 300
            self._token_expires_at = time.monotonic() + max(float(lifetime) - 30, 1)
            return token

"""Read-only product catalog endpoints."""

from typing import Annotated, Any

from fastapi import APIRouter, Depends, Path, Query, Request

from app.schemas.catalog import CatalogPayload, CatalogQuery
from app.services.catalog import CatalogService

router = APIRouter(prefix="/catalog", tags=["catalog"])


def get_catalog_service(request: Request) -> CatalogService:
    """Get the request's shared APIGW client and catalog adapter."""
    return CatalogService(request.app.state.settings, request.app.state.http_client)


CatalogSvc = Annotated[CatalogService, Depends(get_catalog_service)]


@router.get("/product-offers", response_model=CatalogPayload)
async def list_product_offers(
    service: CatalogSvc,
    query: Annotated[CatalogQuery, Query()],
) -> Any:
    """Fetch offers using only query fields and headers present in the Postman request."""
    return CatalogPayload(payload=await service.product_offers(query))


@router.get("/product-offers/{offer_id}/translations", response_model=CatalogPayload)
async def get_product_offer_translations(
    offer_id: Annotated[str, Path(min_length=1, max_length=160, pattern=r"^[A-Za-z0-9._-]+$")],
    service: CatalogSvc,
) -> Any:
    """Fetch the documented external product-offer translation resource."""
    return CatalogPayload(payload=await service.translations(offer_id))

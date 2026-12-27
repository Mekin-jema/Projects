"""Request and response contracts for the read-only product catalog."""

from pydantic import BaseModel, ConfigDict, Field

type JsonValue = str | int | float | bool | None | list[JsonValue] | dict[str, JsonValue]


class CatalogQuery(BaseModel):
    """Only filters and header values present in the collection's offer request."""

    model_config = ConfigDict(extra="forbid", populate_by_name=True)

    product_specifications_type_id: str | None = Field(
        default=None, alias="productSpecifications.type.id", max_length=80
    )
    product_family_id: str | None = Field(default=None, alias="productFamily.id", max_length=80)
    product_offer_group_id: str | None = Field(default=None, alias="productOfferGroup.id", max_length=80)
    product_sub_group_id: str | None = Field(default=None, alias="productSubGroup.id", max_length=80)
    language: str | None = Field(default=None, max_length=40)
    request_id: str | None = Field(default=None, alias="requestId", max_length=120)
    po_status_id: str | None = Field(default=None, alias="poStatus.id", max_length=80)
    customer_type: str | None = Field(default=None, max_length=80)
    product_family: str | None = Field(default=None, max_length=80)
    product_offer_group: str | None = Field(default=None, max_length=80)
    package_type: str | None = Field(default=None, max_length=80)
    channel: str | None = Field(default=None, max_length=80)
    frequency: str | None = Field(default=None, max_length=80)
    service_type: str | None = Field(default=None, max_length=80)
    connection_type: str | None = Field(default=None, max_length=80)
    customer_profile_type: str | None = Field(default=None, max_length=80)
    customer_category: str | None = Field(default=None, max_length=80)
    customer_subcategory: str | None = Field(default=None, max_length=80)
    transport_type: str | None = Field(default=None, max_length=80)
    zones: str | None = Field(default=None, max_length=200)


class CatalogPayload(BaseModel):
    """Preserve the upstream shape because the collection has no response schema."""

    payload: JsonValue


class HealthRead(BaseModel):
    """Application and PostgreSQL readiness."""

    status: str
    database: str

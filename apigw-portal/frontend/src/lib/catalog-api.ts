export type JsonValue =
  | string
  | number
  | boolean
  | null
  | JsonValue[]
  | { [key: string]: JsonValue };

export type CatalogPayload = { payload: JsonValue };
export type CatalogFilters = {
  productSpecificationsTypeId?: string;
  productFamilyId?: string;
  productOfferGroupId?: string;
  productSubGroupId?: string;
};

const FILTER_QUERY_KEYS = {
  productSpecificationsTypeId: "productSpecifications.type.id",
  productFamilyId: "productFamily.id",
  productOfferGroupId: "productOfferGroup.id",
  productSubGroupId: "productSubGroup.id",
} as const;

export async function fetchProductOffers(filters: CatalogFilters): Promise<CatalogPayload> {
  const params = new URLSearchParams();
  for (const [key, queryKey] of Object.entries(FILTER_QUERY_KEYS)) {
    const value = filters[key as keyof CatalogFilters]?.trim();
    if (value) params.set(queryKey, value);
  }
  const suffix = params.size ? `?${params.toString()}` : "";
  return request(`/api/catalog/product-offers${suffix}`);
}

export async function fetchOfferTranslations(offerId: string): Promise<CatalogPayload> {
  return request(`/api/catalog/product-offers/${encodeURIComponent(offerId)}/translations`);
}

async function request(path: string): Promise<CatalogPayload> {
  const response = await fetch(path, { headers: { Accept: "application/json" } });
  const body: unknown = await response.json();
  if (!response.ok) {
    const message =
      typeof body === "object" && body !== null && "error" in body &&
      typeof body.error === "object" && body.error !== null && "message" in body.error
        ? String(body.error.message)
        : "The catalog request failed.";
    throw new Error(message);
  }
  if (
    typeof body !== "object" ||
    body === null ||
    !("payload" in body) ||
    body.payload === undefined
  ) {
    throw new Error("The catalog service returned an unexpected response.");
  }
  return body as CatalogPayload;
}

export function extractOffers(payload: JsonValue): Record<string, JsonValue>[] {
  if (Array.isArray(payload)) {
    return payload.filter(isRecord);
  }
  if (!isRecord(payload)) return [];
  const listKeys = ["productOfferings", "productOffering", "offers", "items", "content", "data"];
  for (const key of listKeys) {
    const value = payload[key];
    if (Array.isArray(value)) return value.filter(isRecord);
    if (isRecord(value)) {
      const nested = extractOffers(value);
      if (nested.length) return nested;
    }
  }
  return [];
}

export function offerField(offer: Record<string, JsonValue>, candidates: string[]): string {
  for (const key of candidates) {
    const direct = offer[key];
    if (isDisplayValue(direct)) return String(direct);
    if (isRecord(direct)) {
      const nested = direct.name ?? direct.value ?? direct.id;
      if (isDisplayValue(nested)) return String(nested);
    }
  }
  return "";
}

export function offerId(offer: Record<string, JsonValue>, index: number): string {
  return offerField(offer, ["id", "offerId", "productOfferingId", "productOfferId"]) || `row-${index}`;
}

export function getTotalCount(payload: JsonValue): number | null {
  if (!isRecord(payload)) return null;
  for (const key of ["total", "totalCount", "totalElements", "recordsTotal"]) {
    const value = payload[key];
    if (typeof value === "number" && Number.isFinite(value) && value >= 0) return value;
  }
  const nested = payload.data;
  return isRecord(nested) ? getTotalCount(nested) : null;
}

function isRecord(value: JsonValue | undefined): value is Record<string, JsonValue> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isDisplayValue(value: JsonValue | undefined): value is string | number {
  return (typeof value === "string" && value.length > 0) || typeof value === "number";
}

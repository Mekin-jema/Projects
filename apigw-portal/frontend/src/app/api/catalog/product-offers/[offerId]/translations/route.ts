import { proxyCatalogRequest } from "@/lib/catalog-proxy";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: Readonly<{ params: Promise<{ offerId: string }> }>,
) {
  const { offerId } = await context.params;
  return proxyCatalogRequest(
    `/api/v1/catalog/product-offers/${encodeURIComponent(offerId)}/translations`,
  );
}

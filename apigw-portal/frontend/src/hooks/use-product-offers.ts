"use client";

import { useQuery } from "@tanstack/react-query";
import { fetchProductOffers, type CatalogFilters } from "@/lib/catalog-api";

export function useProductOffers(filters: CatalogFilters) {
  return useQuery({
    queryKey: ["catalog", "product-offers", filters],
    queryFn: () => fetchProductOffers(filters),
    staleTime: 30_000,
  });
}

import { describe, expect, it } from "vitest";
import { extractOffers, getTotalCount, offerField } from "./catalog-api";

describe("catalog response handling", () => {
  it("reads offers from supported list response envelopes", () => {
    const offers = extractOffers({
      payload: {
        data: {
          productOfferings: [{ id: "offer-1", productFamily: { name: "GSM" } }],
          total: 14,
        },
      },
    });

    expect(offers).toEqual([{ id: "offer-1", productFamily: { name: "GSM" } }]);
  });

  it("does not turn unrelated objects into fabricated catalog rows", () => {
    expect(extractOffers({ status: "ok", message: "no records" })).toEqual([]);
  });

  it("uses only a total count explicitly returned by the gateway", () => {
    expect(getTotalCount({ items: [], totalElements: 31 })).toBe(31);
    expect(getTotalCount({ items: [] })).toBeNull();
  });

  it("reads a nested family label without requiring an upstream response schema", () => {
    expect(offerField({ productFamily: { name: "GSM" } }, ["productFamily"])).toBe("GSM");
  });
});

"use client";

import { FileJson, Languages, PackageOpen } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { fetchOfferTranslations, offerField, type JsonValue } from "@/lib/catalog-api";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const DETAILS_TABS = [
  "offerInfo",
  "eligibleOffers",
  "availability",
  "contract",
  "price",
  "specification",
  "translations",
] as const;
type DetailTab = (typeof DETAILS_TABS)[number];

export function OfferDetail({
  offer,
}: Readonly<{ offer: Record<string, JsonValue> | null }>) {
  const t = useTranslations("catalog");
  const [tab, setTab] = useState<DetailTab>("offerInfo");
  const id = offer ? offerField(offer, ["id", "offerId", "productOfferingId", "productOfferId"]) : "";
  const translationQuery = useQuery({
    queryKey: ["catalog", "translations", id],
    queryFn: () => fetchOfferTranslations(id),
    enabled: Boolean(id) && tab === "translations",
    retry: false,
  });

  if (!offer) {
    return (
      <section className="offer-detail offer-detail-empty" aria-label={t("detail.title")}>
        <div className="empty-detail-icon"><PackageOpen size={24} /></div>
        <h3>{t("detail.noSelection")}</h3>
        <p>{t("detail.selectHint")}</p>
      </section>
    );
  }

  const name = offerField(offer, ["name", "poName", "productOfferingName", "productName"]);
  const shownEntries = Object.entries(offer).filter(([key]) => {
    if (tab === "offerInfo" || tab === "translations") return tab === "offerInfo";
    const words: Record<Exclude<DetailTab, "offerInfo" | "translations">, string[]> = {
      eligibleOffers: ["eligible", "eligibility"],
      availability: ["availability", "available"],
      contract: ["contract", "term"],
      price: ["price", "amount", "currency", "charge"],
      specification: ["specification", "spec", "characteristic"],
    };
    return words[tab].some((word) => key.toLowerCase().includes(word));
  });

  return (
    <section className="offer-detail" aria-label={t("detail.title")}>
      <div className="detail-heading">
        <div>
          <span className="detail-eyebrow">{t("detail.selectedOffer")}</span>
          <h2>{name || t("offers.unnamed")}</h2>
          <p>{t("detail.family")}: <b>{offerField(offer, ["productFamily", "family", "familyName"]) || "—"}</b></p>
        </div>
        <div className="price-tile">
          <span>{t("detail.offerPrice")}</span>
          <strong>{offerField(offer, ["price", "offerPrice", "amount"]) || "—"}</strong>
          <small>{t("detail.sourceValue")}</small>
        </div>
        <Dialog>
          <DialogTrigger className="raw-response-trigger">
            <FileJson size={14} />
            {t("detail.rawResponse")}
          </DialogTrigger>
          <DialogContent className="raw-response-dialog">
            <DialogHeader>
              <DialogTitle>{t("detail.rawResponseTitle")}</DialogTitle>
              <DialogDescription>{t("detail.rawResponseDescription")}</DialogDescription>
            </DialogHeader>
            <pre className="raw-json">{JSON.stringify(offer, null, 2)}</pre>
          </DialogContent>
        </Dialog>
      </div>

      <Tabs
        className="detail-tabs-root"
        onValueChange={(value) => {
          const nextTab = DETAILS_TABS.find((candidate) => candidate === value);
          if (nextTab) setTab(nextTab);
        }}
        value={tab}
      >
        <TabsList aria-label={t("detail.tabs")} className="detail-tabs">
          {DETAILS_TABS.map((key) => (
            <TabsTrigger className="detail-tab" key={key} value={key}>
              {key === "translations" ? <Languages size={13} /> : null}
              {t(`detail.${key}`)}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent className="detail-content" value={tab}>
          {tab === "translations" ? (
            !id ? (
              <div className="detail-empty-message">{t("detail.translationNeedsId")}</div>
            ) : translationQuery.isLoading ? (
              <div className="detail-empty-message"><span className="loader" />{t("states.loading")}</div>
            ) : translationQuery.isError ? (
              <div className="detail-empty-message error-text">{translationQuery.error.message}</div>
            ) : (
              <pre className="raw-json">{JSON.stringify(translationQuery.data?.payload, null, 2)}</pre>
            )
          ) : shownEntries.length ? (
            <dl className="detail-fields">
              {shownEntries.map(([key, value]) => (
                <div className="detail-field" key={key}>
                  <dt>{formatLabel(key)}</dt>
                  <dd>{formatValue(value)}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <div className="detail-empty-message">{t("detail.noFields")}</div>
          )}
        </TabsContent>
      </Tabs>
      <div className="detail-footnote">{t("detail.responseNote")}</div>
    </section>
  );
}

function formatLabel(value: string): string {
  return value
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .replace(/^./, (letter) => letter.toUpperCase());
}

function formatValue(value: JsonValue): string {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

"use client";

import {
  Activity,
  Bell,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  ClipboardList,
  FileChartColumn,
  FileText,
  Grid2X2,
  Home,
  LayoutDashboard,
  Menu,
  Package,
  Plus,
  RefreshCw,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  UserRound,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import {
  extractOffers,
  getTotalCount,
  offerField,
  offerId,
  type CatalogFilters,
} from "@/lib/catalog-api";
import { useProductOffers } from "@/hooks/use-product-offers";
import { OfferDetail } from "./offer-detail";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PaginationBar } from "@/components/ui/pagination-bar";
import { SearchInput } from "@/components/ui/search-input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

const EMPTY_FILTERS: CatalogFilters = {};

export function CatalogDashboard() {
  const t = useTranslations("catalog");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [catalogOpen, setCatalogOpen] = useState(true);
  const [draft, setDraft] = useState({
    productSpecificationsTypeId: "",
    productFamilyId: "",
    productOfferGroupId: "",
    productSubGroupId: "",
  });
  const [filters, setFilters] = useState<CatalogFilters>(EMPTY_FILTERS);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(8);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [section, setSection] = useState<"dashboard" | "offers">("dashboard");
  const query = useProductOffers(filters);
  const offers = useMemo(
    () => (query.data ? extractOffers(query.data.payload) : []),
    [query.data],
  );
  const matchedOffers = useMemo(() => {
    const term = search.trim().toLocaleLowerCase();
    if (!term) return offers;
    return offers.filter((offer) =>
      JSON.stringify(offer).toLocaleLowerCase().includes(term),
    );
  }, [offers, search]);
  const visibleOffers = matchedOffers.slice(page * pageSize, (page + 1) * pageSize);
  const selectedOffer =
    offers.find((offer, index) => offerId(offer, index) === selectedId) ??
    visibleOffers[0] ??
    null;
  const upstreamTotal = query.data ? getTotalCount(query.data.payload) : null;
  const familyCounts = useMemo(() => {
    const counts = new Map<string, number>();
    offers.forEach((offer) => {
      const family = offerField(offer, ["productFamily", "family", "familyName"]);
      if (family) counts.set(family, (counts.get(family) ?? 0) + 1);
    });
    return Array.from(counts, ([name, count]) => ({ name, count })).slice(0, 9);
  }, [offers]);
  const statusCounts = useMemo(() => {
    const counts = new Map<string, number>();
    offers.forEach((offer) => {
      const status = offerField(offer, ["status", "poStatus", "lifecycleStatus"]);
      if (status) counts.set(status, (counts.get(status) ?? 0) + 1);
    });
    return Array.from(counts, ([name, count]) => ({ name, count })).slice(0, 8);
  }, [offers]);
  const bundleCount = useMemo(
    () => offers.filter((offer) => {
      const classification = offerField(offer, [
        "productType",
        "productOfferType",
        "offerType",
        "productCategory",
      ]);
      return classification.toLocaleLowerCase().includes("bundle");
    }).length,
    [offers],
  );
  const hasBundleMarker = offers.some((offer) =>
    ["productType", "productOfferType", "offerType", "productCategory"].some((key) => key in offer),
  );

  function applyFilters() {
    setPage(0);
    setSelectedId(null);
    setFilters({ ...draft });
    setSection("offers");
  }

  function clearFilters() {
    setDraft({
      productSpecificationsTypeId: "",
      productFamilyId: "",
      productOfferGroupId: "",
      productSubGroupId: "",
    });
    setFilters(EMPTY_FILTERS);
    setPage(0);
    setSelectedId(null);
    setSection("offers");
  }

  function showDashboard() {
    setSection("dashboard");
    setSidebarOpen(false);
  }

  function showOffers() {
    setSection("offers");
    setSidebarOpen(false);
  }

  const stats = [
    {
      label: t("stats.offerGroups"),
      value: "—",
      note: t("stats.noGroupEndpoint"),
      color: "blue",
      icon: <Grid2X2 size={17} />,
    },
    {
      label: t("stats.offers"),
      value: query.isSuccess ? (upstreamTotal ?? offers.length).toLocaleString() : "—",
      note: query.isSuccess
        ? upstreamTotal === null
          ? t("stats.loaded", { count: offers.length })
          : t("stats.fromGateway")
        : t("stats.waiting"),
      color: "green",
      icon: <Package size={17} />,
    },
    {
      label: t("stats.bundleOffers"),
      value: query.isSuccess && hasBundleMarker ? bundleCount.toLocaleString() : "—",
      note: query.isSuccess && hasBundleMarker
        ? t("stats.matchingReturned")
        : t("stats.noBundleField"),
      color: "yellow",
      icon: <Activity size={17} />,
    },
  ];

  return (
    <div className="portal-shell">
      {sidebarOpen && (
        <button
          aria-label={t("sidebar.close")}
          className="mobile-backdrop"
          onClick={() => setSidebarOpen(false)}
        />
      )}
      <aside className={`sidebar ${sidebarOpen ? "sidebar-open" : ""}`}>
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            <span />
          </span>
          <span className="brand-name">{t("brand")}</span>
          <span className="brand-locale">ኢትዮጵያ</span>
        </div>
        <nav className="side-nav" aria-label={t("sidebar.navigation")}>
          <button
            className={`nav-item ${section === "dashboard" ? "nav-active" : ""}`}
            onClick={showDashboard}
          >
            <LayoutDashboard size={17} />
            <span>{t("sidebar.dashboard")}</span>
          </button>
          <button className="nav-item" onClick={showDashboard}>
            <Home size={17} />
            <span>{t("sidebar.home")}</span>
          </button>
          <button
            aria-expanded={catalogOpen}
            className={`nav-item ${section === "offers" ? "nav-active" : ""}`}
            onClick={() => {
              setCatalogOpen((open) => !open);
              showOffers();
            }}
          >
            <Grid2X2 size={17} />
            <span>{t("sidebar.productCatalog")}</span>
            {catalogOpen ? <ChevronDown className="nav-tail" size={16} /> : <ChevronRight className="nav-tail" size={16} />}
          </button>
          {catalogOpen && (
            <div className="nav-submenu">
              <button className="nav-subitem nav-subitem-active" onClick={showOffers}>
                <span className="nav-subline" />
                {t("sidebar.productOffer")}
              </button>
              <span className="nav-subitem nav-disabled">{t("sidebar.productSpecification")}</span>
              <span className="nav-subitem nav-disabled">{t("sidebar.productFamily")}</span>
              <span className="nav-subitem nav-disabled">{t("sidebar.approval")}</span>
              <span className="nav-subitem nav-disabled">{t("sidebar.offerGroup")}</span>
            </div>
          )}
          <span className="nav-item nav-muted nav-disabled">
            <FileChartColumn size={17} />
            <span>{t("sidebar.productReference")}</span>
            <ChevronRight className="nav-tail" size={16} />
          </span>
          <span className="nav-item nav-muted nav-disabled">
            <ShieldCheck size={17} />
            <span>{t("sidebar.loginApproval")}</span>
          </span>
          <span className="nav-item nav-muted nav-disabled">
            <FileText size={17} />
            <span>{t("sidebar.auditInfo")}</span>
          </span>
          <span className="nav-item nav-muted nav-disabled">
            <Settings size={17} />
            <span>{t("sidebar.configuration")}</span>
            <ChevronRight className="nav-tail" size={16} />
          </span>
          <span className="nav-item nav-muted nav-disabled">
            <SlidersHorizontal size={17} />
            <span>{t("sidebar.provider")}</span>
            <ChevronRight className="nav-tail" size={16} />
          </span>
        </nav>
        <div className="sidebar-bottom">
          <CircleHelp size={15} />
          <span>{t("sidebar.readOnly")}</span>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <button
            aria-label={t("sidebar.open")}
            className="icon-button mobile-menu"
            onClick={() => setSidebarOpen(true)}
          >
            <Menu size={20} />
          </button>
          <h1>{section === "dashboard" ? t("dashboard.title") : t("offers.title")}</h1>
          <div className="topbar-actions">
            <button aria-label={t("header.notifications")} className="icon-button" disabled title={t("header.sampleControl")}>
              <Bell size={17} />
            </button>
            <button
              aria-label={t("header.refresh")}
              className={`icon-button ${query.isFetching ? "spinning" : ""}`}
              onClick={() => void query.refetch()}
            >
              <RefreshCw size={18} />
            </button>
            <button aria-label={t("header.user")} className="icon-button user-button" disabled title={t("header.sampleControl")}>
              <UserRound size={17} />
            </button>
          </div>
        </header>

        <div className="content-area">
          <div className="welcome-row">
            <div>
              <p className="welcome-title">{t("dashboard.greeting")}</p>
              <p className="welcome-subtitle">{t("dashboard.welcome")}</p>
            </div>
            <div className="date-range">{t("dashboard.dateRange")}</div>
          </div>

          <section aria-label={t("dashboard.summary")} className="stats-grid">
            {stats.map((stat) => (
              <article className={`stat-card stat-${stat.color}`} key={stat.label}>
                <div className="stat-top">
                  <span>{stat.label}</span>
                  <span className="stat-icon">{stat.icon}</span>
                </div>
                <strong>{stat.value}</strong>
                <small>{stat.note}</small>
              </article>
            ))}
          </section>

          {section === "dashboard" && (
            <section aria-label={t("dashboard.charts")} className="charts-grid">
              <article className="panel chart-card">
                <div className="panel-heading">
                  <div>
                    <h2>{t("charts.offersByFamily")}</h2>
                    <p>{t("charts.returnedOnly")}</p>
                  </div>
                  <button className="more-button" aria-label={t("charts.options")} disabled title={t("header.sampleControl")}>···</button>
                </div>
                {familyCounts.length ? (
                  <div className="chart-area">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={familyCounts} margin={{ top: 8, right: 12, left: -20, bottom: 10 }}>
                        <CartesianGrid stroke="#edf0ee" vertical={false} />
                        <XAxis dataKey="name" tick={{ fontSize: 10, fill: "#7b8580" }} interval={0} angle={-26} textAnchor="end" height={62} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: "#87918c" }} />
                        <Tooltip />
                        <Bar dataKey="count" fill="#13a857" radius={[4, 4, 0, 0]} maxBarSize={34} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <ChartEmpty text={query.isError ? t("states.chartError") : t("states.noFamilyData")} />
                )}
              </article>
              <article className="panel chart-card">
                <div className="panel-heading">
                  <div>
                    <h2>{t("charts.offerStatus")}</h2>
                    <p>{t("charts.returnedOnly")}</p>
                  </div>
                  <button className="more-button" aria-label={t("charts.options")} disabled title={t("header.sampleControl")}>···</button>
                </div>
                {statusCounts.length ? (
                  <div className="chart-area">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={statusCounts} margin={{ top: 8, right: 12, left: -20, bottom: 10 }}>
                        <CartesianGrid stroke="#edf0ee" vertical={false} />
                        <XAxis dataKey="name" tick={{ fontSize: 10, fill: "#7b8580" }} interval={0} angle={-18} textAnchor="end" height={50} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: "#87918c" }} />
                        <Tooltip />
                        <Bar dataKey="count" fill="#f3b800" radius={[4, 4, 0, 0]} maxBarSize={34} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <ChartEmpty text={query.isError ? t("states.chartError") : t("states.noStatusData")} />
                )}
              </article>
            </section>
          )}

          <section className="panel catalog-panel" id="offers">
            <div className="catalog-heading">
              <div>
                <div className="section-title-row">
                  <h2>{t("offers.title")}</h2>
                  <span className="live-tag"><span />{t("offers.liveTag")}</span>
                </div>
                <p>{t("offers.subtitle")}</p>
              </div>
              <div className="catalog-heading-actions">
                <Button
                  className="subtle-button"
                  onClick={() => void query.refetch()}
                  size="sm"
                  variant="outline"
                >
                  <RefreshCw size={14} className={query.isFetching ? "spinning" : ""} />
                  {t("offers.refresh")}
                </Button>
              </div>
            </div>

            <div className="filters-box">
              <FilterInput
                label={t("filters.customerType")}
                value={draft.productSpecificationsTypeId}
                onChange={(value) => setDraft({ ...draft, productSpecificationsTypeId: value })}
                placeholder={t("filters.any")}
              />
              <FilterInput
                label={t("filters.productFamily")}
                value={draft.productFamilyId}
                onChange={(value) => setDraft({ ...draft, productFamilyId: value })}
                placeholder={t("filters.any")}
              />
              <FilterInput
                label={t("filters.offerGroup")}
                value={draft.productOfferGroupId}
                onChange={(value) => setDraft({ ...draft, productOfferGroupId: value })}
                placeholder={t("filters.any")}
              />
              <FilterInput
                label={t("filters.subGroup")}
                value={draft.productSubGroupId}
                onChange={(value) => setDraft({ ...draft, productSubGroupId: value })}
                placeholder={t("filters.any")}
              />
              <div className="filter-actions">
                <Button className="clear-button" onClick={clearFilters} size="sm" variant="outline">
                  {t("filters.clear")}
                </Button>
                <Button className="apply-button" onClick={applyFilters} size="sm">
                  {t("filters.apply")}
                </Button>
              </div>
            </div>

            {query.isError && (
              <div className="error-banner" role="alert">
                <span>{query.error.message}</span>
                <button onClick={() => void query.refetch()}>{t("states.retry")}</button>
              </div>
            )}

            <div className="catalog-body">
              <div className="offer-list">
                <div className="offer-list-toolbar">
                  <span className="list-count">
                    {t("offers.allOffers")} <b>{query.isSuccess ? (upstreamTotal ?? offers.length) : "—"}</b>
                  </span>
                  <SearchInput
                    onChange={(value) => {
                      setSearch(value);
                      setPage(0);
                      setSelectedId(null);
                    }}
                    placeholder={t("offers.search")}
                    value={search}
                  />
                  <Button
                    aria-label={t("offers.noCreate")}
                    className="add-button"
                    disabled
                    size="icon"
                    title={t("offers.readOnly")}
                    variant="outline"
                  >
                    <Plus size={14} />
                  </Button>
                </div>

                {query.isLoading ? (
                  <div className="state-box"><span className="loader" />{t("states.loading")}</div>
                ) : query.isError ? (
                  <div className="state-box">{t("states.loadFailed")}</div>
                ) : visibleOffers.length === 0 ? (
                  <div className="state-box">{t("states.noOffers")}</div>
                ) : (
                  <>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>{t("table.offer")}</TableHead>
                          <TableHead>{t("table.family")}</TableHead>
                          <TableHead>{t("table.status")}</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {visibleOffers.map((offer) => {
                          const originalIndex = offers.indexOf(offer);
                          const id = offerId(offer, originalIndex);
                          const name = offerField(offer, ["name", "poName", "productOfferingName", "productName"]);
                          const family = offerField(offer, ["productFamily", "family", "familyName"]);
                          const status = offerField(offer, ["status", "poStatus", "lifecycleStatus"]);
                          const rowSelected =
                            id === (selectedId ?? offerId(visibleOffers[0], offers.indexOf(visibleOffers[0])));
                          return (
                            <TableRow
                              aria-selected={rowSelected}
                              className={rowSelected ? "ui-table-row-selected" : undefined}
                              key={`${id}-${originalIndex}`}
                              onClick={() => setSelectedId(id)}
                              onKeyDown={(event) => {
                                if (event.key === "Enter" || event.key === " ") {
                                  event.preventDefault();
                                  setSelectedId(id);
                                }
                              }}
                              tabIndex={0}
                            >
                              <TableCell className="offer-name-cell">
                                {name || t("offers.unnamed")}
                              </TableCell>
                              <TableCell>{family || t("offers.familyUnavailable")}</TableCell>
                              <TableCell>
                                {status ? (
                                  <span
                                    className={`status-chip ${status.toLowerCase() === "active" ? "status-active" : "status-neutral"}`}
                                  >
                                    {status}
                                  </span>
                                ) : (
                                  "—"
                                )}
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                    <div className="table-pagination-row">
                      <label className="page-size-control">
                        <span>{t("offers.rowsPerPage")}</span>
                        <Select
                          onValueChange={(value) => {
                            setPageSize(Number(value));
                            setPage(0);
                            setSelectedId(null);
                          }}
                          value={String(pageSize)}
                        >
                          <SelectTrigger
                            aria-label={t("offers.rowsPerPage")}
                            className="page-size-select"
                          >
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {[8, 16, 32].map((size) => (
                              <SelectItem key={size} value={String(size)}>
                                {size}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </label>
                      <PaginationBar
                        label={t("offers.pagination")}
                        nextLabel={t("offers.next")}
                        onPage={(nextPage) => {
                          setPage(nextPage);
                          setSelectedId(null);
                        }}
                        page={page}
                        pageSize={pageSize}
                        previousLabel={t("offers.previous")}
                        rangeLabel={t("offers.pageRange", {
                          start: page * pageSize + 1,
                          end: Math.min(matchedOffers.length, (page + 1) * pageSize),
                          total: matchedOffers.length,
                        })}
                        total={matchedOffers.length}
                      />
                    </div>
                  </>
                )}
              </div>

              <OfferDetail offer={selectedOffer} />
            </div>
          </section>
          <footer className="page-footer">
            <span>{t("footer.disclaimer")}</span>
            <span>{t("footer.source")}</span>
          </footer>
        </div>
      </main>
    </div>
  );
}

function FilterInput({
  label,
  value,
  placeholder,
  onChange,
}: Readonly<{
  label: string;
  value: string;
  placeholder: string;
  onChange: (value: string) => void;
}>) {
  return (
    <label className="filter-field">
      <span>{label}</span>
      <Input
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        value={value}
      />
    </label>
  );
}

function ChartEmpty({ text }: Readonly<{ text: string }>) {
  return (
    <div className="chart-empty">
      <div className="empty-chart-icon"><ClipboardList size={23} /></div>
      <span>{text}</span>
    </div>
  );
}

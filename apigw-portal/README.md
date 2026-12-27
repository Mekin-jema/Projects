# Safaricom APIGW Catalog Portal

A focused catalog dashboard built with the technology stack used by AgenticOS:
FastAPI, Pydantic, async SQLAlchemy, PostgreSQL, Next.js, React, TypeScript,
Tailwind CSS, and Docker Compose.

This project is separate from `agenticos-main`. It provides a dashboard and a
product-offer catalog view based on the supplied APIGW collection and recording.
The dashboard uses live APIGW data when configured. It does not invent missing
upstream update or delete operations.

## What is included

- Product-offer search using the documented `GET /UPC/ProductOffering` request.
- Product-offer translation lookup using the documented
  `GET /UPC/PoNameOtherLanguagesExternal/{id}` request.
- A Safaricom-green responsive dashboard, filterable offer table, and offer
  detail panel.
- OAuth client-credentials support for APIGW, with secrets kept in backend
  environment variables.
- PostgreSQL-backed service health checks. No unspecified telecom records are
  persisted by this MVP.

The Postman collection does not define a product-offer-group count endpoint or
an authoritative response schema for product-offer queries. The dashboard
shows those metrics as unavailable unless the upstream response contains enough
data to calculate them; it does not display fabricated counts.

PostgreSQL is configured and checked by the API readiness endpoint. This
catalog-only MVP does not store gateway responses or customer data.

## Run with Docker Compose

1. Copy `.env.example` to `.env`.
2. Set `APIGW_PRODUCT_BASE_URL` and either `APIGW_ACCESS_TOKEN` or the token URL
   and client credentials. Keep credentials out of source control.
3. Start the services:

   ```powershell
   docker compose up --build
   ```

4. Open <http://localhost:3000>. The API health endpoint is
   <http://localhost:8000/api/v1/health>.

Stop with `docker compose down`; add `-v` only when you intend to delete the
PostgreSQL volume. Rebuild with `docker compose build --no-cache`.

## Local development

Start PostgreSQL, then:

```powershell
cd backend
uv sync
uv run uvicorn app.main:app --reload
```

In another terminal:

```powershell
cd frontend
bun install
bun run dev
```

Set `BACKEND_URL=http://localhost:8000` in the frontend environment if needed.

## Tests

```powershell
docker build --target test -t apigw-portal-api-test -f backend/Dockerfile backend
docker run --rm apigw-portal-api-test
```

```powershell
docker build --target test -t apigw-portal-frontend-test -f frontend/Dockerfile frontend
docker run --rm apigw-portal-frontend-test
```

Both test images install dependencies inside Docker. Backend tests mock APIGW
and verify request parameters, token handling, error mapping, and health
behavior; they do not call Safaricom systems. Frontend tests run the TypeScript
check, unit tests, and ESLint without adding dependencies to the host project.
End-to-end validation against APIGW requires an authorized environment and
credentials.

## API boundary

The portal exposes only the read-only catalog operations in this MVP. The
collection's order, payment, subscriber, and ticket POST operations are outside
the selected catalog scope. The collection does not specify upstream PUT,
PATCH, or DELETE contracts, so none are synthesized. This MVP has no
app-owned mutable business entity and therefore adds no local CRUD endpoints.

The backend exposes these endpoints:

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/api/v1/health` | Check API and PostgreSQL readiness |
| `GET` | `/api/v1/catalog/product-offers` | Fetch the upstream `UPC/ProductOffering` resource |
| `GET` | `/api/v1/catalog/product-offers/{offer_id}/translations` | Fetch documented external offer-name translations |

Offer filters use the Postman query names `productSpecifications.type.id`,
`productFamily.id`, `productOfferGroup.id`, `productSubGroup.id`, `language`,
`requestId`, and `poStatus.id`. Product-offer request header fields documented
in the collection can also be supplied as snake-case query values; the adapter
maps them back to their documented upstream header names. The API preserves
the upstream JSON payload because the collection has no stable example schema.

The browser reaches the FastAPI service through same-origin Next.js API routes.
APIGW credentials are server-side only. Deployment-specific user sign-in is
not defined in the supplied materials; put the portal behind the organization's
approved SSO/reverse-proxy boundary before exposing it beyond a trusted
development network.

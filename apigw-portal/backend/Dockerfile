
# ==========================================
# Stage 1: Builder
# Build from repository root:
# docker build -f backend/Dockerfile .
# ==========================================
FROM python:3.12-slim AS builder

ENV PYTHONUNBUFFERED=1
ENV PYTHONDONTWRITEBYTECODE=1

WORKDIR /app

# Install uv
COPY --from=ghcr.io/astral-sh/uv:latest /uv /bin/uv

ENV UV_COMPILE_BYTECODE=1
ENV UV_LINK_MODE=copy

# Copy dependency files first for better caching
COPY backend/pyproject.toml backend/uv.lock ./

# Install production dependencies
RUN --mount=type=cache,target=/root/.cache/uv \
    uv sync --frozen --no-install-project --no-dev --system-certs

# Copy application source
COPY backend/app ./app

# Install the project
RUN --mount=type=cache,target=/root/.cache/uv \
    uv sync --frozen --no-dev --system-certs


# ==========================================
# Stage 2: Testing
# ==========================================
FROM builder AS test

COPY backend/tests ./tests

CMD ["/app/.venv/bin/pytest", "-q"]


# ==========================================
# Stage 3: Production
# ==========================================
FROM python:3.12-slim AS production

ENV PYTHONUNBUFFERED=1
ENV PYTHONDONTWRITEBYTECODE=1

WORKDIR /app

# Runtime certificates
RUN apt-get update && \
    apt-get install -y --no-install-recommends ca-certificates && \
    apt-get clean && \
    rm -rf /var/lib/apt/lists/*

# Copy virtual environment and application
COPY --from=builder /app/.venv /app/.venv
COPY --from=builder /app/app /app/app

ENV PATH="/app/.venv/bin:$PATH"

# Create non-root user
RUN useradd --system --uid 10001 portal && \
    chown -R portal:portal /app

USER portal

EXPOSE 8000

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]

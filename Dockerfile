# Multi-stage production Dockerfile: Vue 3 SPA (Node 22) + Pure Rust Backend (Loco-style + Axum 0.8)
FROM node:22-slim AS frontend-builder
WORKDIR /app
COPY package.json bun.lock* ./
RUN npm install --no-audit --no-fund
COPY index.html vite.config.ts tsconfig.json ./
COPY frontend ./frontend
COPY engine ./engine
COPY public ./public
COPY favicon.ico ./

# Pass Vite Firebase client config at build time (no hardcoded keys in image layers)
ARG VITE_FIREBASE_API_KEY=""
ARG VITE_FIREBASE_PROJECT_ID=""
ARG VITE_FIREBASE_APP_ID=""
ARG VITE_FIREBASE_AUTH_DOMAIN=""
ARG VITE_FIREBASE_STORAGE_BUCKET=""
ARG VITE_FIRESTORE_DATABASE_ID=""
ARG VITE_FIREBASE_MESSAGING_SENDER_ID=""

RUN npx vite build

FROM rust:1.85-slim AS rust-builder
WORKDIR /app/backend
RUN apt-get update && apt-get install -y --no-install-recommends pkg-config libssl-dev ca-certificates && rm -rf /var/lib/apt/lists/*
COPY backend ./
RUN cargo build --release --bin haviland-backend

FROM debian:bookworm-slim AS runtime
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates libssl3 && rm -rf /var/lib/apt/lists/*
COPY --from=frontend-builder /app/dist ./dist
COPY --from=rust-builder /app/backend/target/release/haviland-backend ./haviland-backend
COPY --from=rust-builder /app/backend/config ./config

ENV RUST_ENV=production
ENV SERVE_STATIC_DIR=/app/dist
ENV BIND_HOST=0.0.0.0
ENV PORT=8080
EXPOSE 8080

CMD ["/app/haviland-backend", "start"]

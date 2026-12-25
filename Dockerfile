# Multi-stage production Dockerfile for Cloud Run (rentals-danang)
# Stage 1: Build Vite React frontend into /app/dist
FROM node:22-slim AS frontend-builder
WORKDIR /app
COPY package.json package-lock.json* bun.lock* ./
RUN npm install --no-audit --no-fund
COPY index.html vite.config.ts tsconfig.json ./
COPY src ./src
COPY public ./public
COPY favicon.ico ./
RUN npx vite build

# Stage 2: Compile single pure Rust (Axum + Tokio) backend binary
FROM rust:1-slim-bookworm AS rust-builder
WORKDIR /usr/src/le-am-backend
COPY backend-rust/Cargo.toml ./Cargo.toml
COPY backend-rust/src ./src
RUN cargo build --release && strip target/release/le-am-backend

# Stage 3: Minimal production runtime (~35 MB, zero Node.js required)
FROM debian:bookworm-slim AS runtime
RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY --from=rust-builder /usr/src/le-am-backend/target/release/le-am-backend /app/le-am-backend
COPY --from=frontend-builder /app/dist /app/dist
COPY firebase-applet-config.json /app/firebase-applet-config.json

ENV SERVE_STATIC_DIR=/app/dist
ENV BIND_HOST=0.0.0.0
ENV PORT=8080
EXPOSE 8080

CMD ["/app/le-am-backend"]

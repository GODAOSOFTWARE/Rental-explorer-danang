#!/bin/sh
set -e

export PATH="$HOME/.cargo/bin:$PATH"
TARGET_DIR="${CARGO_TARGET_DIR:-/tmp/le-am-rust-target}"
LOCAL_BIN="backend-rust/bin/le-am-backend"
TMP_BIN="$TARGET_DIR/release/le-am-backend"

if [ -x "$LOCAL_BIN" ]; then
  BIN="$LOCAL_BIN"
elif [ -x "$TMP_BIN" ]; then
  BIN="$TMP_BIN"
elif command -v cargo >/dev/null 2>&1; then
  CARGO_TARGET_DIR="$TARGET_DIR" cargo build --release --manifest-path backend-rust/Cargo.toml
  BIN="$TMP_BIN"
else
  echo "ERROR: Compiled Rust binary not found at $LOCAL_BIN or $TMP_BIN, and cargo is not installed in this runtime image." >&2
  echo "Use the repository Dockerfile for Cloud Run deployment so the Rust backend is compiled during build." >&2
  exit 1
fi

export SERVE_STATIC_DIR="${SERVE_STATIC_DIR:-dist}"
export BIND_HOST="${BIND_HOST:-0.0.0.0}"
export PORT="${PORT:-3000}"

exec "$BIN"

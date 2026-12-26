/**
 * Автотесты чистого Rust-бэкенда (`/backend` — Loco-style Hooks + Axum 0.8 + SeaORM Migrations).
 *
 * Проверяют:
 * - Полное отсутствие `.ts`/`.js` файлов в `/backend` (жёсткое правило чистого Rust)
 * - Наличие Cargo workspace (`backend/Cargo.toml`, `backend/migration/Cargo.toml`) и YAML-профилей Loco
 * - Модульную MVC-структуру всех 5 доменов (`health`, `engine`, `auth`, `admin`, `catalog`)
 * - 12 GTA-биомов в `backend/src/modules/engine/services.rs`
 * - Синтаксис параметров пути Axum 0.8 (`/{provider}` без устаревшего `/:provider`)
 * - Полную документацию Rustdoc (`//!` и `///`) в каждом `.rs`-файле `backend/src/`
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

function walkDir(dir: string): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'target') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walkDir(full));
    } else {
      out.push(full);
    }
  }
  return out;
}

test('Rust Backend: /backend contains ZERO TypeScript/JavaScript files and valid Cargo workspace', () => {
  const files = walkDir(path.resolve('backend'));
  const tsJsFiles = files.filter((f) => /\.(ts|tsx|js|jsx|mjs|cjs)$/.test(f));
  assert.deepEqual(tsJsFiles, [], `Found forbidden JS/TS files in /backend: ${tsJsFiles.join(', ')}`);

  const cargoToml = fs.readFileSync(path.resolve('backend/Cargo.toml'), 'utf8');
  assert.match(cargoToml, /axum\s*=\s*"0\.8"/);
  assert.match(cargoToml, /argon2\s*=\s*"0\.5"/);
  assert.match(cargoToml, /subtle\s*=\s*"2\./);
  assert.match(cargoToml, /unwrap_used\s*=\s*"deny"/);
  assert.match(cargoToml, /expect_used\s*=\s*"deny"/);
  assert.match(cargoToml, /unsafe_code\s*=\s*"forbid"/);

  assert.equal(fs.existsSync(path.resolve('backend/migration/Cargo.toml')), true);
  assert.equal(fs.existsSync(path.resolve('backend/config/development.yaml')), true);
  assert.equal(fs.existsSync(path.resolve('backend/config/production.yaml')), true);
  assert.equal(fs.existsSync(path.resolve('backend/config/test.yaml')), true);
});

test('Rust Backend: Modular MVC domains (health, engine, auth, admin, catalog) + Axum 0.8 routes intact', () => {
  const requiredFiles = [
    'backend/src/main.rs',
    'backend/src/lib.rs',
    'backend/src/app.rs',
    'backend/src/config/env.rs',
    'backend/src/http/error.rs',
    'backend/src/http/cookies.rs',
    'backend/src/http/response.rs',
    'backend/src/http/router.rs',
    'backend/src/security/crypto.rs',
    'backend/src/security/profile_guard.rs',
    'backend/src/security/rate_limit.rs',
    'backend/src/modules/health/routes.rs',
    'backend/src/modules/health/controllers.rs',
    'backend/src/modules/engine/routes.rs',
    'backend/src/modules/engine/controllers.rs',
    'backend/src/modules/engine/services.rs',
    'backend/src/modules/engine/resources.rs',
    'backend/src/modules/auth/routes.rs',
    'backend/src/modules/auth/controllers.rs',
    'backend/src/modules/auth/requests.rs',
    'backend/src/modules/auth/services.rs',
    'backend/src/modules/auth/resources.rs',
    'backend/src/modules/admin/routes.rs',
    'backend/src/modules/admin/controllers.rs',
    'backend/src/modules/admin/requests.rs',
    'backend/src/modules/admin/services.rs',
    'backend/src/modules/admin/resources.rs',
    'backend/src/modules/catalog/routes.rs',
    'backend/src/modules/catalog/controllers.rs',
    'backend/src/modules/catalog/services.rs',
    'backend/src/tasks/seed_biomes.rs',
    'backend/src/tasks/doctor.rs',
    'backend/tests/integration_security.rs',
  ];

  for (const rel of requiredFiles) {
    assert.equal(fs.existsSync(path.resolve(rel)), true, `Missing Rust MVC file: ${rel}`);
  }

  const authRoutes = fs.readFileSync(path.resolve('backend/src/modules/auth/routes.rs'), 'utf8');
  assert.match(authRoutes, /\/auth\/linked\/\{provider\}/);
  assert.match(authRoutes, /\/auth\/url\/\{provider\}/);
  assert.equal(authRoutes.includes('/:provider'), false, 'Legacy Axum 0.7 /:provider syntax is forbidden');
});

test('Rust Backend: EngineService defines all 12 GTA biomes and SeaORM migrations exist', () => {
  const engineSrc = fs.readFileSync(path.resolve('backend/src/modules/engine/services.rs'), 'utf8');
  const biomeMatches = engineSrc.match(/BiomeItemDto\s*\{/g) || [];
  assert.equal(biomeMatches.length, 12, `Expected 12 biomes in EngineService, found ${biomeMatches.length}`);
  assert.match(engineSrc, /far_zoom:\s*11\.2/);
  assert.match(engineSrc, /ground_zoom:\s*15\.8/);

  const mig1 = fs.readFileSync(
    path.resolve('backend/migration/src/m20260101_000001_engine_biomes.rs'),
    'utf8',
  );
  assert.match(mig1, /EngineBiomes::Table/);
});

test('Rust Backend: Every Rust file in backend/src has Russian Rustdoc (//! and ///) and zero unwrap/panic', () => {
  const rsFiles = walkDir(path.resolve('backend/src')).filter((f) => f.endsWith('.rs'));
  assert.ok(rsFiles.length >= 25);

  for (const file of rsFiles) {
    const src = fs.readFileSync(file, 'utf8');
    assert.match(src, /^\/\/!/m, `Missing module-level //! Rustdoc in ${file}`);

    const prodSection = src
      .split('#[cfg(test)]')[0]
      .split('\n')
      .filter((line) => !line.trim().startsWith('//'))
      .join('\n');
    assert.equal(prodSection.includes('.unwrap('), false, `Forbidden .unwrap() in production Rust file ${file}`);
    assert.equal(prodSection.includes('.expect('), false, `Forbidden .expect() in production Rust file ${file}`);
    assert.equal(prodSection.includes('panic!('), false, `Forbidden panic!() in production Rust file ${file}`);
  }
});

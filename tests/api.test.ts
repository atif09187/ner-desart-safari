import assert from 'node:assert/strict';
import { test } from 'node:test';
import { once } from 'node:events';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import express from 'express';

// No production project or credentials may be contacted by these integration tests.
for (const key of Object.keys(process.env)) if (key.startsWith('FIREBASE_') || key.startsWith('VITE_FIREBASE_') || key === 'VERCEL' || key === 'ADMIN_PASSCODE') delete process.env[key];

test('production API returns JSON 503 rather than fake bookings without Firestore', async () => {
  process.env.NODE_ENV = 'production';
  process.env.ALLOW_LOCAL_JSON_STORE = 'true'; // must be ignored in production
  const { createApp } = await import('../server.ts');
  const app = await createApp({ serverless: true });
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const origin = 'http://127.0.0.1:' + (server.address() as { port: number }).port;
  try {
    for (const [route, method] of [['/api/health','GET'], ['/api/bookings','POST'], ['/api/scratch/reveal','POST'], ['/api/scratch/state','GET'], ['/api/admin/bookings','GET']]) {
      const response = await fetch(origin + route, { method, ...(method === 'POST' ? { body: '{}', headers: { 'Content-Type': 'application/json' } } : {}) });
      assert.equal(response.status, 503, route);
      assert.match(response.headers.get('content-type') || '', /application\/json/);
      const json = await response.json();
      assert.ok(json.error || json.ok === false);
      assert.equal(json.booking, undefined);
    }
    const robots = await fetch(origin + '/robots.txt');
    assert.equal(robots.status, 200, 'SEO endpoints stay online during DB downtime');
  } finally { await new Promise<void>(resolve => server.close(() => resolve())); }
});

test('development-only booking persists and a repeated request has one receipt', async () => {
  process.env.NODE_ENV = 'test';
  process.env.ALLOW_LOCAL_JSON_STORE = 'true';
  const { registerOfferApiRoutes } = await import('../src/server/offers-service.ts');
  const cwd = process.cwd();
  const dataDir = path.join(cwd, '.data');
  // Refuse to touch an existing local store.
  if (fs.existsSync(dataDir)) throw new Error('Run integration tests in a clean checkout without .data');
  const app = express(); app.use(express.json()); registerOfferApiRoutes(app);
  const server = app.listen(0, '127.0.0.1'); await once(server, 'listening');
  const origin = 'http://127.0.0.1:' + (server.address() as { port: number }).port;
  const payload = { packageId: 'pkg-evening-safari', travelDate: '2099-01-01', adults: 2, smallChildren: 0, customerName: 'Integration Test', customerPhone: '+971500000000', customerEmail: 'test@example.com', pickupLocation: 'Test Location', visitorKey: 'v_test_booking_abcdef', clientRequestId: 'bk_test_abcdef' };
  const post = (body: object) => fetch(origin + '/api/bookings', { method: 'POST', body: JSON.stringify(body), headers: { 'Content-Type': 'application/json' } });
  try {
    const first = await post(payload);
    const result = await first.json();
    assert.equal(first.status, 201, JSON.stringify(result));
    assert.ok(result.booking.bookingReference);
    const repeat = await post(payload);
    const second = await repeat.json();
    assert.equal(repeat.status, 201, JSON.stringify(second));
    assert.equal(second.booking.bookingReference, result.booking.bookingReference);
    assert.equal(second.deduplicated, true);
    const unrelated = await post({ ...payload, visitorKey: 'v_another_test_abcdef' });
    assert.equal(unrelated.status, 400);
    const invalid = await post({ ...payload, travelDate: '2020-02-30', clientRequestId: 'bad-date' });
    assert.equal(invalid.status, 400);
    const unauth = await fetch(origin + '/api/admin/bookings');
    assert.equal(unauth.status, 401);
    const saved = JSON.parse(fs.readFileSync(path.join(dataDir, 'offers-store.json'), 'utf8'));
    assert.equal(saved.bookings.length, 1);
    assert.equal(saved.paymentRecords.length, 1);
  } finally {
    await new Promise<void>(resolve => server.close(() => resolve()));
    fs.rmSync(dataDir, { recursive: true, force: true });
  }
});

test('Vercel entry responds with JSON during database downtime', async () => {
  process.env.NODE_ENV = 'production';
  const { default: handler } = await import('../src/server/vercel-entry.ts');
  const app = express();
  app.use((req, res) => { void handler(req, res); });
  const server = app.listen(0, '127.0.0.1'); await once(server, 'listening');
  const origin = 'http://127.0.0.1:' + (server.address() as { port: number }).port;
  try {
    const health = await fetch(origin + '/api/health');
    assert.equal(health.status, 503);
    assert.equal((await health.json()).firestoreReady, false);
    const booking = await fetch(origin + '/api/bookings', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
    assert.equal(booking.status, 503);
    assert.equal((await booking.json()).code, 'database_unavailable');
    const scratch = await fetch(origin + '/api/scratch/reveal', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
    assert.equal(scratch.status, 503);
    assert.match(scratch.headers.get('content-type') || '', /application\/json/);
    const sitemap = await fetch(origin + '/sitemap.xml');
    assert.equal(sitemap.status, 200);
    assert.match(await sitemap.text(), /<urlset/);
  } finally { await new Promise<void>(resolve => server.close(() => resolve())); }
});

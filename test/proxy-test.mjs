#!/usr/bin/env node
/* Cloudflare Pages Functions proxy-sinin lokal yoxlaması (Node fetch ilə) */
import { pathToFileURL } from 'node:url';
import path from 'node:path';

const API_LOCAL = process.env.API_LOCAL || 'http://127.0.0.1:3000';
const FN = path.resolve('functions/api/[[path]].js');
const { onRequest } = await import(pathToFileURL(FN).href);

let pass = 0, fail = 0;
const check = (n, c, x) => { if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.log('  ✗ ' + n + (x ? ' → ' + x : '')); } };

function ctx(urlPath, init, env) {
  return {
    request: new Request('https://tamsiqnal.pages.dev' + urlPath, init),
    env: env || { API_ORIGIN: API_LOCAL },
    params: { path: urlPath }
  };
}

console.log('\n=== Pages Function proxy testi ===\n');

// 1) API_ORIGIN yoxdursa aydın xəta
const noEnv = await onRequest(ctx('/api/health', {}, {}));
const noEnvBody = await noEnv.json();
check('API_ORIGIN olmadan 500 + izah', noEnv.status === 500 && noEnvBody.error === 'API_ORIGIN_NOT_CONFIGURED', noEnvBody);

// 2) GET /api/health
const health = await onRequest(ctx('/api/health'));
const healthBody = await health.json();
check('GET /api/health → 200', health.status === 200, health.status);
check('JSON olduğu kimi ötürülür', healthBody.ok === true && typeof healthBody.rooms === 'number', healthBody);
check('content-type qorunur', (health.headers.get('content-type') || '').includes('application/json'));

// 3) POST /api/admin/login (body ötürülməsi)
const login = await onRequest(ctx('/api/admin/login', {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ password: process.env.ADMIN_PASSWORD || 'siqnal2026' })
}));
const loginBody = await login.json();
check('POST body upstream-a çatır (admin girişi)', login.status === 200 && !!loginBody.token, loginBody);
const token = loginBody.token;

// 4) POST /api/admin/rooms (token başlığı ilə)
const room = await onRequest(ctx('/api/admin/rooms', {
  method: 'POST',
  headers: { 'content-type': 'application/json', 'x-admin-token': token },
  body: JSON.stringify({ teamName: 'Proxy Test' })
}));
const roomBody = await room.json();
check('admin başlığı (x-admin-token) ötürülür', room.status === 200 && !!roomBody.room.code, roomBody);
const code = roomBody.room.code;

// 5) 404 səhvi olduğu kimi qayıdır
const missing = await onRequest(ctx('/api/state?room=000000&role=screen'));
check('upstream 404 statusu qorunur', missing.status === 404, missing.status);

// 6) SSE axını stream kimi ötürülür (buffering yoxdur)
const sse = await onRequest(ctx('/api/stream?room=' + code + '&role=screen'));
check('SSE → 200', sse.status === 200, sse.status);
check('SSE content-type qorunur', (sse.headers.get('content-type') || '').includes('text/event-stream'), sse.headers.get('content-type'));
check('SSE cache-control no-transform', (sse.headers.get('cache-control') || '').includes('no-transform'));

const reader = sse.body.getReader();
const { value } = await reader.read();
const firstChunk = value ? new TextDecoder().decode(value) : '';
check('SSE ilk chunk gəlir (event: state)', firstChunk.includes('event: state'), firstChunk.slice(0, 80));
await reader.cancel();

// 7) OPTIONS (CORS preflight) upstream tərəfindən idarə olunur
const opt = await onRequest(ctx('/api/action', { method: 'OPTIONS' }));
check('OPTIONS → 204/200', opt.status === 204 || opt.status === 200, opt.status);

// təmizlik
await onRequest(ctx('/api/admin/room?code=' + code, { method: 'DELETE', headers: { 'x-admin-token': token } }));

console.log('\n─────────────────────────────');
console.log(' Proxy testi: ' + pass + ' keçdi, ' + fail + ' uğursuz');
console.log('─────────────────────────────\n');
process.exit(fail ? 1 : 0);

/**
 * TAM SİQNAL — Cloudflare Workers girişi
 * ------------------------------------------------------------
 * Statik fayllar: Workers Static Assets (public/)
 * API: bu fayl + Durable Objects (otaq başına bir DO)
 * Real vaxt: WebSocket (hibernation) → gecikmə ~0
 * Baza: Durable Object yaddaşı (SQLite) → ayrı host/disk lazım deyil
 */
import { RoomDO } from './room.js';
import { RegistryDO } from './registry.js';
import { signToken, verifyToken } from './auth.js';
import qr from '../lib/qr/index.js';

export { RoomDO, RegistryDO };

const DEFAULT_PASSWORD = 'siqnal2026';

const json = (status, obj, extra) =>
  new Response(JSON.stringify(obj), {
    status,
    headers: Object.assign(
      { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
      extra || {}
    )
  });

const passwordOf = (env) => env.ADMIN_PASSWORD || DEFAULT_PASSWORD;
const secretOf = (env) => env.ADMIN_SECRET || passwordOf(env);

const roomStub = (env, code) => env.ROOM.get(env.ROOM.idFromName('room:' + String(code).trim()));
const regStub = (env) => env.REGISTRY.get(env.REGISTRY.idFromName('registry'));

async function readJSON(request) {
  try {
    const text = await request.text();
    if (!text) return {};
    return JSON.parse(text);
  } catch (e) {
    return null;
  }
}

async function adminOk(env, request, url) {
  const token = request.headers.get('x-admin-token') || url.searchParams.get('admin');
  return verifyToken(secretOf(env), token);
}

/* Daxili sorğu — DO ilə danışmaq üçün */
const internal = (stub, path, init) => stub.fetch(new Request('https://do.internal' + path, init));

async function doCall(stub, path, init) {
  const res = await internal(stub, path, init);
  let data = null;
  try {
    data = await res.clone().json();
  } catch (e) {
    data = null;
  }
  return { status: res.status, data };
}

const postJSON = (body) => ({
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body || {})
});

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;
    const method = request.method.toUpperCase();

    if (!path.startsWith('/api/')) {
      return env.ASSETS.fetch(request);
    }

    if (method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: {
          'access-control-allow-origin': '*',
          'access-control-allow-headers': 'content-type,x-admin-token',
          'access-control-allow-methods': 'GET,POST,DELETE,OPTIONS'
        }
      });
    }

    try {
      /* ---------- sağlamlıq ---------- */
      if (path === '/api/health') {
        const reg = await doCall(regStub(env), '/count');
        return json(200, {
          ok: true,
          runtime: 'cloudflare-workers',
          transport: 'ws',
          rooms: (reg.data && reg.data.count) || 0,
          serverNow: Date.now()
        });
      }

      /* ---------- QR ---------- */
      if (path === '/api/qr') {
        const text = url.searchParams.get('text') || 'https://example.com';
        try {
          const svg = qr.toSVG(text, { width: 300, dark: '#00315d', light: '#ffffff', margin: 2 });
          return new Response(svg, {
            status: 200,
            headers: { 'content-type': 'image/svg+xml', 'cache-control': 'public, max-age=3600' }
          });
        } catch (e) {
          return new Response('QR error', { status: 400 });
        }
      }

      /* ---------- real vaxt (WebSocket) ---------- */
      if (path === '/api/ws') {
        const role = url.searchParams.get('role') || 'screen';
        const code = url.searchParams.get('room');
        if (!code) return json(400, { ok: false, error: 'ROOM_REQUIRED' });
        if (role === 'admin' && !(await adminOk(env, request, url))) {
          return json(401, { ok: false, error: 'UNAUTHORIZED' });
        }
        // Upgrade başlığı saxlanılır, yol DO daxili formatına çevrilir
        const doUrl = new URL(request.url);
        doUrl.pathname = '/ws';
        doUrl.protocol = 'https:';
        const doReq = new Request(doUrl.toString(), request);
        return roomStub(env, code).fetch(doReq);
      }

      /* ---------- otaq məlumatı (qeydiyyat) ---------- */
      if (path === '/api/room' && method === 'GET') {
        const code = url.searchParams.get('code');
        if (!code) return json(400, { ok: false, error: 'ROOM_REQUIRED' });
        return json(...resParts(await doCall(roomStub(env, code), '/info')));
      }

      /* ---------- qeydiyyat ---------- */
      if (path === '/api/register' && method === 'POST') {
        const body = await readJSON(request);
        if (!body) return json(400, { ok: false, error: 'BAD_JSON' });
        const code = String(body.roomCode || '').trim();
        if (!code) return json(400, { ok: false, error: 'ROOM_REQUIRED' });
        return json(...resParts(await doCall(roomStub(env, code), '/register', postJSON(body))));
      }

      /* ---------- state (polling fallback) ---------- */
      if (path === '/api/state' && method === 'GET') {
        const code = url.searchParams.get('room');
        if (!code) return json(400, { ok: false, error: 'ROOM_REQUIRED' });
        const role = url.searchParams.get('role') || 'screen';
        if (role === 'admin' && !(await adminOk(env, request, url))) {
          return json(401, { ok: false, error: 'UNAUTHORIZED' });
        }
        const q = new URLSearchParams({ role, token: url.searchParams.get('token') || '' });
        return json(...resParts(await doCall(roomStub(env, code), '/state?' + q.toString())));
      }

      /* ---------- SSE (Workers-də yoxdur — WS istifadə olunur) ---------- */
      if (path === '/api/stream') {
        return json(501, {
          ok: false,
          error: 'SSE_NOT_SUPPORTED',
          hint: '/api/ws (WebSocket) istifadə edin — klient avtomatik keçid edir'
        });
      }

      /* ---------- oyunçu hərəkəti ---------- */
      if (path === '/api/action' && method === 'POST') {
        const body = await readJSON(request);
        if (!body) return json(400, { ok: false, error: 'BAD_JSON' });
        const code = String(body.room || '').trim();
        if (!code) return json(400, { ok: false, error: 'ROOM_REQUIRED' });
        return json(...resParts(await doCall(roomStub(env, code), '/action', postJSON(body))));
      }

      /* ---------- admin ---------- */
      if (path === '/api/admin/login' && method === 'POST') {
        const body = await readJSON(request);
        if (!body) return json(400, { ok: false, error: 'BAD_JSON' });
        if (String(body.password || '') !== passwordOf(env)) {
          return json(401, { ok: false, error: 'WRONG_PASSWORD' });
        }
        return json(200, { ok: true, token: await signToken(secretOf(env)) });
      }

      if (path === '/api/admin/rooms' && method === 'GET') {
        if (!(await adminOk(env, request, url))) return json(401, { ok: false, error: 'UNAUTHORIZED' });
        const reg = await doCall(regStub(env), '/list');
        const codes = (reg.data && reg.data.codes) || [];
        const metas = await Promise.all(
          codes.map(async (code) => {
            const r = await doCall(roomStub(env, code), '/meta');
            return (r.data && r.data.meta) || null;
          })
        );
        const list = metas
          .filter(Boolean)
          .sort((a, b) => b.createdAt - a.createdAt);
        return json(200, { ok: true, rooms: list });
      }

      if (path === '/api/admin/rooms' && method === 'POST') {
        if (!(await adminOk(env, request, url))) return json(401, { ok: false, error: 'UNAUTHORIZED' });
        const body = (await readJSON(request)) || {};

        // Unikal 6 rəqəmli kod — reyestrdə atomik "claim"
        let code = null;
        for (let i = 0; i < 40 && !code; i++) {
          const cand = String(100000 + Math.floor(Math.random() * 900000));
          const claim = await doCall(regStub(env), '/claim?code=' + cand, { method: 'POST' });
          if (claim.data && claim.data.ok) code = cand;
        }
        if (!code) return json(503, { ok: false, error: 'CODE_UNAVAILABLE' });

        const created = await doCall(
          roomStub(env, code),
          '/create',
          postJSON({ code, teamName: body.teamName, scenario: body.scenario })
        );
        if (created.status !== 200) {
          await doCall(regStub(env), '/release?code=' + code, { method: 'POST' });
          return json(created.status, created.data || { ok: false, error: 'CREATE_FAILED' });
        }
        return json(200, { ok: true, room: created.data.room });
      }

      if (path === '/api/admin/room') {
        if (!(await adminOk(env, request, url))) return json(401, { ok: false, error: 'UNAUTHORIZED' });

        const body = method === 'GET' || method === 'DELETE' ? {} : await readJSON(request);
        const code = method === 'GET' || method === 'DELETE' ? url.searchParams.get('code') : body && body.code;
        if (!code) return json(400, { ok: false, error: 'ROOM_REQUIRED' });
        const stub = roomStub(env, code);

        if (method === 'GET') {
          const q = new URLSearchParams({ role: 'admin' });
          return json(...resParts(await doCall(stub, '/state?' + q.toString())));
        }
        if (method === 'POST') {
          const res = await doCall(stub, '/admin', postJSON({ action: body.action, payload: body.payload || {} }));
          return json(...resParts(res));
        }
        if (method === 'DELETE') {
          const res = await doCall(stub, '/delete', postJSON({}));
          if (res.status === 200) await doCall(regStub(env), '/release?code=' + code, { method: 'POST' });
          return json(...resParts(res));
        }
      }

      /* ---------- statistika ---------- */
      if (path === '/api/stats' && method === 'GET') {
        if (!(await adminOk(env, request, url))) return json(401, { ok: false, error: 'UNAUTHORIZED' });
        const code = url.searchParams.get('code');
        if (!code) return json(400, { ok: false, error: 'ROOM_REQUIRED' });
        return json(...resParts(await doCall(roomStub(env, code), '/stats')));
      }

      return json(404, { ok: false, error: 'NOT_FOUND' });
    } catch (err) {
      return json(500, { ok: false, error: 'WORKER_ERROR', message: String((err && err.message) || err) });
    }
  }
};

function resParts(res) {
  return [res.status, res.data || { ok: false, error: 'EMPTY_RESPONSE' }];
}

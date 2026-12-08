'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const url = require('url');

const store = require('./lib/store');
const rooms = require('./lib/rooms');
const C = require('./lib/content');
const qr = require('./lib/qr');

const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || '0.0.0.0';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'siqnal2026';
const PUBLIC_DIR = path.join(__dirname, 'public');
const SESSION_TTL = 12 * 60 * 60 * 1000;

store.load();

/* ---------------- admin sessiyaları ---------------- */
const sessions = new Map(); // token -> {expires}

function newSession() {
  const token = crypto.randomBytes(24).toString('hex');
  sessions.set(token, { expires: Date.now() + SESSION_TTL });
  return token;
}
function validSession(token) {
  if (!token) return false;
  const s = sessions.get(token);
  if (!s) return false;
  if (s.expires < Date.now()) {
    sessions.delete(token);
    return false;
  }
  return true;
}
setInterval(() => {
  const t = Date.now();
  for (const [k, v] of sessions) if (v.expires < t) sessions.delete(k);
}, 60000).unref();

/* ---------------- SSE hub ---------------- */
const hubs = new Map(); // roomCode -> Set(client)

function addClient(code, client) {
  if (!hubs.has(code)) hubs.set(code, new Set());
  hubs.get(code).add(client);
}
function removeClient(code, client) {
  const set = hubs.get(code);
  if (!set) return;
  set.delete(client);
  if (set.size === 0) hubs.delete(code);
}

function broadcast(code, extra) {
  const room = rooms.getRoom(code);
  const set = hubs.get(code);
  if (!room || !set) return;
  for (const client of set) {
    try {
      const payload = client.role === 'admin'
        ? rooms.adminState(room)
        : client.role === 'player' && client.participant
          ? rooms.playerState(room, client.participant)
          : rooms.screenState(room);
      if (extra) payload.event = extra;
      client.res.write('event: state\ndata: ' + JSON.stringify(payload) + '\n\n');
    } catch (err) {
      /* bağlanmış müştəri */
    }
  }
}

setInterval(() => {
  for (const set of hubs.values()) {
    for (const client of set) {
      try {
        client.res.write(': ping\n\n');
      } catch (_) {}
    }
  }
}, 20000).unref();

/* ---------------- server taymeri ---------------- */
setInterval(() => {
  const before = {};
  for (const code of Object.keys(store.rooms)) {
    const r = store.rooms[code];
    before[code] = r.status + ':' + (r.endsAt || 0) + ':' + (r.final.solvedAt || 0);
  }
  rooms.tick();
  for (const code of Object.keys(store.rooms)) {
    const r = store.rooms[code];
    const sig = r.status + ':' + (r.endsAt || 0) + ':' + (r.final.solvedAt || 0);
    if (before[code] !== sig) broadcast(code, { type: 'status' });
  }
}, 500);

/* ---------------- köməkçilər ---------------- */

function sendJSON(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'access-control-allow-origin': '*'
  });
  res.end(body);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (chunk) => {
      data += chunk;
      if (data.length > 200000) {
        reject(new Error('BODY_TOO_LARGE'));
        req.destroy();
      }
    });
    req.on('end', () => {
      if (!data) return resolve({});
      try {
        resolve(JSON.parse(data));
      } catch (e) {
        reject(new Error('BAD_JSON'));
      }
    });
    req.on('error', reject);
  });
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.webmanifest': 'application/manifest+json'
};

function serveStatic(req, res, pathname) {
  let rel = decodeURIComponent(pathname);
  if (rel === '/' || rel === '') rel = '/index.html';
  if (!path.extname(rel)) rel += '.html';
  const filePath = path.normalize(path.join(PUBLIC_DIR, rel));
  if (!filePath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403);
    return res.end('403');
  }
  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404, { 'content-type': 'text/html; charset=utf-8' });
      return res.end('<meta charset="utf-8"><body style="background:#071a2b;color:#eaf6ff;font-family:system-ui;display:grid;place-items:center;height:100vh"><div><h1>404</h1><p>Səhifə tapılmadı. <a style="color:#00B6F9" href="/">Ana səhifə</a></p></div></body>');
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, {
      'content-type': MIME[ext] || 'application/octet-stream',
      'cache-control': ext === '.html' ? 'no-cache' : 'public, max-age=60'
    });
    res.end(data);
  });
}

function adminFromReq(req, query) {
  const token = req.headers['x-admin-token'] || query.get('admin');
  return validSession(token) ? token : null;
}

/* ---------------- API ---------------- */

async function handleApi(req, res, pathname, query) {
  const method = req.method.toUpperCase();

  /* --- sağlamlıq --- */
  if (pathname === '/api/health') {
    return sendJSON(res, 200, {
      ok: true,
      transport: 'sse',
      rooms: Object.keys(store.rooms).length,
      serverNow: Date.now(),
      port: PORT
    });
  }

  /* --- QR --- */
  if (pathname === '/api/qr') {
    const text = query.get('text') || 'https://example.com';
    try {
      const svg = qr.toSVG(text, { width: 300, dark: '#00315d', light: '#ffffff', margin: 2 });
      res.writeHead(200, { 'content-type': 'image/svg+xml', 'cache-control': 'public, max-age=3600' });
      return res.end(svg);
    } catch (e) {
      res.writeHead(400);
      return res.end('QR error');
    }
  }

  /* --- otaq məlumatı (qeydiyyat səhifəsi üçün) --- */
  if (pathname === '/api/room' && method === 'GET') {
    const code = query.get('code');
    const room = rooms.getRoom(code);
    if (!room) return sendJSON(res, 404, { ok: false, error: 'ROOM_NOT_FOUND' });
    return sendJSON(res, 200, {
      ok: true,
      room: {
        code: room.code,
        teamName: room.teamName,
        status: room.status,
        joined: rooms.countJoined(room),
        ready: rooms.countReady(room),
        scenario: room.scenario
      }
    });
  }

  /* --- qeydiyyat --- */
  if (pathname === '/api/register' && method === 'POST') {
    let body;
    try {
      body = await readBody(req);
    } catch (e) {
      return sendJSON(res, 400, { ok: false, error: 'BAD_JSON' });
    }
    const room = rooms.getRoom(body.roomCode);
    if (!room) return sendJSON(res, 404, { ok: false, error: 'ROOM_NOT_FOUND' });
    const result = rooms.registerParticipant(room, body);
    if (result.error) {
      const status = result.error === 'ROOM_FULL' ? 409 : result.error === 'ROOM_NOT_FOUND' ? 404 : 400;
      return sendJSON(res, status, { ok: false, error: result.error });
    }
    broadcast(room.code, { type: 'join', seat: result.seat });
    return sendJSON(res, 200, {
      ok: true,
      seat: result.seat,
      token: result.token,
      room: { code: room.code, teamName: room.teamName }
    });
  }

  /* --- state (polling fallback) --- */
  if (pathname === '/api/state' && method === 'GET') {
    const room = rooms.getRoom(query.get('room'));
    if (!room) return sendJSON(res, 404, { ok: false, error: 'ROOM_NOT_FOUND' });
    const token = query.get('token');
    const role = query.get('role') || 'screen';
    if (role === 'admin') {
      if (!adminFromReq(req, query)) return sendJSON(res, 401, { ok: false, error: 'UNAUTHORIZED' });
      return sendJSON(res, 200, { ok: true, state: rooms.adminState(room) });
    }
    if (role === 'player') {
      const p = rooms.participantByToken(room, token);
      if (!p) return sendJSON(res, 401, { ok: false, error: 'INVALID_TOKEN' });
      rooms.touch(room, p, true);
      return sendJSON(res, 200, { ok: true, state: rooms.playerState(room, p) });
    }
    return sendJSON(res, 200, { ok: true, state: rooms.screenState(room) });
  }

  /* --- SSE axını --- */
  if (pathname === '/api/stream' && method === 'GET') {
    const room = rooms.getRoom(query.get('room'));
    if (!room) return sendJSON(res, 404, { ok: false, error: 'ROOM_NOT_FOUND' });
    const role = query.get('role') || 'screen';
    const token = query.get('token');

    if (role === 'admin' && !adminFromReq(req, query)) return sendJSON(res, 401, { ok: false, error: 'UNAUTHORIZED' });

    let participant = null;
    if (role === 'player') {
      participant = rooms.participantByToken(room, token);
      if (!participant) return sendJSON(res, 401, { ok: false, error: 'INVALID_TOKEN' });
      rooms.touch(room, participant, true);
    }

    res.writeHead(200, {
      'content-type': 'text/event-stream; charset=utf-8',
      'cache-control': 'no-cache, no-transform',
      connection: 'keep-alive',
      'x-accel-buffering': 'no',
      'access-control-allow-origin': '*'
    });
    res.write('retry: 1200\n\n');

    const client = { res, role, participant, connectedAt: Date.now() };
    addClient(room.code, client);

    const initial = participant
      ? rooms.playerState(room, participant)
      : role === 'admin'
        ? rooms.adminState(room)
        : rooms.screenState(room);
    res.write('event: state\ndata: ' + JSON.stringify(initial) + '\n\n');
    broadcast(room.code, { type: 'presence' });

    req.on('close', () => {
      removeClient(room.code, client);
      if (participant) {
        rooms.touch(room, participant, false);
        broadcast(room.code, { type: 'presence', seat: participant.seat, online: false });
      }
    });
    return;
  }

  /* --- oyunçu hərəkətləri --- */
  if (pathname === '/api/action' && method === 'POST') {
    let body;
    try {
      body = await readBody(req);
    } catch (e) {
      return sendJSON(res, 400, { ok: false, error: 'BAD_JSON' });
    }
    const room = rooms.getRoom(body.room);
    if (!room) return sendJSON(res, 404, { ok: false, error: 'ROOM_NOT_FOUND' });
    const participant = rooms.participantByToken(room, body.token);
    if (!participant) return sendJSON(res, 401, { ok: false, error: 'INVALID_TOKEN' });
    const result = rooms.playerAction(room, participant, body.type, body.payload);
    broadcast(room.code, { type: 'action', action: body.type, seat: participant.seat });
    return sendJSON(res, 200, result);
  }

  /* --- admin giriş --- */
  if (pathname === '/api/admin/login' && method === 'POST') {
    let body;
    try {
      body = await readBody(req);
    } catch (e) {
      return sendJSON(res, 400, { ok: false, error: 'BAD_JSON' });
    }
    if (String(body.password || '') !== ADMIN_PASSWORD) {
      return sendJSON(res, 401, { ok: false, error: 'WRONG_PASSWORD' });
    }
    return sendJSON(res, 200, { ok: true, token: newSession() });
  }

  /* --- admin: otaqlar --- */
  if (pathname === '/api/admin/rooms' && method === 'GET') {
    if (!adminFromReq(req, query)) return sendJSON(res, 401, { ok: false, error: 'UNAUTHORIZED' });
    return sendJSON(res, 200, { ok: true, rooms: rooms.listRooms() });
  }

  if (pathname === '/api/admin/rooms' && method === 'POST') {
    if (!adminFromReq(req, query)) return sendJSON(res, 401, { ok: false, error: 'UNAUTHORIZED' });
    let body;
    try {
      body = await readBody(req);
    } catch (e) {
      return sendJSON(res, 400, { ok: false, error: 'BAD_JSON' });
    }
    const room = rooms.createRoom({ teamName: body.teamName, scenario: body.scenario });
    return sendJSON(res, 200, { ok: true, room: { code: room.code, teamName: room.teamName } });
  }

  if (pathname === '/api/admin/room' && method === 'GET') {
    if (!adminFromReq(req, query)) return sendJSON(res, 401, { ok: false, error: 'UNAUTHORIZED' });
    const room = rooms.getRoom(query.get('code'));
    if (!room) return sendJSON(res, 404, { ok: false, error: 'ROOM_NOT_FOUND' });
    return sendJSON(res, 200, { ok: true, state: rooms.adminState(room) });
  }

  if (pathname === '/api/admin/room' && method === 'DELETE') {
    if (!adminFromReq(req, query)) return sendJSON(res, 401, { ok: false, error: 'UNAUTHORIZED' });
    const code = query.get('code');
    const okDel = rooms.deleteRoom(code);
    return sendJSON(res, okDel ? 200 : 404, { ok: okDel });
  }

  if (pathname === '/api/admin/room' && method === 'POST') {
    if (!adminFromReq(req, query)) return sendJSON(res, 401, { ok: false, error: 'UNAUTHORIZED' });
    let body;
    try {
      body = await readBody(req);
    } catch (e) {
      return sendJSON(res, 400, { ok: false, error: 'BAD_JSON' });
    }
    const room = rooms.getRoom(body.code);
    if (!room) return sendJSON(res, 404, { ok: false, error: 'ROOM_NOT_FOUND' });
    const result = rooms.adminAction(room, body.action, body.payload || {});
    broadcast(room.code, { type: 'admin', action: body.action });
    return sendJSON(res, 200, result);
  }

  /* --- statistika --- */
  if (pathname === '/api/stats' && method === 'GET') {
    if (!adminFromReq(req, query)) return sendJSON(res, 401, { ok: false, error: 'UNAUTHORIZED' });
    const room = rooms.getRoom(query.get('code'));
    if (!room) return sendJSON(res, 404, { ok: false, error: 'ROOM_NOT_FOUND' });
    return sendJSON(res, 200, { ok: true, stats: rooms.statsFor(room) });
  }

  return sendJSON(res, 404, { ok: false, error: 'NOT_FOUND' });
}

/* ---------------- HTTP server ---------------- */

const server = http.createServer(async (req, res) => {
  const parsed = url.parse(req.url, true);
  const pathname = parsed.pathname;

  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'access-control-allow-origin': '*',
      'access-control-allow-headers': 'content-type,x-admin-token',
      'access-control-allow-methods': 'GET,POST,DELETE,OPTIONS'
    });
    return res.end();
  }

  try {
    if (pathname.startsWith('/api/')) {
      return await handleApi(req, res, pathname, new URLSearchParams(parsed.query || {}));
    }
    return serveStatic(req, res, pathname);
  } catch (err) {
    console.error('[server]', err);
    if (!res.headersSent) sendJSON(res, 500, { ok: false, error: 'SERVER_ERROR' });
    else res.end();
  }
});

server.listen(PORT, HOST, () => {
  console.log('──────────────────────────────────────────────');
  console.log(' TAM SİQNAL · Şəbəkə çöküb');
  console.log(' http://localhost:' + PORT);
  console.log(' Admin parol: ' + (process.env.ADMIN_PASSWORD ? '(env-dən)' : ADMIN_PASSWORD));
  console.log('──────────────────────────────────────────────');
});

process.on('uncaughtException', (e) => console.error('[uncaught]', e));

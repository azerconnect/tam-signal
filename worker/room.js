/**
 * TAM SİQNAL — Durable Object otaq serveri
 * ------------------------------------------------------------
 * Hər otaq = bir Durable Object. Oyun məntiqi dəyişməz olaraq
 * lib/rooms.js-dən gəlir — Node versiyası ilə eyni kod.
 * Real vaxt: WebSocket (hibernation API) → dərhal push.
 */
import R from '../lib/rooms.js';

const json = (status, obj) =>
  new Response(JSON.stringify(obj), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }
  });

export class RoomDO {
  constructor(state, env) {
    this.state = state;
    this.env = env;
    this.room = null;
    this.loaded = false;
    this.q = Promise.resolve();
  }

  /* Bütün hadisələr növbə ilə icra olunur → atomiklik */
  queue(fn) {
    const next = this.q.then(fn, fn);
    this.q = next.then(() => {}, () => {});
    return next;
  }

  async ensureLoaded() {
    if (this.loaded) return;
    this.room = (await this.state.storage.get('room')) || null;
    this.loaded = true;
  }

  /**
   * rooms.js sinxron API-dir: bağlama pəncərəsində heç bir `await` yoxdur,
   * ona görə qısa müddətli store bağlaması təhlükəsizdir.
   */
  run(fn, room) {
    const useRoom = arguments.length > 1 ? room : this.room;
    const shim = { rooms: {}, save() {}, saveSync() {} };
    if (useRoom) shim.rooms[useRoom.code] = useRoom;
    R.bindStore(shim);
    let out;
    try {
      out = fn(shim);
    } finally {
      R.bindStore(null);
    }
    const keys = Object.keys(shim.rooms);
    this.room = keys.length ? shim.rooms[keys[0]] : null;
    return out;
  }

  async persist() {
    if (this.room) await this.state.storage.put('room', this.room);
    else await this.state.storage.deleteAll();
    await this.scheduleAlarm();
  }

  /* Taymeri DO alarımı ilə idarə et — heç bir daimi proses lazım deyil */
  async scheduleAlarm() {
    const r = this.room;
    let next = null;
    if (r) {
      if (r.status === 'countdown' && r.countdownEndsAt) next = r.countdownEndsAt;
      else if (r.status === 'running' && r.endsAt) next = r.endsAt;
    }
    if (next) await this.state.storage.setAlarm(Math.max(next, Date.now() + 25));
    else await this.state.storage.deleteAlarm();
  }

  async alarm() {
    return this.queue(async () => {
      await this.ensureLoaded();
      if (!this.room) return;
      this.run(() => R.tick());
      await this.persist();
      this.broadcast({ type: 'status' });
    });
  }

  /* ---------------- vəziyyət və yayım ---------------- */

  payload(att) {
    const room = this.room;
    if (!room) return { serverNow: Date.now(), gone: true };
    if (att.role === 'admin') return R.adminState(room);
    if (att.role === 'player') {
      const p = R.participantByToken(room, att.token);
      return p ? R.playerState(room, p) : { serverNow: Date.now(), invalidToken: true };
    }
    return R.screenState(room);
  }

  broadcast(extra) {
    if (!this.room) return;
    const sockets = this.state.getWebSockets();
    if (!sockets.length) return;
    const cache = new Map();
    for (const ws of sockets) {
      let att = { role: 'screen' };
      try {
        att = ws.deserializeAttachment() || att;
      } catch (e) {
        /* silinmiş socket */
      }
      const key = att.role + '|' + (att.token || '');
      if (!cache.has(key)) cache.set(key, this.payload(att));
      const payload = cache.get(key);
      if (!payload) continue;
      if (extra) payload.event = extra;
      try {
        ws.send(JSON.stringify({ type: 'state', state: payload, serverNow: payload.serverNow || Date.now() }));
      } catch (e) {
        /* bağlanmış socket */
      }
    }
  }

  /* ---------------- HTTP API (router-dən çağırılır) ---------------- */

  async fetch(request) {
    await this.ensureLoaded();
    const url = new URL(request.url);
    const path = url.pathname;
    const method = request.method.toUpperCase();

    if (path === '/ws' || path === '/api/ws') {
      return this.queue(() => this.handleWS(request, url));
    }

    return this.queue(async () => {
      try {
        if (path === '/create' && method === 'POST') {
          const body = await request.json();
          this.run((shim) => R.createRoom({ code: body.code, teamName: body.teamName, scenario: body.scenario }), null);
          await this.persist();
          return json(200, { ok: true, room: { code: this.room.code, teamName: this.room.teamName } });
        }

        if (!this.room) return json(404, { ok: false, error: 'ROOM_NOT_FOUND' });

        if (path === '/meta') {
          const list = this.run(() => R.listRooms());
          return json(200, { ok: true, meta: list[0] || null });
        }

        if (path === '/info') {
          const room = this.room;
          return json(200, {
            ok: true,
            room: {
              code: room.code,
              teamName: room.teamName,
              status: room.status,
              scenario: room.scenario,
              joined: R.countJoined(room),
              ready: R.countReady(room)
            }
          });
        }

        if (path === '/state' && method === 'GET') {
          const role = url.searchParams.get('role') || 'screen';
          const token = url.searchParams.get('token');
          if (role === 'player') {
            const p = R.participantByToken(this.room, token);
            if (!p) return json(401, { ok: false, error: 'INVALID_TOKEN' });
            this.run(() => R.touch(this.room, p, true));
            return json(200, { ok: true, state: R.playerState(this.room, p) });
          }
          if (role === 'admin') return json(200, { ok: true, state: R.adminState(this.room) });
          return json(200, { ok: true, state: R.screenState(this.room) });
        }

        if (path === '/register' && method === 'POST') {
          const body = await request.json();
          const result = this.run(() => R.registerParticipant(this.room, body));
          if (result.error) {
            const status = result.error === 'ROOM_FULL' ? 409 : 400;
            return json(status, { ok: false, error: result.error });
          }
          await this.persist();
          this.broadcast({ type: 'join', seat: result.seat });
          return json(200, {
            ok: true,
            seat: result.seat,
            token: result.token,
            room: { code: this.room.code, teamName: this.room.teamName }
          });
        }

        if (path === '/action' && method === 'POST') {
          const body = await request.json();
          const p = R.participantByToken(this.room, body.token);
          if (!p) return json(401, { ok: false, error: 'INVALID_TOKEN' });
          const result = this.run(() => R.playerAction(this.room, p, body.type, body.payload));
          await this.persist();
          this.broadcast({ type: 'action', action: body.type, seat: p.seat });
          return json(200, result);
        }

        if (path === '/admin' && method === 'POST') {
          const body = await request.json();
          const result = this.run(() => R.adminAction(this.room, body.action, body.payload || {}));
          await this.persist();
          this.broadcast({ type: 'admin', action: body.action });
          return json(200, result);
        }

        if (path === '/stats' && method === 'GET') {
          return json(200, { ok: true, stats: R.statsFor(this.room) });
        }

        if (path === '/delete' && method === 'POST') {
          const code = this.room.code;
          this.run(() => R.deleteRoom(code));
          await this.persist();
          this.broadcast({ type: 'deleted' });
          return json(200, { ok: true });
        }

        return json(404, { ok: false, error: 'NOT_FOUND' });
      } catch (err) {
        return json(500, { ok: false, error: 'ROOM_DO_ERROR', message: String((err && err.message) || err) });
      }
    });
  }

  /* ---------------- WebSocket ---------------- */

  async handleWS(request, url) {
    if ((request.headers.get('Upgrade') || '').toLowerCase() !== 'websocket') {
      return json(400, { ok: false, error: 'EXPECTED_WEBSOCKET' });
    }
    const role = url.searchParams.get('role') || 'screen';
    const token = url.searchParams.get('token');

    if (!this.room) return json(404, { ok: false, error: 'ROOM_NOT_FOUND' });

    let participant = null;
    if (role === 'player') {
      participant = R.participantByToken(this.room, token);
      if (!participant) return json(401, { ok: false, error: 'INVALID_TOKEN' });
      this.run(() => R.touch(this.room, participant, true));
      await this.persist();
    }

    const pair = new WebSocketPair();
    const client = pair[0];
    const server = pair[1];
    this.state.acceptWebSocket(server);
    server.serializeAttachment({ role, token: token || null });

    const initial = this.payload({ role, token });
    try {
      server.send(JSON.stringify({ type: 'state', state: initial, serverNow: initial.serverNow || Date.now() }));
    } catch (e) {
      /* ilk mesaj getmədi */
    }

    this.broadcast({ type: 'presence', seat: participant ? participant.seat : null, online: true });
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws, message) {
    let msg = null;
    try {
      msg = JSON.parse(typeof message === 'string' ? message : new TextDecoder().decode(message));
    } catch (e) {
      msg = null;
    }
    if (msg && msg.t === 'ping') {
      let att = { role: 'screen' };
      try {
        att = ws.deserializeAttachment() || att;
      } catch (e) {}
      await this.queue(async () => {
        await this.ensureLoaded();
        if (this.room && att.role === 'player') {
          const p = R.participantByToken(this.room, att.token);
          if (p) {
            this.run(() => R.touch(this.room, p, true));
            await this.persist();
          }
        }
        try {
          ws.send(JSON.stringify({ type: 'pong', serverNow: Date.now() }));
        } catch (e) {}
      });
    }
  }

  async webSocketClose(ws, code, reason) {
    let att = { role: 'screen' };
    try {
      att = ws.deserializeAttachment() || att;
    } catch (e) {}
    await this.queue(async () => {
      await this.ensureLoaded();
      if (this.room && att.role === 'player') {
        const p = R.participantByToken(this.room, att.token);
        if (p) {
          this.run(() => R.touch(this.room, p, false));
          await this.persist();
          this.broadcast({ type: 'presence', seat: p.seat, online: false });
        }
      }
    });
    try {
      ws.close(code, reason);
    } catch (e) {}
  }

  async webSocketError(ws) {
    try {
      ws.close(1011, 'error');
    } catch (e) {}
  }
}

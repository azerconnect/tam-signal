'use strict';

const C = require('./content');
const store = require('./store');

const SEATS = [1, 2, 3, 4, 5];
const ONLINE_WINDOW_MS = 25000;

/* ---------------- köməkçilər ---------------- */

// Web Crypto — həm Node 20, həm Cloudflare Workers-də işləyir
const rand = (n) => {
  const bytes = new Uint8Array(32);
  globalThis.crypto.getRandomValues(bytes);
  let out = '';
  for (let i = 0; i < bytes.length; i++) out += bytes[i].toString(16).padStart(2, '0');
  return out.slice(0, n);
};
const now = () => Date.now();

function genRoomCode() {
  for (let i = 0; i < 500; i++) {
    const code = String(Math.floor(100000 + Math.random() * 900000));
    if (!store.rooms[code]) return code;
  }
  throw new Error('Kod yaradıla bilmədi');
}

function pushEvent(room, type, data) {
  room.events.push(Object.assign({ t: now(), type }, data || {}));
  if (room.events.length > 800) room.events.splice(0, room.events.length - 800);
}

/* ---------------- otaq yaratma ---------------- */

function createRoom(opts) {
  opts = opts || {};
  const scenario = C.SCENARIOS[opts.scenario] ? opts.scenario : 'standard';
  const code = opts.code && /^\d{6}$/.test(String(opts.code)) ? String(opts.code) : genRoomCode();
  const room = {
    code,
    teamName: (opts.teamName || '').trim() || 'Komanda ' + code.slice(-3),
    scenario,
    durationMs: C.SCENARIOS[scenario].durationMs,
    createdAt: now(),
    status: 'open',
    participants: {},
    countdownEndsAt: null,
    startAt: null,
    endsAt: null,
    pausedAt: null,
    pausedTotalMs: 0,
    endedAt: null,
    finalRemainingMs: null,
    extendedMs: 0,
    m1: {
      order: C.M1_INITIAL_ORDER.slice(),
      channels: { A: 'X', B: 'X', C: 'X', D: 'X', E: 'X' },
      attempts: 0,
      solvedAt: null,
      revealBaseAt: null,
      confirmed: {}
    },
    m2: { solvedAt: null, lastErrorAt: null },
    m3: { route: [], attempts: 0, solvedAt: null, finalOpenAt: null },
    final: { attempts: 0, solvedAt: null, timeUsedMs: null },
    events: []
  };
  store.rooms[code] = room;
  pushEvent(room, 'room.created', { meta: { teamName: room.teamName, scenario } });
  store.saveSync();
  return room;
}

function getRoom(code) {
  if (!code) return null;
  return store.rooms[String(code).trim()] || null;
}

function deleteRoom(code) {
  if (store.rooms[code]) {
    delete store.rooms[code];
    store.saveSync();
    return true;
  }
  return false;
}

function listRooms() {
  return Object.values(store.rooms)
    .sort((a, b) => b.createdAt - a.createdAt)
    .map((r) => ({
      code: r.code,
      teamName: r.teamName,
      scenario: r.scenario,
      status: r.status,
      createdAt: r.createdAt,
      joined: countJoined(r),
      ready: countReady(r),
      progress: progressOf(r).percent,
      remainingMs: remainingMs(r)
    }));
}

/* ---------------- iştirakçılar ---------------- */

function countJoined(room) {
  return Object.keys(room.participants).length;
}
function countReady(room) {
  return Object.values(room.participants).filter((p) => p.ready).length;
}
function confirmedCount(room) {
  return SEATS.filter((s) => room.participants[s] && room.participants[s].m1.shareConfirmed).length;
}
function unlockedCount(room) {
  return SEATS.filter((s) => room.participants[s] && room.participants[s].m2.unlocked).length;
}
function placedCount(room) {
  return SEATS.filter((s) => room.participants[s] && room.participants[s].m2.placed).length;
}

function registerParticipant(room, data) {
  if (!room) return { error: 'ROOM_NOT_FOUND' };
  if (room.status === 'finished' || room.status === 'time_over') return { error: 'ROOM_CLOSED' };
  if (room.status !== 'open') return { error: 'GAME_ALREADY_STARTED' };
  if (countJoined(room) >= 5) return { error: 'ROOM_FULL' };

  const firstName = String(data.firstName || '').trim().slice(0, 40);
  const lastName = String(data.lastName || '').trim().slice(0, 40);
  const department = String(data.department || '').trim().slice(0, 60);
  const position = String(data.position || '').trim().slice(0, 60);
  if (!firstName || !lastName || !department || !position) return { error: 'VALIDATION' };

  // Atomik yer təyini — Node tək axınlı, bu blok bölünməzdir.
  let seat = null;
  for (const s of SEATS) {
    if (!room.participants[s]) { seat = s; break; }
  }
  if (!seat) return { error: 'ROOM_FULL' };

  const token = rand(24);
  room.participants[seat] = {
    seat,
    firstName,
    lastName,
    department,
    position,
    token,
    joinedAt: now(),
    lastSeen: now(),
    connected: true,
    ready: false,
    m1: { shareConfirmed: false, seenCardAt: null },
    m2: { unlocked: false, placed: false, attempts: 0 },
    m3: { done: false }
  };
  pushEvent(room, 'participant.joined', { seat, meta: { firstName, lastName, department, position } });
  store.save();
  return { seat, token, participant: room.participants[seat] };
}

function participantByToken(room, token) {
  if (!room || !token) return null;
  for (const s of SEATS) {
    const p = room.participants[s];
    if (p && p.token === token) return p;
  }
  return null;
}

function touch(room, participant, online) {
  if (!participant) return;
  participant.lastSeen = now();
  if (typeof online === 'boolean') participant.connected = online;
}

function isOnline(p) {
  return !!(p && p.connected && now() - (p.lastSeen || 0) < ONLINE_WINDOW_MS);
}

/* ---------------- zaman ---------------- */

function remainingMs(room) {
  const t = now();
  if (room.status === 'finished' || room.status === 'time_over') {
    return room.finalRemainingMs != null ? room.finalRemainingMs : 0;
  }
  if (!room.endsAt) return room.durationMs;
  if (room.status === 'paused') return Math.max(0, room.endsAt - (room.pausedAt || t));
  return Math.max(0, room.endsAt - t);
}

function progressOf(room) {
  const percent = room.final.solvedAt ? 100 : room.m2.solvedAt ? 66 : room.m1.solvedAt ? 33 : 0;
  return {
    percent,
    m1: !!room.m1.solvedAt,
    m2: !!room.m2.solvedAt,
    m3: !!room.m3.solvedAt,
    final: !!room.final.solvedAt
  };
}

/* ---------------- status keçidləri ---------------- */

function maybeStartCountdown(room) {
  if (room.status !== 'open') return false;
  if (countJoined(room) < 5) return false;
  if (countReady(room) < 5) return false;
  room.status = 'countdown';
  room.countdownEndsAt = now() + 5000;
  pushEvent(room, 'game.countdown', { meta: { endsAt: room.countdownEndsAt } });
  store.save();
  return true;
}

function startGame(room, forced) {
  const t = now();
  room.status = 'running';
  room.startAt = t;
  room.endsAt = t + room.durationMs + room.extendedMs;
  room.pausedAt = null;
  room.pausedTotalMs = 0;
  room.m1.revealBaseAt = t;
  room.countdownEndsAt = null;
  pushEvent(room, 'game.started', { meta: { forced: !!forced, durationMs: room.durationMs } });
  store.saveSync();
  return room;
}

function pauseGame(room) {
  if (room.status !== 'running') return false;
  room.status = 'paused';
  room.pausedAt = now();
  pushEvent(room, 'game.paused');
  store.saveSync();
  return true;
}

function resumeGame(room) {
  if (room.status !== 'paused') return false;
  const delta = now() - (room.pausedAt || now());
  room.pausedTotalMs += delta;
  room.endsAt += delta;
  if (room.m1.revealBaseAt) room.m1.revealBaseAt += delta;
  room.pausedAt = null;
  room.status = 'running';
  pushEvent(room, 'game.resumed', { meta: { pausedMs: delta } });
  store.saveSync();
  return true;
}

function extendTime(room, minutes) {
  const ms = Math.max(1, Math.min(120, Number(minutes) || 5)) * 60000;
  room.extendedMs += ms;
  if (room.endsAt) room.endsAt += ms;
  pushEvent(room, 'game.extended', { meta: { minutes: ms / 60000 } });
  store.saveSync();
  return ms;
}

function finishGame(room, success) {
  const t = now();
  room.finalRemainingMs = remainingMs(room);
  room.status = success ? 'finished' : 'time_over';
  room.endedAt = t;
  pushEvent(room, success ? 'game.finished' : 'game.time_over');
  store.saveSync();
}

/* Server taymeri — status keçidlərini idarə edir */
function tick() {
  const t = now();
  let changed = false;
  for (const code of Object.keys(store.rooms)) {
    const room = store.rooms[code];
    if (room.status === 'countdown' && t >= (room.countdownEndsAt || 0)) {
      startGame(room);
      changed = true;
    } else if (room.status === 'running' && room.endsAt && t >= room.endsAt) {
      finishGame(room, false);
      changed = true;
    }
  }
  if (changed) store.save();
}

/* ---------------- missiya açıqlığı ---------------- */

function missionOpen(room, key) {
  if (room.status !== 'running' && room.status !== 'paused') {
    if (room.status === 'finished' || room.status === 'time_over') return true;
    return false;
  }
  if (key === 'm1') return true;
  if (key === 'm2') return !!room.m1.solvedAt;
  if (key === 'm3') return !!room.m2.solvedAt;
  return false;
}

/* ---------------- vəziyyət (state) qurucuları ---------------- */

function baseState(room) {
  const t = now();
  const progress = progressOf(room);
  return {
    serverNow: t,
    room: {
      code: room.code,
      teamName: room.teamName,
      scenario: room.scenario,
      scenarioName: C.SCENARIOS[room.scenario].name,
      status: room.status,
      createdAt: room.createdAt,
      startAt: room.startAt,
      endsAt: room.endsAt,
      pausedAt: room.pausedAt,
      countdownEndsAt: room.countdownEndsAt,
      remainingMs: remainingMs(room),
      durationMs: room.durationMs,
      extendedMs: room.extendedMs,
      progress,
      joined: countJoined(room),
      ready: countReady(room),
      confirmed: confirmedCount(room),
      unlocked: unlockedCount(room),
      placed: placedCount(room),
      values: C.VALUES
    },
    team: SEATS.map((s) => {
      const p = room.participants[s];
      if (!p) return { seat: s, empty: true, ready: false, online: false, shareConfirmed: false, unlocked: false, placed: false };
      return {
        seat: s,
        empty: false,
        firstName: p.firstName,
        lastName: p.lastName,
        fullName: p.firstName + ' ' + p.lastName,
        department: p.department,
        position: p.position,
        ready: !!p.ready,
        online: isOnline(p),
        shareConfirmed: !!p.m1.shareConfirmed,
        unlocked: !!p.m2.unlocked,
        placed: !!p.m2.placed
      };
    }),
    m1: {
      open: missionOpen(room, 'm1'),
      solved: !!room.m1.solvedAt,
      solvedAt: room.m1.solvedAt,
      attempts: room.m1.attempts,
      order: room.m1.order.slice(),
      channels: Object.assign({}, room.m1.channels),
      confirmed: confirmedCount(room),
      revealBaseAt: room.m1.revealBaseAt,
      stations: Object.keys(C.M1_STATIONS)
    },
    m2: {
      open: missionOpen(room, 'm2'),
      solved: !!room.m2.solvedAt,
      solvedAt: room.m2.solvedAt,
      unlocked: unlockedCount(room),
      placed: placedCount(room),
      nodes: C.M3_NODES,
      edges: C.M3_EDGES
    },
    m3: {
      open: missionOpen(room, 'm3'),
      solved: !!room.m3.solvedAt,
      solvedAt: room.m3.solvedAt,
      route: room.m3.route.slice(),
      attempts: room.m3.attempts,
      standardRoute: C.M3_STANDARD_ROUTE,
      nodes: C.M3_NODES,
      edges: C.M3_EDGES,
      finalOpen: !!room.m3.solvedAt
    },
    final: {
      open: !!room.m3.solvedAt,
      solved: !!room.final.solvedAt,
      solvedAt: room.final.solvedAt,
      attempts: room.final.attempts,
      timeUsedMs: room.final.timeUsedMs
    }
  };
}

function playerState(room, participant) {
  const st = baseState(room);
  const seat = participant.seat;
  const t = now();
  const station = C.M1_BY_SEAT[seat];
  const revealAt = room.m1.revealBaseAt ? room.m1.revealBaseAt + (seat - 1) * 3000 : null;
  const revealed = !!(revealAt && t >= revealAt && room.m1.revealBaseAt);
  const info = C.M1_STATIONS[station];

  st.me = {
    seat,
    firstName: participant.firstName,
    lastName: participant.lastName,
    fullName: participant.firstName + ' ' + participant.lastName,
    department: participant.department,
    position: participant.position,
    ready: !!participant.ready,
    station,
    shareConfirmed: !!participant.m1.shareConfirmed,
    unlocked: !!participant.m2.unlocked,
    placed: !!participant.m2.placed,
    m2Attempts: participant.m2.attempts || 0,
    revealAt,
    revealed
  };

  st.private = {
    card1: revealed
      ? {
          station,
          x: info.x,
          y: info.y,
          secret: info.secret,
          orderHint: info.order
        }
      : null,
    revealAt,
    // Bu iştirakçının digər iştirakçıya çatdırmalı olduğu açar
    heldKey: {
      forSeat: seat === 5 ? 1 : seat + 1,
      key: C.M2_KEYS_BY_SEAT[seat]
    },
    ownModuleIndex: seat,
    fragment2: participant.m2.unlocked ? C.M2_FRAGMENTS[seat] : null,
    info3: C.M3_PRIVATE_INFO[seat]
  };
  return st;
}

function screenState(room) {
  const st = baseState(room);
  st.me = null;
  return st;
}

function adminState(room) {
  const st = baseState(room);
  st.admin = {
    solutions: {
      m1Order: C.M1_SOLUTION_ORDER,
      m1Code: C.M1_SOLUTION_CODE,
      m1Trusted: Object.keys(C.M1_STATIONS).reduce((acc, k) => {
        acc[k] = { trusted: C.M1_STATIONS[k].trusted, x: C.M1_STATIONS[k].x, y: C.M1_STATIONS[k].y };
        return acc;
      }, {}),
      m2Keys: C.M2_KEYS_BY_SEAT,
      m2OwnKey: SEATS.reduce((acc, s) => { acc[s] = C.M2_OWN_KEY(s); return acc; }, {}),
      m3Route: C.M3_SOLUTION_ROUTE,
      finalCode: C.M3_FINAL_CODE
    },
    events: room.events.slice(-200),
    participants: SEATS.map((s) => {
      const p = room.participants[s];
      return p
        ? {
            seat: s,
            firstName: p.firstName,
            lastName: p.lastName,
            department: p.department,
            position: p.position,
            ready: !!p.ready,
            online: isOnline(p),
            lastSeen: p.lastSeen,
            joinedAt: p.joinedAt,
            token: p.token,
            shareConfirmed: !!p.m1.shareConfirmed,
            unlocked: !!p.m2.unlocked,
            placed: !!p.m2.placed
          }
        : { seat: s, empty: true };
    }),
    joinUrl: '/register?room=' + room.code
  };
  return st;
}

/* ---------------- oyunçuların hərəkətləri ---------------- */

function err(code, extra) {
  return Object.assign({ ok: false, error: code }, extra || {});
}
function ok(payload) {
  return Object.assign({ ok: true }, payload || {});
}

function playerAction(room, participant, type, payload) {
  payload = payload || {};
  const seat = participant.seat;
  touch(room, participant, true);

  switch (type) {
    case 'ready': {
      if (room.status !== 'open') return err('NOT_IN_LOBBY');
      participant.ready = !participant.ready;
      participant.lastSeen = now();
      pushEvent(room, participant.ready ? 'participant.ready' : 'participant.not_ready', { seat });
      maybeStartCountdown(room);
      store.save();
      return ok({ ready: participant.ready });
    }

    case 'm1.confirmShare': {
      if (!missionOpen(room, 'm1')) return err('NOT_OPEN');
      participant.m1.shareConfirmed = true;
      room.m1.confirmed[seat] = now();
      pushEvent(room, 'm1.shared', { seat });
      if (confirmedCount(room) === 5) pushEvent(room, 'm1.all_shared');
      store.save();
      return ok();
    }

    case 'm1.order': {
      if (!missionOpen(room, 'm1') || room.m1.solvedAt) return err('NOT_OPEN');
      const order = payload.order;
      const sorted = Array.isArray(order) ? order.slice().sort().join('') : '';
      if (sorted !== 'ABCDE') return err('BAD_ORDER');
      room.m1.order = order.slice();
      store.save();
      return ok();
    }

    case 'm1.channel': {
      if (!missionOpen(room, 'm1') || room.m1.solvedAt) return err('NOT_OPEN');
      const { station, channel } = payload;
      if (!room.m1.channels[station] || !['X', 'Y'].includes(channel)) return err('BAD_CHANNEL');
      room.m1.channels[station] = channel;
      store.save();
      return ok();
    }

    case 'm1.submit': {
      if (!missionOpen(room, 'm1') || room.m1.solvedAt) return err('NOT_OPEN');
      if (confirmedCount(room) < 5) return err('WAIT_CONFIRMATIONS', { confirmed: confirmedCount(room) });
      const code = String(payload.code || '').replace(/\D/g, '').slice(0, 5);
      if (code.length !== 5) return err('BAD_CODE');
      room.m1.attempts += 1;
      if (code !== C.M1_SOLUTION_CODE) {
        pushEvent(room, 'm1.wrong', { seat, meta: { code } });
        store.save();
        return err('WRONG_CODE');
      }
      room.m1.solvedAt = now();
      pushEvent(room, 'm1.solved', { seat, meta: { attempts: room.m1.attempts } });
      store.saveSync();
      return ok({ solved: true });
    }

    case 'm2.unlock': {
      if (!missionOpen(room, 'm2')) return err('NOT_OPEN');
      if (participant.m2.unlocked) return err('ALREADY_UNLOCKED');
      const key = String(payload.key || '').replace(/\D/g, '');
      participant.m2.attempts = (participant.m2.attempts || 0) + 1;
      if (key !== C.M2_OWN_KEY(seat)) {
        pushEvent(room, 'm2.wrong_key', { seat });
        store.save();
        return err('WRONG_KEY');
      }
      participant.m2.unlocked = true;
      pushEvent(room, 'm2.module_unlocked', { seat });
      store.save();
      return ok({ fragment: C.M2_FRAGMENTS[seat] });
    }

    case 'm2.place': {
      if (!missionOpen(room, 'm2')) return err('NOT_OPEN');
      if (!participant.m2.unlocked) return err('LOCKED');
      if (participant.m2.placed) return err('ALREADY_PLACED');
      participant.m2.placed = true;
      pushEvent(room, 'm2.fragment_placed', { seat });
      if (placedCount(room) === 5 && !room.m2.solvedAt) {
        room.m2.solvedAt = now();
        pushEvent(room, 'm2.solved');
      }
      store.saveSync();
      return ok({ solved: !!room.m2.solvedAt });
    }

    case 'm3.route': {
      if (!missionOpen(room, 'm3')) return err('NOT_OPEN');
      if (room.m3.solvedAt) return err('ALREADY_SOLVED');
      const route = Array.isArray(payload.route) ? payload.route.map(String) : null;
      if (!route || route.length === 0 || route.length > 5) return err('BAD_ROUTE');
      if (new Set(route).size !== route.length) return err('DUPLICATE_STATION');
      for (const n of route) if (!C.M3_NODES[n]) return err('UNKNOWN_STATION');
      for (let i = 0; i < route.length - 1; i++) {
        const a = route[i], b = route[i + 1];
        const connected = C.M3_EDGES.some((e) => (e[0] === a && e[1] === b) || (e[0] === b && e[1] === a));
        if (!connected) {
          room.m3.attempts += 1;
          pushEvent(room, 'm3.disconnected', { seat, meta: { route } });
          store.save();
          return err('NOT_CONNECTED', { at: a + '→' + b });
        }
      }
      room.m3.route = route;
      if (route.length === 5) {
        const equals = (arr) => arr.length === route.length && arr.every((v, i) => v === route[i]);
        if (!equals(C.M3_SOLUTION_ROUTE)) {
          room.m3.attempts += 1;
          pushEvent(room, 'm3.wrong_route', { seat, meta: { route } });
          room.m3.route = [];
          store.save();
          if (equals(C.M3_STANDARD_ROUTE)) return err('STANDARD_ROUTE_BLOCKED');
          return err('ROUTE_BLOCKED');
        }
        room.m3.solvedAt = now();
        room.m3.finalOpenAt = now();
        pushEvent(room, 'm3.solved', { seat, meta: { route } });
        store.saveSync();
        return ok({ solved: true });
      }
      store.save();
      return ok({ route });
    }

    case 'm3.reset': {
      if (!missionOpen(room, 'm3') || room.m3.solvedAt) return err('NOT_OPEN');
      room.m3.route = [];
      store.save();
      return ok();
    }

    case 'final.submit': {
      if (!room.m3.solvedAt) return err('NOT_OPEN');
      if (room.final.solvedAt) return err('ALREADY_SOLVED');
      const code = String(payload.code || '').replace(/\D/g, '').slice(0, 5);
      if (code.length !== 5) return err('BAD_CODE');
      room.final.attempts += 1;
      if (code !== C.M3_FINAL_CODE) {
        pushEvent(room, 'final.wrong', { seat });
        store.save();
        return err('WRONG_CODE');
      }
      room.final.solvedAt = now();
      room.final.timeUsedMs = room.final.solvedAt - room.startAt;
      pushEvent(room, 'final.solved', { seat, meta: { timeUsedMs: room.final.timeUsedMs } });
      finishGame(room, true);
      return ok({ solved: true });
    }

    case 'ping': {
      store.save();
      return ok();
    }

    default:
      return err('UNKNOWN_ACTION');
  }
}

/* ---------------- admin hərəkətləri ---------------- */

function adminAction(room, action, payload) {
  payload = payload || {};
  switch (action) {
    case 'start': {
      if (room.status === 'running') return err('ALREADY_RUNNING');
      if (countJoined(room) === 0) return err('NO_PARTICIPANTS');
      startGame(room, countJoined(room) < 5);
      return ok();
    }
    case 'pause':
      if (!pauseGame(room)) return err('NOT_RUNNING');
      return ok();
    case 'resume':
      if (!resumeGame(room)) return err('NOT_PAUSED');
      return ok();
    case 'extend': {
      const ms = extendTime(room, payload.minutes);
      return ok({ addedMs: ms });
    }
    case 'end':
      finishGame(room, false);
      return ok();
    case 'reset': {
      room.status = 'open';
      room.startAt = null;
      room.endsAt = null;
      room.pausedAt = null;
      room.pausedTotalMs = 0;
      room.endedAt = null;
      room.finalRemainingMs = null;
      room.extendedMs = 0;
      room.countdownEndsAt = null;
      room.m1 = { order: C.M1_INITIAL_ORDER.slice(), channels: { A: 'X', B: 'X', C: 'X', D: 'X', E: 'X' }, attempts: 0, solvedAt: null, revealBaseAt: null, confirmed: {} };
      room.m2 = { solvedAt: null, lastErrorAt: null };
      room.m3 = { route: [], attempts: 0, solvedAt: null, finalOpenAt: null };
      room.final = { attempts: 0, solvedAt: null, timeUsedMs: null };
      for (const s of SEATS) {
        if (room.participants[s]) {
          room.participants[s].ready = false;
          room.participants[s].m1 = { shareConfirmed: false, seenCardAt: null };
          room.participants[s].m2 = { unlocked: false, placed: false, attempts: 0 };
        }
      }
      pushEvent(room, 'game.reset');
      store.saveSync();
      return ok();
    }
    case 'setTeamName': {
      room.teamName = String(payload.teamName || '').trim().slice(0, 60) || room.teamName;
      pushEvent(room, 'room.renamed', { meta: { teamName: room.teamName } });
      store.save();
      return ok({ teamName: room.teamName });
    }
    case 'setScenario': {
      if (room.status !== 'open') return err('TOO_LATE');
      if (!C.SCENARIOS[payload.scenario]) return err('BAD_SCENARIO');
      room.scenario = payload.scenario;
      room.durationMs = C.SCENARIOS[payload.scenario].durationMs;
      pushEvent(room, 'room.scenario', { meta: { scenario: payload.scenario } });
      store.save();
      return ok({ scenario: room.scenario });
    }
    case 'editParticipant': {
      const p = room.participants[payload.seat];
      if (!p) return err('NO_PARTICIPANT');
      ['firstName', 'lastName', 'department', 'position'].forEach((f) => {
        if (typeof payload[f] === 'string' && payload[f].trim()) p[f] = payload[f].trim().slice(0, 60);
      });
      pushEvent(room, 'participant.edited', { seat: p.seat });
      store.save();
      return ok();
    }
    case 'removeParticipant': {
      const p = room.participants[payload.seat];
      if (!p) return err('NO_PARTICIPANT');
      delete room.participants[payload.seat];
      delete room.m1.confirmed[payload.seat];
      pushEvent(room, 'participant.removed', { seat: Number(payload.seat) });
      store.saveSync();
      return ok();
    }
    case 'rotateToken': {
      const p = room.participants[payload.seat];
      if (!p) return err('NO_PARTICIPANT');
      p.token = rand(24);
      p.connected = false;
      p.lastSeen = 0;
      pushEvent(room, 'participant.token_rotated', { seat: p.seat });
      store.saveSync();
      return ok({ token: p.token, url: '/lobby?room=' + room.code + '&token=' + p.token, seat: p.seat });
    }
    case 'skipMission': {
      const key = payload.key;
      if (key === 'm1' && !room.m1.solvedAt) { room.m1.solvedAt = now(); pushEvent(room, 'm1.solved', { meta: { forced: true } }); }
      else if (key === 'm2' && !room.m2.solvedAt) {
        room.m2.solvedAt = now();
        for (const s of SEATS) if (room.participants[s]) { room.participants[s].m2.unlocked = true; room.participants[s].m2.placed = true; }
        pushEvent(room, 'm2.solved', { meta: { forced: true } });
      } else if (key === 'm3' && !room.m3.solvedAt) { room.m3.solvedAt = now(); room.m3.finalOpenAt = now(); pushEvent(room, 'm3.solved', { meta: { forced: true } }); }
      else return err('ALREADY_SOLVED');
      store.saveSync();
      return ok();
    }
    default:
      return err('UNKNOWN_ACTION');
  }
}

/* ---------------- statistika ---------------- */

function statsFor(room) {
  const p = progressOf(room);
  const startedAt = room.startAt;
  const elapsed = room.final.solvedAt
    ? room.final.timeUsedMs
    : room.status === 'running'
      ? now() - startedAt
      : room.finalRemainingMs != null
        ? room.durationMs + room.extendedMs - room.finalRemainingMs
        : 0;

  const missionTimes = {
    m1: room.m1.solvedAt && startedAt ? room.m1.solvedAt - startedAt : null,
    m2: room.m2.solvedAt && startedAt ? room.m2.solvedAt - startedAt : null,
    m3: room.m3.solvedAt && startedAt ? room.m3.solvedAt - startedAt : null,
    final: room.final.solvedAt && startedAt ? room.final.solvedAt - startedAt : null
  };

  const participants = SEATS.map((s) => {
    const pt = room.participants[s];
    if (!pt) return { seat: s, empty: true };
    return {
      seat: s,
      fullName: pt.firstName + ' ' + pt.lastName,
      department: pt.department,
      position: pt.position,
      ready: !!pt.ready,
      online: isOnline(pt),
      lastSeen: pt.lastSeen,
      shareConfirmed: !!pt.m1.shareConfirmed,
      unlocked: !!pt.m2.unlocked,
      placed: !!pt.m2.placed,
      wrongKeys: pt.m2.attempts || 0
    };
  });

  return {
    code: room.code,
    teamName: room.teamName,
    scenario: room.scenario,
    status: room.status,
    createdAt: room.createdAt,
    startAt: room.startAt,
    endedAt: room.endedAt,
    durationMs: room.durationMs,
    extendedMs: room.extendedMs,
    remainingMs: remainingMs(room),
    elapsedMs: elapsed,
    progress: p,
    missionTimes,
    attempts: { m1: room.m1.attempts, m3: room.m3.attempts, final: room.final.attempts },
    participants,
    values: C.VALUES,
    events: room.events.slice(-150)
  };
}

module.exports = {
  SEATS,
  bindStore: (target) => store.bindExternal(target),
  createRoom,
  getRoom,
  deleteRoom,
  listRooms,
  registerParticipant,
  participantByToken,
  touch,
  isOnline,
  tick,
  remainingMs,
  progressOf,
  missionOpen,
  playerState,
  screenState,
  adminState,
  playerAction,
  adminAction,
  statsFor,
  countJoined,
  countReady,
  confirmedCount,
  unlockedCount,
  placedCount
};

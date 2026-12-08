#!/usr/bin/env node
/* TAM SİQNAL — WebSocket real-vaxt testi (Cloudflare Workers Durable Object)
   İşə salma:  node --experimental-websocket test/ws-test.mjs
   Workers üçün: BASE=http://127.0.0.1:8787
*/
const BASE = process.env.BASE || 'http://127.0.0.1:8787';
const PASSWORD = process.env.ADMIN_PASSWORD || 'siqnal2026';
const WS_BASE = BASE.replace(/^http/, 'ws');

let pass = 0, fail = 0;
const check = (n, c, x) => { if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.log('  ✗ ' + n + (x !== undefined ? ' → ' + JSON.stringify(x) : '')); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function api(path, opts = {}) {
  const headers = Object.assign({}, opts.headers || {});
  if (opts.body) headers['content-type'] = 'application/json';
  if (opts.token) headers['x-admin-token'] = opts.token;
  const res = await fetch(BASE + path, {
    method: opts.method || 'GET',
    headers,
    body: opts.body ? JSON.stringify(opts.body) : undefined
  });
  let data = null;
  try { data = await res.json(); } catch (e) { data = null; }
  return { status: res.status, data };
}

function openSocket(qs) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(WS_BASE + '/api/ws?' + qs);
    const state = { ws, messages: [], last: null, openedAt: 0 };
    const timer = setTimeout(() => reject(new Error('WS timeout: ' + qs)), 8000);
    ws.onopen = () => { clearTimeout(timer); state.openedAt = Date.now(); resolve(state); };
    ws.onerror = (e) => { clearTimeout(timer); reject(new Error('WS error: ' + qs)); };
    ws.onmessage = (ev) => {
      let msg = null;
      try { msg = JSON.parse(ev.data); } catch (e) { return; }
      state.messages.push({ at: Date.now(), msg });
      if (msg.type === 'state') state.last = msg.state;
    };
  });
}

/* müəyyən şərti gözlə */
async function waitFor(fn, timeout = 5000) {
  const started = Date.now();
  while (Date.now() - started < timeout) {
    const v = fn();
    if (v) return { value: v, ms: Date.now() - started };
    await sleep(30);
  }
  return { value: null, ms: Date.now() - started };
}

(async () => {
  console.log('\n=== TAM SİQNAL · WebSocket testi ===\n');

  console.log('1) Hazırlıq');
  const login = await api('/api/admin/login', { method: 'POST', body: { password: PASSWORD } });
  check('admin girişi', login.data && login.data.token, login.data);
  const admin = login.data.token;

  const created = await api('/api/admin/rooms', { method: 'POST', token: admin, body: { teamName: 'WS Test' } });
  const code = created.data && created.data.room && created.data.room.code;
  check('otaq yaradıldı', /^\d{6}$/.test(code || ''), code);

  const players = [];
  for (let i = 1; i <= 5; i++) {
    const r = await api('/api/register', {
      method: 'POST',
      body: { roomCode: code, firstName: 'Ad' + i, lastName: 'Soyad' + i, department: 'IT', position: 'Mühəndis' }
    });
    players.push({ seat: r.data.seat, token: r.data.token });
  }
  check('5 iştirakçı qeydiyyatdan keçdi', players.every((p) => p.token && p.seat), players.map((p) => p.seat));

  console.log('\n2) WebSocket bağlantıları (5 oyunçu + ümumi ekran + admin)');
  const sockets = [];
  sockets.push(await openSocket('room=' + code + '&role=screen'));
  for (const p of players) sockets.push(await openSocket('room=' + code + '&role=player&token=' + p.token));
  sockets.push(await openSocket('room=' + code + '&role=admin&admin=' + encodeURIComponent(admin)));
  check('7 socket açıldı', sockets.length === 7);

  const initWait = await waitFor(() => sockets.every((s) => s.last));
  check('hər socket ilk vəziyyəti aldı', initWait.value === true, initWait.ms + 'ms');
  check('ilk mesaj < 1500ms', initWait.ms < 1500, initWait.ms + 'ms');

  check('oyunçu öz məxfi kartını alır', players.every((p, i) => sockets[1 + i].last && sockets[1 + i].last.me && sockets[1 + i].last.me.seat === p.seat));
  check('admin düzgün cavabları görür', !!(sockets[6].last && sockets[6].last.admin && sockets[6].last.admin.solutions.finalCode === '48215'));
  check('ümumi ekran məxfi məlumat görmür', sockets[0].last && sockets[0].last.me === null && !sockets[0].last.admin);

  console.log('\n3) Push gecikməsi (polling yoxdur)');
  const t0 = Date.now();
  await api('/api/action', { method: 'POST', body: { room: code, token: players[0].token, type: 'ready', payload: {} } });
  const pushed = await waitFor(() => (sockets[0].last && sockets[0].last.room && sockets[0].last.room.ready >= 1 ? Date.now() - t0 : null), 4000);
  check('dəyişiklik ümumi ekrana push olundu', pushed.value !== null, pushed.value + 'ms');
  check('push gecikməsi < 800ms', pushed.value !== null && pushed.value < 800, pushed.value + 'ms');
  if (pushed.value !== null) console.log('    → ölçülən push gecikməsi: ' + pushed.value + 'ms');

  const playerSawReady = await waitFor(() => sockets[1].last && sockets[1].last.me && sockets[1].last.me.ready === true, 3000);
  check('oyunçu öz statusunu dərhal görür', playerSawReady.value === true, playerSawReady.ms + 'ms');

  console.log('\n4) Gerisayım — Durable Object alarımı (server taymeri)');
  for (let i = 1; i < 5; i++) {
    await api('/api/action', { method: 'POST', body: { room: code, token: players[i].token, type: 'ready', payload: {} } });
  }
  const countdown = await waitFor(() => sockets.every((s) => s.last && s.last.room && s.last.room.status === 'countdown'), 5000);
  check('5/5 hazır → gerisayım başladı', countdown.value === true, countdown.ms + 'ms');

  const t1 = Date.now();
  const autoStart = await waitFor(
    () => sockets.every((s) => s.last && s.last.room && s.last.room.status === 'running'),
    14000
  );
  check('alarım oyunu avtomatik başlatdı', autoStart.value === true, autoStart.ms + 'ms');
  check('heç bir HTTP sorğusu olmadan başladı', Date.now() - t1 < 13000, Date.now() - t1 + 'ms');

  console.log('\n5) Missiya, hərəkət və taymer');
  const missions = await waitFor(() => players.every((_, i) => sockets[1 + i].last.m1 && sockets[1 + i].last.m1.open === true), 4000);
  check('hər oyunçuya missiya 1 açıldı', missions.value === true);

  const t2 = Date.now();
  await api('/api/action', { method: 'POST', body: { room: code, token: players[1].token, type: 'm1.confirmShare', payload: {} } });
  const shareSeen = await waitFor(() => {
    const st = sockets[6].last && sockets[6].last.admin;
    const p = st && st.participants ? st.participants.find((x) => x.seat === players[1].seat) : null;
    return p && p.shareConfirmed === true ? Date.now() - t2 : null;
  }, 4000);
  check('admin paylaşım təsdiqini dərhal görür', shareSeen.value !== null, shareSeen.value + 'ms');

  const timerA = sockets[0].last.room.remainingMs;
  await sleep(1300);
  await api('/api/action', { method: 'POST', body: { room: code, token: players[2].token, type: 'm1.confirmShare', payload: {} } });
  const timerMoved = await waitFor(() => {
    const st = sockets[0].last.room;
    return st && st.remainingMs < timerA ? timerA - st.remainingMs : null;
  }, 3000);
  check('server taymeri real vaxtda azalır', timerMoved.value !== null && timerMoved.value > 800, timerA + ' → ' + (timerMoved.value !== null ? timerA - timerMoved.value + 'ms azaldı' : '—'));

  console.log('\n6) Admin idarəetməsi və bağlantı bərpası');
  const endsBefore = sockets[0].last.room.endsAt;
  await api('/api/admin/room', { method: 'POST', token: admin, body: { code, action: 'extend', payload: { minutes: 2 } } });
  const extended = await waitFor(() => (sockets[0].last.room.endsAt > endsBefore ? sockets[0].last.room.endsAt - endsBefore : null), 4000);
  check('əlavə vaxt bütün cihazlara ötürüldü', extended.value !== null && extended.value >= 119000, extended.value);

  sockets[2].ws.close();
  const offline = await waitFor(() => {
    const st = sockets[6].last && sockets[6].last.admin;
    const p = st && st.participants ? st.participants.find((x) => x.seat === players[1].seat) : null;
    return p && p.online === false ? true : null;
  }, 5000);
  check('bağlantı kəsilməsi admin paneldə görünür', offline.value === true, offline.ms + 'ms');

  const reconnected = await openSocket('room=' + code + '&role=player&token=' + players[1].token);
  const gotState = await waitFor(() => (reconnected.last ? true : null), 4000);
  check('yenidən qoşulma uğurlu', gotState.value === true, gotState.ms + 'ms');
  const onlineAgain = await waitFor(() => {
    const st = sockets[6].last.admin;
    const p = st && st.participants ? st.participants.find((x) => x.seat === players[1].seat) : null;
    return p && p.online === true ? true : null;
  }, 4000);
  check('yenidən qoşulma admin paneldə əks olunur', onlineAgain.value === true, onlineAgain.ms + 'ms');
  sockets.push(reconnected);

  console.log('\n7) Təmizlik');
  for (const s of sockets) { try { s.ws.close(); } catch (e) {} }
  await sleep(300);
  const del = await api('/api/admin/room?code=' + code, { method: 'DELETE', token: admin });
  check('otaq silindi', del.status === 200 && del.data && del.data.ok, del.data);
  const gone = await api('/api/room?code=' + code);
  check('silinmiş otaq 404 qaytarır', gone.status === 404, gone.status);

  console.log('\n─────────────────────────────');
  console.log(' WebSocket testi: ' + pass + ' keçdi, ' + fail + ' uğursuz');
  console.log('─────────────────────────────\n');
  process.exit(fail ? 1 : 0);
})().catch((e) => {
  console.error('TEST XƏTASI:', e && e.message);
  process.exit(1);
});

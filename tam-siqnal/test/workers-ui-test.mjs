#!/usr/bin/env node
/* TAM SİQNAL — Workers/WebSocket üzərində brauzer testi (yüngül: 2 səhifə)
   Məqsəd: real UI-ın WebSocket ilə canlı işlədiyini yoxlamaq
   İşə salma: BASE=http://127.0.0.1:8787 PLAYWRIGHT_BROWSERS_PATH=... node test/workers-ui-test.mjs
*/
import { chromium } from 'playwright';

const BASE = process.env.BASE || 'http://127.0.0.1:8787';
const PASSWORD = process.env.ADMIN_PASSWORD || 'siqnal2026';
const SHOTS = process.env.SHOTS || '/tmp/shots-wui';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let pass = 0, fail = 0;
const check = (n, c, x) => { if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.log('  ✗ ' + n + (x !== undefined ? ' → ' + JSON.stringify(x) : '')); } };

async function api(path, opts = {}) {
  const headers = {};
  if (opts.body) headers['content-type'] = 'application/json';
  if (opts.token) headers['x-admin-token'] = opts.token;
  const res = await fetch(BASE + path, {
    method: opts.method || 'GET',
    headers,
    body: opts.body ? JSON.stringify(opts.body) : undefined
  });
  let data = null;
  try { data = await res.json(); } catch (e) {}
  return { status: res.status, data };
}

(async () => {
  console.log('\n=== TAM SİQNAL · Workers brauzer testi ===\n');

  const login = await api('/api/admin/login', { method: 'POST', body: { password: PASSWORD } });
  const admin = login.data.token;
  const room = await api('/api/admin/rooms', { method: 'POST', token: admin, body: { teamName: 'Ekran Testi' } });
  const code = room.data.room.code;
  console.log('Otaq:', code);

  const players = [];
  for (let i = 1; i <= 5; i++) {
    const r = await api('/api/register', {
      method: 'POST',
      body: { roomCode: code, firstName: 'İştirakçı' + i, lastName: 'Test', department: 'IT', position: 'Mühəndis' }
    });
    players.push({ seat: r.data.seat, token: r.data.token, firstName: 'İştirakçı' + i, lastName: 'Test', department: 'IT', position: 'Mühəndis' });
  }
  check('5 iştirakçı API ilə qeydiyyatdan keçdi', players.length === 5);

  const browser = await chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--disable-software-rasterizer'] });
  const errors = [];

  /* --- ümumi ekran --- */
  const screenCtx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const screen = await screenCtx.newPage();
  screen.on('pageerror', (e) => errors.push('screen: ' + e.message));
  screen.on('console', (m) => { if (m.type() === 'error') errors.push('screen: ' + m.text()); });
  await screen.goto(BASE + '/screen?room=' + code, { waitUntil: 'domcontentloaded' });
  await sleep(1200);
  check('ümumi ekran açıldı', await screen.isVisible('#screenHost') || await screen.isVisible('#viewLobby'));
  check('ekranda JS xətası yoxdur', errors.filter((e) => e.startsWith('screen:')).length === 0, errors.filter((e) => e.startsWith('screen:'))[0]);

  const readyBefore = (await screen.textContent('#readyCounter') || '').replace(/\s+/g, '');
  const t0 = Date.now();
  await api('/api/action', { method: 'POST', body: { room: code, token: players[0].token, type: 'ready', payload: {} } });
  await screen.waitForFunction(
    (prev) => (document.querySelector('#readyCounter') || {}).textContent.replace(/\s+/g, '') !== prev,
    readyBefore,
    { timeout: 5000 }
  );
  const pushMs = Date.now() - t0;
  check('ekran WebSocket ilə canlı yeniləndi', pushMs < 1500, pushMs + 'ms');
  console.log('    → ekran yenilənmə gecikməsi: ' + pushMs + 'ms');

  /* --- oyunçu səhifəsi --- */
  const pctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await pctx.addInitScript((data) => {
    try { localStorage.setItem('ts_player_' + data.room, JSON.stringify(data.session)); } catch (e) {}
  }, { room: code, session: players[0] });
  const page = await pctx.newPage();
  page.on('pageerror', (e) => errors.push('play: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('play: ' + m.text()); });
  await page.goto(BASE + '/play?room=' + code, { waitUntil: 'domcontentloaded' });
  await sleep(1500);
  check('oyunçu ekranı açıldı', await page.isVisible('body'));
  check('oyunçuda JS xətası yoxdur', errors.filter((e) => e.startsWith('play:')).length === 0, errors.filter((e) => e.startsWith('play:'))[0]);
  const lobbyRedirect = await page.evaluate(() => location.pathname);
  check('oyun başlamamış oyunçu gözləmə otağına yönləndirilir', lobbyRedirect === '/lobby', lobbyRedirect);

  /* --- hamı hazır → gerisayım → missiya 1 --- */
  for (let i = 1; i < 5; i++) {
    await api('/api/action', { method: 'POST', body: { room: code, token: players[i].token, type: 'ready', payload: {} } });
  }
  const started = await (async () => {
    const t = Date.now();
    while (Date.now() - t < 20000) {
      const st = await api('/api/state?room=' + code + '&role=screen');
      if (st.data && st.data.state && st.data.state.room.status === 'running') return Date.now() - t;
      await sleep(250);
    }
    return null;
  })();
  check('oyun avtomatik başladı (alarım)', started !== null, started + 'ms');

  // oyun başlayanda tətbiq özü /play səhifəsinə keçir
  await page.waitForURL(/\/play\?room=/, { timeout: 15000 }).catch(() => {});
  check('oyun başlayanda oyunçu missiya ekranına keçdi', /\/play/.test(page.url()), page.url());
  await sleep(1500);
  const station = (await page.textContent('#cardStation').catch(() => '')) || '';
  check('fərdi məxfi kart görünür', station.trim().length > 0, station);

  // kartlar 3 saniyə intervalla açılır
  let orderCount = 0;
  for (let i = 0; i < 30; i++) {
    orderCount = await page.locator('#orderList .order-item').count();
    if (orderCount === 5) break;
    await sleep(500);
  }
  check('missiya 1 sıralama kartı gəldi', orderCount === 5, orderCount);
  const timerText = (await page.textContent('#finalTimer').catch(() => '')) || '';
  check('oyunçu ekranında taymer var', timerText.trim().length > 0, timerText);

  await page.screenshot({ path: SHOTS + '/m1-telefon.png' });
  await screen.screenshot({ path: SHOTS + '/umumi-ekran-oyun.png' });

  const liveUpdate = await (async () => {
    const before = (await screen.textContent('#bigPct').catch(() => '')) || '';
    await api('/api/action', { method: 'POST', body: { room: code, token: players[1].token, type: 'm1.confirmShare', payload: {} } });
    const t = Date.now();
    while (Date.now() - t < 5000) {
      const now = (await screen.textContent('#bigPct').catch(() => '')) || '';
      const prog = await page.textContent('#confirmCount').catch(() => '');
      if (now !== before || (prog || '').trim() !== '') return Date.now() - t;
      await sleep(100);
    }
    return null;
  })();
  check('hadisə hər iki ekranda canlı əks olunur', liveUpdate !== null, liveUpdate + 'ms');

  check('ümumi ekranda JS xətası yoxdur (oyun zamanı)', errors.filter((e) => e.startsWith('screen:')).length === 0, errors.filter((e) => e.startsWith('screen:'))[0]);

  await browser.close();
  await api('/api/admin/room?code=' + code, { method: 'DELETE', token: admin });

  console.log('\n─────────────────────────────');
  console.log(' Workers UI testi: ' + pass + ' keçdi, ' + fail + ' uğursuz');
  console.log('─────────────────────────────\n');
  process.exit(fail ? 1 : 0);
})().catch((e) => {
  console.error('TEST XƏTASI:', e && e.message);
  process.exit(1);
});

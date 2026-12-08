#!/usr/bin/env node
/* Yenidən qoşulma axını: iştirakçı sessiyasını itirdikdə aparıcı link yaradır */
import { chromium } from 'playwright';

const BASE = process.env.BASE || 'http://127.0.0.1:3000';
const PW = process.env.ADMIN_PASSWORD || 'siqnal2026';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let pass = 0, fail = 0;
const check = (n, c, x) => { if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.log('  ✗ ' + n + (x ? ' → ' + x : '')); } };

async function api(path, opts = {}) {
  const res = await fetch(BASE + path, {
    method: opts.method || 'GET',
    headers: Object.assign({ 'content-type': 'application/json' }, opts.token ? { 'x-admin-token': opts.token } : {}),
    body: opts.body ? JSON.stringify(opts.body) : undefined
  });
  return res.json();
}

(async () => {
  const browser = await chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--disable-software-rasterizer'] });
  const login = await api('/api/admin/login', { method: 'POST', body: { password: PW } });
  const token = login.token;
  const room = await api('/api/admin/rooms', { method: 'POST', token, body: { teamName: 'Reconnect Test' } });
  const code = room.room.code;
  const reg = await api('/api/register', {
    method: 'POST',
    body: { roomCode: code, firstName: 'Səbinə', lastName: 'Kərimova', department: 'Şəbəkə', position: 'Mühəndis' }
  });

  const ctx1 = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const p1 = await ctx1.newPage();
  await p1.goto(BASE + '/', { waitUntil: 'domcontentloaded' });
  await p1.evaluate(([c, t]) => localStorage.setItem('ts_player_' + c, JSON.stringify({ token: t, seat: 1 })), [code, reg.token]);
  await p1.goto(BASE + '/lobby?room=' + code, { waitUntil: 'domcontentloaded' });
  await sleep(1200);
  check('iştirakçı gözləmə otağına qoşuldu', (await p1.textContent('#mySeatText')).includes('01'));

  // sessiya itdi (yeni cihaz / storage təmizləndi)
  await ctx1.clearCookies();
  const ctx2 = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const p2 = await ctx2.newPage();

  await p2.goto(BASE + '/admin', { waitUntil: 'domcontentloaded' });
  await p2.evaluate((t) => localStorage.setItem('ts_admin', t), token);
  await p2.goto(BASE + '/admin?room=' + code, { waitUntil: 'domcontentloaded' });
  await sleep(1400);
  await p2.waitForSelector('[data-rotate="1"]', { timeout: 10000 });

  const rotate = await api('/api/admin/room', { method: 'POST', token, body: { code, action: 'rotateToken', payload: { seat: 1 } } });
  check('aparıcı yeni qoşulma linki aldı', !!(rotate.url && rotate.url.includes('token=')), JSON.stringify(rotate));

  const ctx3 = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const p3 = await ctx3.newPage();
  await p3.goto(BASE + rotate.url, { waitUntil: 'domcontentloaded' });
  await sleep(1500);
  check('yeni linklə eyni iştirakçı nömrəsi bərpa olundu',
    (await p3.textContent('#mySeatText')).includes('01'), await p3.textContent('#mySeatText'));
  const seatName = await p3.textContent('.seat--me');
  check('iştirakçının adı qorunub', seatName.includes('Səbinə'), seatName);
  check('hazır düyməsi işləyir', await p3.isEnabled('#readyBtn'));

  await p3.click('#readyBtn');
  await sleep(700);
  const st = await api('/api/state?room=' + code + '&role=screen');
  check('yenidən qoşulan iştirakçı hazır statusuna keçdi', st.state.room.ready === 1, st.state.room.ready);

  // köhnə token artıq işləməməlidir
  const old = await api('/api/state?room=' + code + '&role=player&token=' + reg.token);
  check('köhnə token etibarsızdır', old.error === 'INVALID_TOKEN', JSON.stringify(old).slice(0, 80));

  await browser.close();
  console.log('\n─────────────────────────────');
  console.log(' Reconnect testi: ' + pass + ' keçdi, ' + fail + ' uğursuz');
  console.log('─────────────────────────────\n');
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });

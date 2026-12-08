#!/usr/bin/env node
/* Tam Siqnal — responsivlik / üfüqi sürüşmə testi (390 / 768 / 1440 / 1920) */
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

async function measure(page, label) {
  const r = await page.evaluate(() => {
    const vw = document.documentElement.clientWidth;
    const out = [];
    document.querySelectorAll('body *').forEach((el) => {
      const st = getComputedStyle(el);
      if (st.position === 'fixed' || st.visibility === 'hidden' || st.display === 'none') return;
      const b = el.getBoundingClientRect();
      if (b.width > 0 && (b.right > vw + 2 || b.left < -2)) {
        out.push(el.tagName + '.' + String(el.className).slice(0, 40) + ' w=' + Math.round(b.width) + ' right=' + Math.round(b.right));
      }
    });
    return { sw: document.documentElement.scrollWidth, vw, out: out.slice(0, 5) };
  });
  check(label + ' — üfüqi sürüşmə yoxdur (' + r.vw + 'px)', r.sw <= r.vw + 2, JSON.stringify(r.out));
}

(async () => {
  const browser = await chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--disable-software-rasterizer'] });
  const login = await api('/api/admin/login', { method: 'POST', body: { password: PW } });
  const token = login.token;

  for (const vp of [{ w: 390, h: 844, name: 'mobil' }, { w: 768, h: 1024, name: 'planşet' }, { w: 1440, h: 900, name: 'desktop' }, { w: 1920, h: 1080, name: 'meeting room' }]) {
    console.log('\n=== ' + vp.name + ' (' + vp.w + 'px) ===');
    const ctx = await browser.newContext({ viewport: { width: vp.w, height: vp.h } });
    const page = await ctx.newPage();

    const room = await api('/api/admin/rooms', { method: 'POST', token, body: { teamName: 'Responsiv Test' } });
    const code = room.room.code;
    const players = [];
    for (let i = 1; i <= 5; i++) {
      const r = await api('/api/register', { method: 'POST', body: { roomCode: code, firstName: 'Ad' + i, lastName: 'Soyad' + i, department: 'Şəbəkə Əməliyyatları', position: 'Mühəndis' } });
      players.push(r);
    }
    await page.goto(BASE + '/', { waitUntil: 'domcontentloaded' });
    await page.evaluate(([c, t]) => localStorage.setItem('ts_player_' + c, JSON.stringify({ token: t, seat: 1, name: 'Ad1 Soyad1' })), [code, players[0].token]);
    await page.evaluate((t) => localStorage.setItem('ts_admin', t), token);

    await page.goto(BASE + '/', { waitUntil: 'domcontentloaded' }); await sleep(400); await measure(page, 'ana səhifə');
    await page.goto(BASE + '/register?room=' + code, { waitUntil: 'domcontentloaded' }); await sleep(400); await measure(page, 'qeydiyyat');
    await page.goto(BASE + '/lobby?room=' + code, { waitUntil: 'domcontentloaded' }); await sleep(700); await measure(page, 'gözləmə otağı');

    for (const p of players) await api('/api/action', { method: 'POST', body: { room: code, token: p.token, type: 'ready' } });
    await sleep(5600);

    await page.goto(BASE + '/play?room=' + code, { waitUntil: 'domcontentloaded' });
    await sleep(1600); await measure(page, 'missiya 1');

    for (const p of players) await api('/api/action', { method: 'POST', body: { room: code, token: p.token, type: 'm1.confirmShare' } });
    await api('/api/action', { method: 'POST', body: { room: code, token: players[0].token, type: 'm1.submit', payload: { code: '73826' } } });
    await sleep(1600); await measure(page, 'missiya 2');

    const ownKeys = ['7318', '2641', '5830', '9174', '4062'];
    for (let i = 0; i < 5; i++) {
      await api('/api/action', { method: 'POST', body: { room: code, token: players[i].token, type: 'm2.unlock', payload: { key: ownKeys[i] } } });
      await api('/api/action', { method: 'POST', body: { room: code, token: players[i].token, type: 'm2.place' } });
    }
    await sleep(1600); await measure(page, 'missiya 3');

    await api('/api/action', { method: 'POST', body: { room: code, token: players[0].token, type: 'm3.route', payload: { route: ['A', 'C', 'E', 'F', 'H'] } } });
    await sleep(1600); await measure(page, 'final paneli');

    await api('/api/action', { method: 'POST', body: { room: code, token: players[0].token, type: 'final.submit', payload: { code: '48215' } } });
    await sleep(1600); await measure(page, 'uğur ekranı');

    await page.goto(BASE + '/screen?room=' + code, { waitUntil: 'domcontentloaded' }); await sleep(900); await measure(page, 'ümumi ekran');
    await page.goto(BASE + '/results?room=' + code, { waitUntil: 'domcontentloaded' }); await sleep(900); await measure(page, 'nəticə');
    await page.goto(BASE + '/stats?room=' + code, { waitUntil: 'domcontentloaded' }); await sleep(1000); await measure(page, 'statistika');
    await page.goto(BASE + '/admin', { waitUntil: 'domcontentloaded' }); await sleep(1200); await measure(page, 'admin paneli');

    await ctx.close();
  }

  await browser.close();
  console.log('\n─────────────────────────────');
  console.log(' Responsiv test: ' + pass + ' keçdi, ' + fail + ' uğursuz');
  console.log('─────────────────────────────\n');
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });

#!/usr/bin/env node
/* Tam Siqnal — brauzerdə tam UI testi (5 iştirakçı + ümumi ekran + admin) */
import { chromium } from 'playwright';
import fs from 'fs';

const BASE = process.env.BASE || 'http://127.0.0.1:3000';
const PW = process.env.ADMIN_PASSWORD || 'siqnal2026';
const SHOTS = process.env.SHOTS || '/home/user/test/screens';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let pass = 0, fail = 0;
const errors = [];
function check(name, cond, extra) {
  if (cond) { pass++; console.log('  ✓ ' + name); }
  else { fail++; console.log('  ✗ ' + name + (extra ? ' → ' + extra : '')); }
}

(async () => {
  fs.mkdirSync(SHOTS, { recursive: true });

  const browser = await chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--disable-software-rasterizer'] });

  const adminCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const admin = await adminCtx.newPage();
  admin.on('console', (m) => { if (m.type() === 'error') errors.push('admin: ' + m.text()); });
  admin.on('pageerror', (e) => errors.push('admin pageerror: ' + e.message));

  console.log('\n1) Admin paneli — giriş və otaq yaratma');
  await admin.goto(BASE + '/admin', { waitUntil: 'domcontentloaded' });
  await admin.fill('#password', PW);
  await admin.click('#loginBtn');
  await admin.waitForSelector('#panelView:not(.hide)', { timeout: 10000 });
  check('admin girişi uğurlu', true);

  await admin.fill('#newTeamName', 'Şəbəkə Qəhrəmanları');
  await admin.selectOption('#newScenario', 'standard');
  await admin.click('#createRoomBtn');
  await admin.waitForSelector('.code-big', { state: 'visible' });
  await sleep(700);
  const roomCode = (await admin.textContent('#aCode')).trim();
  check('otaq kodu göstərilir: ' + roomCode, /^\d{6}$/.test(roomCode));
  await admin.waitForSelector('#aQr[src*="api/qr"]');
  check('QR kod yükləndi', true);
  await admin.screenshot({ path: SHOTS + '/07-admin.png', fullPage: true });

  console.log('\n2) Ana səhifə və qeydiyyat');
  const players = [];
  for (let i = 1; i <= 5; i++) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    page.on('console', (m) => { if (m.type() === 'error') errors.push('p' + i + ': ' + m.text()); });
    page.on('pageerror', (e) => errors.push('p' + i + ' pageerror: ' + e.message));
    players.push({ ctx, page });
  }

  const p1 = players[0].page;
  await p1.goto(BASE + '/', { waitUntil: 'domcontentloaded' });
  check('ana səhifə başlığı', (await p1.textContent('.hero__title')).trim() === 'TAM SİQNAL');
  await p1.screenshot({ path: SHOTS + '/01-home.png', fullPage: false });

  await p1.goto(BASE + '/register?room=' + roomCode, { waitUntil: 'domcontentloaded' });
  check('qeydiyyat səhifəsi açıldı', await p1.isVisible('#regForm'));
  check('BAŞLA başlanğıcda deaktivdir', await p1.isDisabled('#startBtn'));
  await p1.screenshot({ path: SHOTS + '/02-register.png', fullPage: false });

  const names = [
    ['Aysel', 'Məmmədova', 'Şəbəkə Əməliyyatları', 'Şəbəkə mühəndisi'],
    ['Rəşad', 'Əliyev', 'Kibertəhlükəsizlik', 'Analitik'],
    ['Nərmin', 'Quliyeva', 'Müştəri Təcrübəsi', 'Mütəxəssis'],
    ['Tural', 'Həsənli', 'IT İnfrastruktur', 'Sistem administratoru'],
    ['Leyla', 'İsmayılova', 'Biznes İnkişaf', 'Menecer']
  ];

  for (let i = 0; i < 5; i++) {
    const page = players[i].page;
    if (i > 0) {
      await page.goto(BASE + '/register?room=' + roomCode, { waitUntil: 'domcontentloaded' });
    }
    await page.fill('#firstName', names[i][0]);
    await page.fill('#lastName', names[i][1]);
    await page.fill('#department', names[i][2]);
    await page.fill('#position', names[i][3]);
    if (i === 0) await page.fill('#roomCode', roomCode);
    await sleep(200);
    check('iştirakçı ' + (i + 1) + ': BAŞLA aktivdir', !(await page.isDisabled('#startBtn')));
    await page.click('#startBtn');
    await page.waitForURL(/\/lobby\?room=/, { timeout: 10000 });
  }
  check('5 iştirakçı gözləmə otağına yönləndi', true);

  console.log('\n3) Gözləmə otağı və gerisayım');
  await players[0].page.waitForSelector('.seat--me');
  await sleep(600);
  const seatsCount = await players[0].page.locator('.seat').count();
  check('5 iştirakçı bloku göstərilir', seatsCount === 5, String(seatsCount));
  const counter = (await players[0].page.textContent('#counterNum')).trim();
  check('göstərici 5/5', counter === '5', counter);
  await players[0].page.screenshot({ path: SHOTS + '/03-lobby.png', fullPage: false });

  for (const p of players) {
    await p.page.click('#readyBtn');
    await sleep(250);
  }
  await sleep(900);
  const overlayVisible = await players[0].page.isVisible('#countdownOverlay');
  check('hamı hazır olduqda gerisayım başladı', overlayVisible);
  await players[0].page.screenshot({ path: SHOTS + '/04-countdown.png' });

  for (const p of players) {
    await p.page.waitForURL(/\/play\?room=/, { timeout: 15000 });
  }
  check('bütün cihazlar oyun ekranına keçdi', true);

  console.log('\n4) Oyun — missiya 1');
  await players[0].page.waitForSelector('#stageM1.is-active', { timeout: 15000 });
  await sleep(1200);
  await players[0].page.screenshot({ path: SHOTS + '/05-mission1.png', fullPage: true });
  check('missiya 1 bütün cihazlarda açıldı', await players[4].page.isVisible('#stageM1.is-active'));

  await sleep(4500);
  const cardText = await players[0].page.textContent('#cardStation');
  check('məxfi kart göstərilir: ' + cardText.trim(), /STANSİYA A/.test(cardText));
  check('kart kilidi açıldı', await players[0].page.isVisible('#cardOpen'));

  // sıralamanı düzgün qur (A E D B C) — ▲▼ düymələri ilə
  const desired = ['A', 'E', 'D', 'B', 'C'];
  for (let target = 0; target < 5; target++) {
    const items = players[0].page.locator('#orderList .order-item');
    let cur = await items.evaluateAll((els) => els.map((e) => e.getAttribute('data-station')));
    const from = cur.indexOf(desired[target]);
    if (from === target) continue;
    const moveUpClicks = from - target;
    for (let k = 0; k < moveUpClicks; k++) {
      const el = players[0].page.locator('#orderList .order-item').nth(from - k);
      await el.locator('[data-move="-1"]').click();
      await sleep(220);
    }
  }
  await sleep(600);
  const order = await players[0].page.locator('#orderList .order-item').evaluateAll((els) => els.map((e) => e.getAttribute('data-station')));
  check('sıralama A→E→D→B→C oldu: ' + order.join('→'), order.join('') === 'AEDBC', order.join(''));

  // kanalları düzgün seç (A:X B:Y C:X D:Y E:Y)
  const channelNeed = { A: 'X', B: 'Y', C: 'X', D: 'Y', E: 'Y' };
  for (const st of Object.keys(channelNeed)) {
    const item = players[0].page.locator('#orderList .order-item[data-station="' + st + '"]');
    await item.locator('[data-set-ch="' + channelNeed[st] + '"]').click();
    await sleep(250);
  }
  await sleep(700);
  const codeShown = await players[0].page.locator('#codeCells .digit-code__cell').evaluateAll((els) => els.map((e) => e.textContent).join(''));
  check('kod paneli 73826 göstərir: ' + codeShown, codeShown === '73826', codeShown);

  for (const p of players) {
    await p.page.click('#shareBtn');
    await sleep(220);
  }
  await sleep(500);
  const confirmTxt = await players[0].page.textContent('#confirmCount');
  check('5 paylaşım təsdiqi', confirmTxt.trim() === '5', confirmTxt);
  check('kod göndərmə düyməsi aktivdir', !(await players[0].page.isDisabled('#submitCode')));
  await players[0].page.screenshot({ path: SHOTS + '/05b-mission1-panel.png', fullPage: true });

  await players[0].page.click('#submitCode');
  await players[0].page.waitForSelector('#stageM2.is-active', { timeout: 20000 });
  await sleep(1500);
  check('missiya 2 avtomatik açıldı (bütün cihazlarda)', await players[3].page.isVisible('#stageM2.is-active'));

  console.log('\n5) Oyun — missiya 2');
  await players[0].page.screenshot({ path: SHOTS + '/06-mission2.png', fullPage: true });
  const ownKeys = ['7318', '2641', '5830', '9174', '4062'];
  const heldKey = await players[0].page.textContent('#heldKey');
  check('iştirakçı 1 başqasının açarını görür (2641)', heldKey.trim() === '2641', heldKey);

  await players[0].page.fill('#moduleKey', '1234');
  await players[0].page.click('#unlockBtn');
  await sleep(600);
  check('yanlış açar modulu açmır', await players[0].page.isVisible('#moduleLocked'));
  await sleep(300);

  for (let i = 0; i < 5; i++) {
    await players[i].page.fill('#moduleKey', ownKeys[i]);
    await players[i].page.click('#unlockBtn');
    await sleep(500);
    check('iştirakçı ' + (i + 1) + ' modulu açıldı', await players[i].page.isVisible('#moduleUnlocked'));
  }
  await sleep(600);
  const placedBefore = (await players[0].page.textContent('#placedCount')).trim();
  check('xəritə hələ boşdur (' + placedBefore + '/5)', placedBefore === '0', placedBefore);

  for (let i = 0; i < 5; i++) {
    await players[i].page.click('#placeBtn');
    await sleep(350);
  }
  await players[0].page.waitForSelector('#stageM3.is-active', { timeout: 20000 });
  await sleep(1500);
  check('xəritə tamamlandı, missiya 3 açıldı', await players[2].page.isVisible('#stageM3.is-active'));
  await players[0].page.screenshot({ path: SHOTS + '/08-mission3.png', fullPage: true });

  console.log('\n6) Oyun — missiya 3');
  const pct = (await players[0].page.textContent('#progressPct')).trim();
  check('bərpa göstəricisi 66%', pct === '66%', pct);

  // yanlış marşrut: A → B
  await players[0].page.click('#map3 .map-node[data-node="A"]');
  await sleep(400);
  await players[0].page.click('#map3 .map-node[data-node="B"]');
  await sleep(600);
  const chips1 = await players[0].page.locator('#routeChips .route-chip').count();
  check('marşrut addımları yığılır (A→B)', chips1 === 2, String(chips1));
  await players[0].page.click('#resetRoute');
  await sleep(700);

  for (const st of ['A', 'C', 'E', 'F', 'H']) {
    await players[0].page.click('#map3 .map-node[data-node="' + st + '"]');
    await sleep(450);
  }
  await players[0].page.waitForSelector('#stageFinal.is-active', { timeout: 20000 });
  check('alternativ marşrut qəbul edildi, final paneli açıldı', await players[4].page.isVisible('#stageFinal.is-active'));

  console.log('\n7) Final kodu və uğur');
  await sleep(1200);
  await players[0].page.screenshot({ path: SHOTS + '/09-final.png', fullPage: true });
  await players[0].page.click('#keypad button:has-text("4")');
  await sleep(200);
  await players[0].page.click('#keypad button:has-text("8")');
  await sleep(200);
  await players[0].page.click('#keypad button:has-text("2")');
  await sleep(200);
  await players[0].page.click('#keypad button:has-text("1")');
  await sleep(200);
  await players[0].page.click('#keypad button:has-text("5")');
  await players[0].page.waitForSelector('#stageSuccess.is-active', { timeout: 20000 });
  await sleep(2000);
  check('uğur ekranı bütün cihazlarda', await players[3].page.isVisible('#stageSuccess.is-active'));
  const successText = await players[0].page.textContent('#stageSuccess h1');
  check('"ŞƏBƏKƏ BƏRPA OLUNDU" mesajı görünür', /ŞƏBƏKƏ BƏRPA OLUNDU/.test(successText));
  await players[0].page.screenshot({ path: SHOTS + '/10-success.png', fullPage: true });

  console.log('\n8) Ümumi ekran, nəticə və statistika');
  const screenCtx = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
  const screenPage = await screenCtx.newPage();
  screenPage.on('pageerror', (e) => errors.push('screen pageerror: ' + e.message));
  await screenPage.goto(BASE + '/screen?room=' + roomCode, { waitUntil: 'domcontentloaded' });
  await sleep(1200);
  check('ümumi ekran uğur vəziyyətini göstərir', await screenPage.isVisible('#viewSuccess:not(.hide)'));
  await screenPage.screenshot({ path: SHOTS + '/11-screen.png' });

  const resPage = await adminCtx.newPage();
  await resPage.goto(BASE + '/results?room=' + roomCode, { waitUntil: 'domcontentloaded' });
  await sleep(900);
  check('nəticə səhifəsi 100% göstərir', (await resPage.textContent('#resTitle')).includes('TAM SİQNAL'));
  await resPage.screenshot({ path: SHOTS + '/12-results.png', fullPage: true });

  const statsPage = await adminCtx.newPage();
  await statsPage.goto(BASE + '/stats?room=' + roomCode, { waitUntil: 'domcontentloaded' });
  await sleep(900);
  check('statistika hesabatı avtomatik açıldı (admin sessiyası)', await statsPage.isVisible('#report:not(.hide)'));
  await statsPage.screenshot({ path: SHOTS + '/13-stats.png', fullPage: true });

  console.log('\n9) Dil keçidi və mobil uyğunluq');
  const p2 = players[1].page;
  await p2.click('[data-lang-btn="en"]');
  await sleep(600);
  const enTitle = await p2.textContent('#stageSuccess h1');
  check('ingilis dilinə keçid işləyir', /NETWORK RESTORED/.test(enTitle), enTitle);
  await p2.screenshot({ path: SHOTS + '/14-en.png' });

  // mobil görünüş yoxlaması
  const vp = await players[0].page.evaluate(() => ({ scrollW: document.documentElement.scrollWidth, clientW: document.documentElement.clientWidth }));
  check('mobil ekranda üfüqi sürüşmə yoxdur', vp.scrollW <= vp.clientW + 2, JSON.stringify(vp));

  console.log('\n10) Konsol xətaları');
  check('heç bir JS xətası yoxdur', errors.length === 0, errors.slice(0, 5).join(' | '));

  await browser.close();
  console.log('\n─────────────────────────────');
  console.log(' UI testi: ' + pass + ' keçdi, ' + fail + ' uğursuz');
  console.log('─────────────────────────────\n');
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error('TEST XƏTASI:', e.message); process.exit(1); });

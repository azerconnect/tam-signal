#!/usr/bin/env node
/* Tam Siqnal — tam oyun axınının avtomatik testi (server işləməlidir) */
const BASE = process.env.BASE || 'http://127.0.0.1:3000';
const PASSWORD = process.env.ADMIN_PASSWORD || 'siqnal2026';

let pass = 0, fail = 0;
function check(name, cond, extra) {
  if (cond) { pass++; console.log('  ✓ ' + name); }
  else { fail++; console.log('  ✗ ' + name + (extra ? ' → ' + JSON.stringify(extra) : '')); }
}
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

(async () => {
  console.log('\n=== TAM SİQNAL · axın testi ===\n');

  console.log('1) Admin girişi və otaq yaratma');
  const login = await api('/api/admin/login', { method: 'POST', body: { password: PASSWORD } });
  check('admin parolu qəbul edildi', login.data && login.data.ok, login.data);
  const token = login.data.token;
  const badLogin = await api('/api/admin/login', { method: 'POST', body: { password: 'wrong' } });
  check('yanlış parol rədd edildi', badLogin.status === 401);

  const roomRes = await api('/api/admin/rooms', { method: 'POST', token, body: { teamName: 'Test Komanda', scenario: 'standard' } });
  const code = roomRes.data.room.code;
  check('otaq kodu 6 rəqəmlidir', /^\d{6}$/.test(code), code);

  const unauth = await api('/api/admin/rooms');
  check('admin API parolsuz bağlıdır', unauth.status === 401);

  console.log('\n2) Qeydiyyat (atomik nömrələmə, 6-cı iştirakçı bloklanır)');
  const players = [];
  for (let i = 1; i <= 5; i++) {
    const r = await api('/api/register', {
      method: 'POST',
      body: { roomCode: code, firstName: 'Ad' + i, lastName: 'Soyad' + i, department: 'Şəbəkə', position: 'Mühəndis ' + i }
    });
    if (r.data && r.data.ok) players.push({ seat: r.data.seat, token: r.data.token });
  }
  check('5 iştirakçı qeydiyyatdan keçdi', players.length === 5, players.length);
  check('nömrələr 1..5 ardıcıldır', players.map((p) => p.seat).join(',') === '1,2,3,4,5', players.map((p) => p.seat));
  const sixth = await api('/api/register', {
    method: 'POST',
    body: { roomCode: code, firstName: 'Altı', lastName: 'Altıncı', department: 'X', position: 'Y' }
  });
  check('6-cı iştirakçı rədd edildi (ROOM_FULL)', sixth.data && sixth.data.error === 'ROOM_FULL', sixth.data);

  const invalid = await api('/api/register', {
    method: 'POST',
    body: { roomCode: '000000', firstName: 'A', lastName: 'B', department: 'C', position: 'D' }
  });
  check('yanlış otaq kodu rədd edildi', invalid.status === 404);

  console.log('\n3) Hazırlıq və 5 saniyəlik gerisayım');
  for (const p of players) {
    await api('/api/action', { method: 'POST', body: { room: code, token: p.token, type: 'ready' } });
  }
  const st1 = await api('/api/state?room=' + code + '&role=screen');
  check('status = countdown', st1.data.state.room.status === 'countdown', st1.data.state.room.status);
  check('5/5 hazır', st1.data.state.room.ready === 5);
  check('gerisayım bitmə vaxtı serverdədir', !!st1.data.state.room.countdownEndsAt);

  await sleep(5600);
  const st2 = await api('/api/state?room=' + code + '&role=screen');
  check('oyun avtomatik başladı', st2.data.state.room.status === 'running', st2.data.state.room.status);
  const endsAt = st2.data.state.room.endsAt;
  const startAt = st2.data.state.room.startAt;
  check('45 dəqiqəlik taymer quruldu', Math.round((endsAt - startAt) / 60000) === 45, (endsAt - startAt) / 60000);

  console.log('\n4) Missiya 1 — məxfi kartlar və paylaşım');
  const p1 = await api('/api/state?room=' + code + '&role=player&token=' + players[0].token);
  check('iştirakçı 1 kartı açıldı', !!p1.data.state.private.card1, p1.data.state.private);
  check('kart stansiyası A-dır', p1.data.state.private.card1.station === 'A');
  check('kartda X=7, Y=4', p1.data.state.private.card1.x === 7 && p1.data.state.private.card1.y === 4);
  check('digər iştirakçının kartı sızMIR', p1.data.state.private.card1.station !== 'B');

  const p2locked = await api('/api/state?room=' + code + '&role=player&token=' + players[1].token);
  check('iştirakçı 2 kartı hələ kilidlidir (3 san interval)', p2locked.data.state.private.card1 === null);
  await sleep(3300);
  const p2 = await api('/api/state?room=' + code + '&role=player&token=' + players[1].token);
  check('iştirakçı 2 kartı B stansiyasıdır', p2.data.state.private.card1 && p2.data.state.private.card1.station === 'B');

  const early = await api('/api/action', {
    method: 'POST',
    body: { room: code, token: players[0].token, type: 'm1.submit', payload: { code: '73826' } }
  });
  check('təsdiqlər olmadan kod göndərilmir', early.data.error === 'WAIT_CONFIRMATIONS', early.data);

  const wrongCode = await api('/api/action', {
    method: 'POST', body: { room: code, token: players[0].token, type: 'm1.order', payload: { order: ['A', 'E', 'D', 'B', 'C'] } }
  });
  check('sıralama sinxronlaşdı', wrongCode.data.ok);
  await api('/api/action', { method: 'POST', body: { room: code, token: players[0].token, type: 'm1.channel', payload: { station: 'A', channel: 'X' } } });

  for (const p of players) {
    await api('/api/action', { method: 'POST', body: { room: code, token: p.token, type: 'm1.confirmShare' } });
  }
  const wrong = await api('/api/action', {
    method: 'POST', body: { room: code, token: players[0].token, type: 'm1.submit', payload: { code: '11111' } }
  });
  check('yanlış kod rədd edildi', wrong.data.error === 'WRONG_CODE', wrong.data);

  const right = await api('/api/action', {
    method: 'POST', body: { room: code, token: players[0].token, type: 'm1.submit', payload: { code: '73826' } }
  });
  check('düzgün kod 73826 qəbul edildi', right.data.ok && right.data.solved, right.data);

  const afterM1 = await api('/api/state?room=' + code + '&role=screen');
  check('bərpa göstəricisi 33%', afterM1.data.state.room.progress.percent === 33);
  check('missiya 2 açıldı', afterM1.data.state.m2.open === true);

  console.log('\n5) Missiya 2 — açarların ötürülməsi və ortaq xəritə');
  const s1 = await api('/api/state?room=' + code + '&role=player&token=' + players[0].token);
  check('iştirakçı 1 başqasının açarını daşıyır (2641)', s1.data.state.private.heldKey.key === '2641');
  check('daşıdığı açar 2-ci iştirakçı üçündür', s1.data.state.private.heldKey.forSeat === 2);

  const wrongKey = await api('/api/action', {
    method: 'POST', body: { room: code, token: players[0].token, type: 'm2.unlock', payload: { key: '2641' } }
  });
  check('öz açarı olmayan açar qəbul edilmir', wrongKey.data.error === 'WRONG_KEY', wrongKey.data);

  const ownKeys = { 1: '7318', 2: '2641', 3: '5830', 4: '9174', 5: '4062' };
  for (const p of players) {
    const r = await api('/api/action', {
      method: 'POST', body: { room: code, token: p.token, type: 'm2.unlock', payload: { key: ownKeys[p.seat] } }
    });
    check('iştirakçı ' + p.seat + ' modulunu açdı', r.data.ok, r.data);
  }

  const midState = await api('/api/state?room=' + code + '&role=screen');
  check('5 modul açıldı', midState.data.state.m2.unlocked === 5);
  check('xəritə hələ tamamlanmayıb', midState.data.state.m2.solved === false);

  for (const p of players) {
    await api('/api/action', { method: 'POST', body: { room: code, token: p.token, type: 'm2.place' } });
  }
  const afterM2 = await api('/api/state?room=' + code + '&role=screen');
  check('missiya 2 tamamlandı', afterM2.data.state.m2.solved === true);
  check('bərpa göstəricisi 66%', afterM2.data.state.room.progress.percent === 66);
  check('missiya 3 açıldı', afterM2.data.state.m3.open === true);

  console.log('\n6) Missiya 3 — alternativ marşrut');
  const std = await api('/api/action', {
    method: 'POST', body: { room: code, token: players[0].token, type: 'm3.route', payload: { route: ['A', 'B', 'D', 'G', 'H'] } }
  });
  check('standart marşrut bloklandı', std.data.error === 'STANDARD_ROUTE_BLOCKED', std.data);

  const disconnected = await api('/api/action', {
    method: 'POST', body: { room: code, token: players[0].token, type: 'm3.route', payload: { route: ['A', 'F'] } }
  });
  check('əlaqəsiz keçid rədd edildi', disconnected.data.error === 'NOT_CONNECTED', disconnected.data);

  for (const step of [['A'], ['A', 'C'], ['A', 'C', 'E'], ['A', 'C', 'E', 'F'], ['A', 'C', 'E', 'F', 'H']]) {
    const r = await api('/api/action', {
      method: 'POST', body: { room: code, token: players[0].token, type: 'm3.route', payload: { route: step } }
    });
    if (step.length < 5) check('marşrut addımı ' + step.join('→') + ' qəbul edildi', r.data.ok, r.data);
    else check('düzgün marşrut A→C→E→F→H qəbul edildi', r.data.ok && r.data.solved, r.data);
  }

  const afterM3 = await api('/api/state?room=' + code + '&role=screen');
  check('final panel açıldı', afterM3.data.state.final.open === true);
  check('missiya 3 tamamlandı', afterM3.data.state.m3.solved === true);

  console.log('\n7) Final — şəbəkənin bərpası');
  const wrongFinal = await api('/api/action', {
    method: 'POST', body: { room: code, token: players[0].token, type: 'final.submit', payload: { code: '12345' } }
  });
  check('yanlış final kodu rədd edildi', wrongFinal.data.error === 'WRONG_CODE', wrongFinal.data);

  const final = await api('/api/action', {
    method: 'POST', body: { room: code, token: players[0].token, type: 'final.submit', payload: { code: '48215' } }
  });
  check('final kodu 48215 qəbul edildi', final.data.ok && final.data.solved, final.data);

  const done = await api('/api/state?room=' + code + '&role=screen');
  check('status = finished', done.data.state.room.status === 'finished', done.data.state.room.status);
  check('bərpa 100%', done.data.state.room.progress.percent === 100);
  check('oyun vaxtı qeydə alındı', done.data.state.final.timeUsedMs > 0);

  console.log('\n8) Statistika və otaq izolyasiyası');
  const stats = await api('/api/stats?code=' + code, { token });
  check('statistika hesabatı gəlir', stats.data.ok && stats.data.stats.code === code);
  check('statistikada 5 iştirakçı var', stats.data.stats.participants.filter((p) => !p.empty).length === 5);

  const room2 = await api('/api/admin/rooms', { method: 'POST', token, body: { teamName: 'İkinci Komanda', scenario: 'training' } });
  check('ikinci otaq ayrı kodla yaradıldı', room2.data.room.code !== code);
  const r2state = await api('/api/state?room=' + room2.data.room.code + '&role=screen');
  check('ikinci otaq tamamilə boşdur', r2state.data.state.room.joined === 0 && r2state.data.state.room.progress.percent === 0);

  console.log('\n9) Admin idarəetmə əməliyyatları');
  const code2 = room2.data.room.code;
  const reg2 = await api('/api/register', {
    method: 'POST', body: { roomCode: code2, firstName: 'Tək', lastName: 'İştirakçı', department: 'IT', position: 'Lead' }
  });
  const start2 = await api('/api/admin/room', { method: 'POST', token, body: { code: code2, action: 'start' } });
  check('admin oyunu əl ilə başlata bildi', start2.data.ok);
  const paused = await api('/api/admin/room', { method: 'POST', token, body: { code: code2, action: 'pause' } });
  check('fasilə işləyir', paused.data.ok);
  const s2p = await api('/api/state?room=' + code2 + '&role=screen');
  const remPaused = s2p.data.state.room.remainingMs;
  await sleep(1200);
  const s2p2 = await api('/api/state?room=' + code2 + '&role=screen');
  check('fasilədə taymer dayanır', Math.abs(s2p2.data.state.room.remainingMs - remPaused) < 300);
  const resumed = await api('/api/admin/room', { method: 'POST', token, body: { code: code2, action: 'resume' } });
  check('davam etmə işləyir', resumed.data.ok);
  const ext = await api('/api/admin/room', { method: 'POST', token, body: { code: code2, action: 'extend', payload: { minutes: 5 } } });
  check('əlavə vaxt verildi', ext.data.ok && ext.data.addedMs === 300000);
  const edit = await api('/api/admin/room', { method: 'POST', token, body: { code: code2, action: 'editParticipant', payload: { seat: reg2.data.seat, firstName: 'Dəyişdirilmiş' } } });
  check('iştirakçı məlumatı redaktə olundu', edit.data.ok);
  const rot = await api('/api/admin/room', { method: 'POST', token, body: { code: code2, action: 'rotateToken', payload: { seat: reg2.data.seat } } });
  check('yenidən qoşulma tokeni yeniləndi', rot.data.ok && rot.data.token !== reg2.data.token);

  console.log('\n─────────────────────────────');
  console.log(' Nəticə: ' + pass + ' keçdi, ' + fail + ' uğursuz');
  console.log('─────────────────────────────\n');
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });

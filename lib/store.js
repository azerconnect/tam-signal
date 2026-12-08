'use strict';

/**
 * Yaddaş qatı — iki rejimdə işləyir:
 *  1) Node.js  → data/db.json faylı (DATA_DIR ilə dəyişdirilə bilər)
 *  2) Workers  → Durable Object yaddaşı (bindExternal ilə qoşulur)
 * rooms.js heç bir fərq görmür.
 */

const IS_WORKER =
  typeof navigator !== 'undefined' && /Cloudflare-Workers/i.test(navigator.userAgent || '');

let fs = null;
let path = null;
let DATA_DIR = null;
let DB_FILE = null;
let fileMode = IS_WORKER ? false : null; // null = hələ yoxlanmayıb

let db = { rooms: {}, meta: { createdAt: Date.now() } };
let saveTimer = null;

// Durable Object / test üçün xarici yaddaş bağlaması
let ext = null;

function bindExternal(target) {
  ext = target || null;
}

function initFiles() {
  if (fileMode !== null) return fileMode;
  try {
    // Oxuma/yazma imkanı olmayan mühitlərdə (Workers) fayl rejimi söndürülür
    if (typeof process === 'undefined' || typeof process.cwd !== 'function') {
      fileMode = false;
      return false;
    }
    fs = require('fs');
    path = require('path');
    if (typeof fs.writeFileSync !== 'function' || typeof path.join !== 'function') {
      fileMode = false;
      return false;
    }
    DATA_DIR = process.env && process.env.DATA_DIR
      ? path.resolve(process.env.DATA_DIR)
      : path.join(__dirname, '..', 'data');
    DB_FILE = path.join(DATA_DIR, 'db.json');
    fileMode = true;
  } catch (err) {
    fileMode = false;
  }
  return fileMode;
}

function ensureDir() {
  if (!initFiles()) return false;
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  return true;
}

function load() {
  if (!initFiles()) return db;
  ensureDir();
  try {
    if (fs.existsSync(DB_FILE)) {
      const raw = fs.readFileSync(DB_FILE, 'utf8');
      if (raw.trim()) {
        const parsed = JSON.parse(raw);
        db = { rooms: parsed.rooms || {}, meta: parsed.meta || { createdAt: Date.now() } };
      }
    }
  } catch (err) {
    console.error('[store] db oxunmadı, yeni baza yaradılır:', err.message);
    try {
      fs.renameSync(DB_FILE, DB_FILE + '.broken-' + Date.now());
    } catch (_) {}
  }
  return db;
}

function writeNow() {
  if (!ensureDir()) return;
  const tmp = DB_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(db));
  fs.renameSync(tmp, DB_FILE);
}

function save() {
  if (ext) { if (ext.save) ext.save(); return; }
  if (!initFiles()) return;
  if (saveTimer) return;
  saveTimer = setTimeout(() => {
    saveTimer = null;
    try {
      writeNow();
    } catch (err) {
      console.error('[store] yazma xətası:', err.message);
    }
  }, 120);
}

function saveSync() {
  if (ext) { if (ext.saveSync) ext.saveSync(); else if (ext.save) ext.save(); return; }
  if (!initFiles()) return;
  if (saveTimer) {
    clearTimeout(saveTimer);
    saveTimer = null;
  }
  try {
    writeNow();
  } catch (err) {
    console.error('[store] yazma xətası:', err.message);
  }
}

// Bağlanma zamanı məlumat itməsin (yalnız Node)
if (!IS_WORKER && typeof process !== 'undefined' && typeof process.on === 'function') {
  process.on('SIGINT', () => {
    saveSync();
    process.exit(0);
  });
  process.on('SIGTERM', () => {
    saveSync();
    process.exit(0);
  });
}

module.exports = {
  load,
  save,
  saveSync,
  bindExternal,
  get rooms() { return ext ? ext.rooms : db.rooms; },
  get db() { return ext ? ext.db || { rooms: ext.rooms } : db; },
  get fileMode() { return initFiles(); }
};

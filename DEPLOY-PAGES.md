# Variant A — `saytınadı.pages.dev` sıfırdan

Bu sənəd **heç nə qurulmamış vəziyyətdən** başlayıb `https://saytınadı.pages.dev` ünvanında işləyən oyunu alır. Təxmini vaxt: **20–25 dəqiqə**, xərc: **0 $** (və ya sabit işləmə üçün ~5–7 $/ay).

---

## 0. Nə qurulur

```
Brauzer (5 iştirakçı + ümumi ekran + admin)
        │  hamısı bir mənşədən: https://saytınadı.pages.dev
        ▼
┌──────────────────────────────────────────────┐
│ CLOUDFLARE PAGES                             │
│  • statik fayllar  → public/ (HTML/CSS/JS)   │
│  • /api/*          → functions/api/[[path]].js│  ← şəffaf proxy (SSE də keçir)
└──────────────────┬───────────────────────────┘
                   │ HTTPS (gizli ünvan, istifadəçi görmür)
                   ▼
┌──────────────────────────────────────────────┐
│ NODE.JS API  (Render / Fly / VPS)            │
│  • oyun məntiqi, SSE real-time               │
│  • server taymeri, atomik qeydiyyat          │
│  • data/db.json (volume ilə davamlı)         │
└──────────────────────────────────────────────┘
```

Niyə belə: oyun **SSE + daimi proses + yazıla bilən baza** tələb edir; Pages bunların heç birini vermir. Proxy sayəsində istifadəçi üçün hər şey `pages.dev` ünvanında qalır, CORS problemi yaranmır, QR kodlar avtomatik düzgün link yaradır.

---

## 1. Ön şərtlər

- **GitHub** hesabı (Pages-in Git inteqrasiyası üçün)
- **Cloudflare** hesabı (pulsuz)
- **Render** hesabı (və ya Fly.io / istənilən VPS)
- Node.js 20+ yerli maşında (yerli sınaq üçün)

---

## 2. Addım 1 — Reponu GitHub-a göndər

```bash
cd /home/user

# ilk dəfədirsə
git init
git add -A
git commit -m "Şəbəkə çöküb — Tam siqnal (Pages + Node API)"

# öz reponuz
git remote add origin https://github.com/<istifadəçi>/tam-siqnal.git
git branch -M main
git push -u origin main
```

`.gitignore` hazırdır: `node_modules/`, `data/db.json`, `test/screens/`, `.wrangler/` göndərilmir.

> **Diqqət:** repo kökündə `wrangler.toml` olmamalıdır — bu, Pages deploy-unu Durable Object xətası ilə qırar. Workers konfiqurasiyası qəsdən `wrangler.workers.toml` adındadır, toxunmayın.

---

## 3. Addım 2 — API serverini host et

### Seçim A1 — Render (ən sürətli, blueprint hazırdır)

1. [render.com](https://render.com) → **New → Blueprint** → reponu seçin → `deploy/render.yaml` avtomatik oxunur.
   Əl ilə də olar: **New → Web Service**
   - Build: `npm install --omit=dev`
   - Start: `node server.js`
   - Health check path: `/api/health`
2. **Environment**:
   - `ADMIN_PASSWORD` = güclü parol (default `siqnal2026`-i mütləq dəyişin)
   - `HOST` = `0.0.0.0`
   - `DATA_DIR` = `/var/data` (yalnız disk qoşduqda)
3. Disk (tövsiyə olunur): **Settings → Disks → Add Disk** → mount path `/var/data`, 1 GB.
   *Disk olmadan* otaqlar restartda silinir (tədbir günü bu riski götürməyin).

### Seçim A2 — Fly.io (yatmır, cold start yox)

```bash
fly launch --no-deploy --copy-config --config deploy/fly.toml
fly volumes create tam_siqnal_data --size 1
fly secrets set ADMIN_PASSWORD="gizli-parol"
fly deploy
```

### Seçim A3 — VPS / Docker

```bash
docker build -f deploy/Dockerfile -t tam-siqnal .
docker run -d --restart=always -p 3000:3000 \
  -v tam_siqnal_data:/data -e ADMIN_PASSWORD="gizli-parol" tam-siqnal
```

### Yoxlama (hər üç seçimdən sonra)

```bash
curl https://SIZIN-API.onrender.com/api/health
# {"ok":true,"transport":"sse","rooms":0,"serverNow":...,"port":...}
```

`transport":"sse"` görünməlidir — bu, proxy üçün düzgün rejimdir.

---

## 4. Addım 3 — Cloudflare Pages layihəsi

### Tövsiyə olunan: Git inteqrasiyası (sonra hər `git push` avtomatik deploy)

Cloudflare Dashboard → **Workers & Pages → Create → Pages → Connect to Git**

| Sahə | Dəyər |
|---|---|
| Repository | `tam-siqnal` |
| Production branch | `main` |
| Framework preset | **None** |
| Build command | **(boş)** |
| Build output directory | **`public`** |
| Root directory | **`/`** (dəyişməyin) |

**Save and Deploy** → 30–60 saniyə → `https://<layihə-adı>.pages.dev`.
Layihə adını dəyişməklə ünvanı seçirsiniz: `siqnal` → `siqnal.pages.dev`.

Sonra **mütləq**: Settings → **Environment variables** →

```
API_ORIGIN = https://SIZIN-API.onrender.com      (Production)
API_ORIGIN = https://SIZIN-API.onrender.com      (Preview — istəyə bağlı)
```

Dəyişən əlavə etdikdən sonra **Deployments → ⋯ → Retry deployment** (yeni deploy tələb olunur).

`functions/` qovluğu avtomatik **Pages Function** kimi qurulur, `public/_routes.json` isə yalnız `/api/*` sorğularını funksiyaya yönəldir — statik fayllar limit yemir.

### Alternativ: CLI

```bash
npx wrangler login
./scripts/deploy-cloudflare.sh https://SIZIN-API.onrender.com
# → API_ORIGIN dəyişənini yazır + public/ qovluğunu deploy edir
```

---

## 5. Addım 4 — Yerli sınaq (hesab lazım deyil)

Bütün Variant A zəncirini (Pages + Function proxy + API) kompüterdə yoxlaya bilərsiniz:

```bash
# 1) API
npm start                                  # http://127.0.0.1:3000

# 2) Pages + Functions (başqa terminalda)
npm run dev:pages                          # http://127.0.0.1:8788  (API_ORIGIN=3000)

# 3) Yoxlamalar
BASE=http://127.0.0.1:8788 node test/flow-test.mjs   # 63/63 — oyun tam proxy üzərindən
node test/proxy-test.mjs                             # 12/12 — proxy funksiyası
./scripts/preflight-pages.sh https://SIZIN-API.onrender.com   # uçuş öncəsi yoxlama
```

`preflight-pages.sh` yoxlayır: fayllar yerindədir, `wrangler.toml` konflikti yoxdur, API cavab verir, SSE rejimi düzgündür, QR işləyir.

---

## 6. Addım 5 — Canlı yoxlama (5 dəqiqə)

```bash
curl -s https://saytınadı.pages.dev/api/health          # proxy işləyir
curl -sI https://saytınadı.pages.dev/                   # 200 text/html
curl -s https://saytınadı.pages.dev/api/qr?text=test | head -c 60   # <svg...
```

Brauzerdə:

1. `https://saytınadı.pages.dev/admin` → parolla giriş → **otaq yarat**
2. QR-ı telefonla skan et → `…pages.dev/register?room=XXXXXX` açılmalıdır
3. 5 cihazla qoşul → 5/5 hazır → 5 saniyə gerisayım → Missiya 1
4. Yuxarı sağ küncdə **«BAĞLANTI VAR»** nişanı görünməlidir (SSE canlıdır)
5. Cihazlardan birini kilidləyin, 10 saniyə sonra açın → oyun özü bərpa olunur

---

## 7. Məhdudiyyətlər — əvvəlcədən bilin

| Mövzu | Nə gözləməli |
|---|---|
| Pages sorğu limiti | 100 000/gün (pulsuz). 45 dəq oyun ≈ 6–10 min sorğu → **gündə ~10 oyun** |
| Functions CPU | 10 ms/sorğu — proxy I/O gözlədiyi üçün kifayətdir |
| SSE uzun bağlantısı | Kənar tərəfindən kəsilə bilər; klient 1.2 saniyəyə özü qoşulur, 3 cəhddən sonra polling-ə keçir (1.5 s) |
| Cold start | Render **free** planı 15 dəq boşluqdan sonra yatır → ilk açılış 30–60 s. Tədbir üçün **Starter $7** və ya Fly/VPS |
| Baza | `data/db.json` — volume olmadan restartda silinir |
| WebSocket | Pages proxy WebSocket ötürmür → bu variantda real-time **SSE** ilə işləyir (push gecikməsi 20–60 ms, hiss olunmur) |
| Domen | `pages.dev` + istənilən öz domeniniz (Pages → Custom domains → CNAME) |

---

## 8. Problemlər → həllər

| Simptom | Səbəb | Həll |
|---|---|---|
| `/api/health` → `{"error":"API_ORIGIN_NOT_CONFIGURED"}` | dəyişən yoxdur | Pages → Settings → Environment variables → `API_ORIGIN` → **Retry deployment** |
| `/api/health` → `502 UPSTREAM_UNREACHABLE` | API yatır / ünvan səhv | `curl <API>/api/health`; Render loquna bax; `https://` olduğunu yoxla |
| Deploy xətası: `Durable Objects ... not exported` | repo kökündə `wrangler.toml` | `mv wrangler.toml wrangler.workers.toml` |
| İlk açılış 30–60 s | Render free cold start | Starter plan / Fly `min_machines_running=1` |
| Restartdan sonra otaqlar yox | müvəqqəti disk | Disk + `DATA_DIR=/var/data` |
| Qeydiyyat səhifəsi boş / 404 | Build output səhvdür | Output **`public`**, Root **`/`**, build command boş |
| QR `localhost` göstərir | sayt `localhost`-dan açılıb | saytı `pages.dev` ünvanından aç |
| Ekranda «BAĞLANTI YOX» qalır | SSE bloklanıb / proxy env yox | health yoxla, `API_ORIGIN`-i yenilə, səhifəni yenilə |
| `pages.dev` əvəzinə `workers.dev` istəyirəm | başqa arxitektura | `DEPLOY.md` → Variant C |

---

## 9. Sonra Workers variantına keçmək istəsəniz

Kod dəyişmir, klient kanalı özü seçir (`WebSocket → SSE → polling`):

```bash
npx wrangler login
./scripts/deploy-workers.sh        # → https://tam-siqnal.<hesab>.workers.dev
```

Bu halda `pages.dev` layihəsini saxlaya bilərsiniz (köməkçi/landing kimi) və ya silə bilərsiniz. Fərqlər: `DEPLOY.md` → Variant C.

---

## 10. Bir baxışda

```bash
# repo
git init && git add -A && git commit -m "Tam siqnal" && git push -u origin main

# API (Render Blueprint: deploy/render.yaml) → https://xxx.onrender.com
#   env: ADMIN_PASSWORD, DATA_DIR=/var/data, disk: /var/data

# Pages (Git inteqrasiyası) → Build: boş · Output: public · Root: /
#   env: API_ORIGIN=https://xxx.onrender.com  → Retry deployment

# yoxla
curl https://saytınadı.pages.dev/api/health
./scripts/preflight-pages.sh https://xxx.onrender.com
```

# Cloudflare-ə deploy — `saytinadi.pages.dev`

## Qısa cavab (TL;DR)

`Şəbəkə çöküb` sadə statik sayt deyil: **real-time multiplayer** (SSE), **server taymeri**, **atomik qeydiyyat** və **fayl bazası** Node.js server tələb edir. Cloudflare Pages isə yalnız statik faylları saxlayır — `server.js` orada işləmir.

Buna görə **tövsiyə olunan yol** budur:

**İki işlək yol var — ikisi də bu repoda hazırdır.**
Variant A-nın **sıfırdan tam bələdçisi**: **[DEPLOY-PAGES.md](DEPLOY-PAGES.md)** (repo → API host → Pages → yoxlama).

| Variant | Nəticə | Nə vaxt seçməli |
|---|---|---|
| **A. Pages + proxy** | `saytinadi.pages.dev` + API host (Render/Fly) | `pages.dev` ünvanı mütləqdirsə |
| **C. Workers (sıfır server)** | `tam-siqnal.<hesab>.workers.dev` | xarici host, cold start, disk idarəsi istəmirsinizsə ✅ |

Aşağıda hər ikisi addım-addım göstərilib. Variant A hissələri:

Bu qurulumda istifadəçi **yalnız `saytinadi.pages.dev` görür** — API ünvanı arxa planda qalır, CORS problemi yaranmır, QR kodlar avtomatik `pages.dev` linki yaradır.

> Hazır fayllar artıq repoda: `functions/api/[[path]].js`, `public/_routes.json`, `deploy/render.yaml`, `deploy/Dockerfile`, `deploy/fly.toml`, `scripts/deploy-cloudflare.sh`.
> Proxy testdən keçib: `node test/proxy-test.mjs` → **12/12** (JSON, POST body, başlıqlar, 404, **SSE streaming**).

---

## Addım 1 — Oyun serverini host et (5 dəqiqə, Render nümunəsi)

1. Reponu GitHub-a push edin (yoxsa Render "Public Git repository" tələb edir).
2. [render.com](https://render.com) → **New → Blueprint** → reponu seçin (konfiqurasiya `deploy/render.yaml`-dən oxunur).
   Əl ilə də mümkündür: **New → Web Service**
   - Build: `npm install --omit=dev`
   - Start: `node server.js`
   - Health check: `/api/health`
3. **Environment** bölməsində:
   - `ADMIN_PASSWORD` = güclü parol (mütləq dəyişin!)
   - `HOST` = `0.0.0.0`
4. Deploy bitdikdə ünvanı yoxlayın:

```bash
curl https://tam-siqnal-api.onrender.com/api/health
# {"ok":true,"rooms":0,...}
```

**Alternativ hostlar (eyni Dockerfile ilə):**

```bash
# Fly.io
fly launch --no-deploy --copy-config --config deploy/fly.toml
fly volumes create tam_siqnal_data --size 1
fly secrets set ADMIN_PASSWORD="gizli-parol"
fly deploy

# İstənilən VPS / Railway / Cloudflare Containers
docker build -f deploy/Dockerfile -t tam-siqnal .
docker run -d -p 3000:3000 -v tam_siqnal_data:/data -e ADMIN_PASSWORD="gizli-parol" tam-siqnal
```

> **Vacib:** `data/db.json` faylı host-un diskində saxlanılır. Render-in *free* planında disk müvəqqətidir (restart zamanı otaqlar silinir) — real tədbir üçün **disk/volume** qoşun və `DATA_DIR` dəyişənini ona yönəldin (`DATA_DIR=/var/data`). Docker/Fly konfiqurasiyalarında bu artıq edilib.

---

## Addım 2 — Pages-ə deploy et (`saytinadi.pages.dev`)

### Variant A — CLI ilə (ən sürətli)

```bash
cd /home/user

# 1) Cloudflare hesabına giriş (brauzer açılır)
npx wrangler@3 login

# 2) Statik sayt + Functions + env dəyişəni bir əmrlə
./scripts/deploy-cloudflare.sh https://tam-siqnal-api.onrender.com

# və ya əl ilə:
npx wrangler@3 pages secret put API_ORIGIN --project-name tamsiqnal
npx wrangler@3 pages deploy public --project-name tamsiqnal --branch main
```

Layihə adı `tamsiqnal` → nəticə **`https://tamsiqnal.pages.dev`**.
Adı dəyişmək üçün: `PROJECT=siqnal ./scripts/deploy-cloudflare.sh https://...`

Nələr baş verir:
- `public/` qovluğu statik olaraq yüklənir;
- `functions/` qovluğu avtomatik **Pages Function** kimi qurulur;
- `public/_routes.json` yalnız `/api/*` sorğularını funksiyaya yönəldir (statik fayllar limit yemir);
- `API_ORIGIN` environment dəyişəni layihəyə yazılır.

### Variant B — GitHub inteqrasiyası ilə (avtomatik deploy)

Cloudflare Dashboard → **Workers & Pages → Create → Pages → Connect to Git**:

- Framework preset: **None**
- Build command: **boş**
- Build output directory: **`public`**
- Root directory: **`/`** (functions/ avtomatik tapılır)

Sonra **Settings → Environment variables → Production** bölməsinə `API_ORIGIN` əlavə edin. Hər `git push` avtomatik yeni versiya yayımlayır.

### Dashboard-da yoxlama

```
Pages → layihə → Settings → Environment variables:
  API_ORIGIN = https://tam-siqnal-api.onrender.com
```

### Lokal sınaq — bütün zəncir hesabsız

```bash
npm start            # API  → http://127.0.0.1:3000
npm run dev:pages    # Pages + Functions → http://127.0.0.1:8788 (API_ORIGIN=3000)

BASE=http://127.0.0.1:8788 node test/flow-test.mjs   # 63/63 — proxy üzərindən tam oyun
BASE=http://127.0.0.1:8788 node test/workers-ui-test.mjs  # 14/14 — brauzer, 27 ms push
./scripts/preflight-pages.sh https://SIZIN-API.onrender.com   # uçuş öncəsi yoxlama
```

---

## Addım 3 — Yoxlama checklist

```bash
curl -s https://tamsiqnal.pages.dev/api/health          # proxy işləyir → {"ok":true}
curl -sI https://tamsiqnal.pages.dev/                   # 200, text/html
curl -s  https://tamsiqnal.pages.dev/api/qr?text=test   # image/svg+xml
```

Brauzerdə:
1. `https://tamsiqnal.pages.dev/admin` → parolla giriş → **otaq yarat**.
2. QR kodu telefonda skan et → `…pages.dev/register?room=XXXXXX` açılmalıdır.
3. 5 cihazla qoşul → 5/5 hazır → gerisayım → missiya 1.
4. Cihazlardan birini kilidləyin və açın → avtomatik yenidən qoşulma (SSE → polling fallback).

`/api/health` 500 qaytarırsa və içində `API_ORIGIN_NOT_CONFIGURED` yazırsa — env dəyişəni əlavə olunmayıb.

---

## Limitlər və xərclər

| Resurs | Free plan | Qeyd |
|---|---|---|
| Pages build | 500/ay | statik deploy |
| Pages/Workers sorğu | 100 000/gün | 45 dəq oyun ≈ 6–10 min sorğu (5 cihaz + ekran) |
| Functions CPU | 10 ms/sorğu | proxy I/O-bound-dur, kifayət edir |
| SSE bağlantısı | dəstəklənir | uzun bağlantı kənar tərəfindən kəsilərsə klient avtomatik bərpa edir (EventSource retry → 3 cəhddən sonra polling) |
| Workers Paid | $5/ay | 10 mln sorğu, limitsiz CPU — böyük tədbirlər üçün |

Bir neçə komanda və ya gün ərzində çoxsaylı sessiya üçün **Workers Paid** və ya polling intervalının artırılması tövsiyə olunur (`public/js/net.js` → `setInterval(tick, 2500)`).

---

## Öz domeniniz (məs. `siqnal.azerconnect.az`)

Pages → **Custom domains** → **Set up a domain** → `siqnal.azerconnect.az` yazın → göstərilən CNAME yazını DNS-də yaradın (`siqnal` → `tamsiqnal.pages.dev`). SSL avtomatik verilir. İstəsəniz `saytinadi.pages.dev` ünvanı da işləməyə davam edir.

---

## Variant C — tam Cloudflare (sıfır server) ✅ HAZIRDIR

Heç bir xarici host, disk, konteyner lazım deyil. **Statik sayt + API + real-time + baza** hamısı Cloudflare-də:

| Hissə | Texnologiya |
|---|---|
| Səhifələr (HTML/CSS/JS) | **Workers Static Assets** (`public/`) |
| API (`/api/*`) | **Worker** router (`worker/index.js`) |
| Oyun məntiqi | `lib/rooms.js` — Node versiyası ilə **eyni kod** |
| Otaq başına vəziyyət | **Durable Object** (`RoomDO`, SQLite yaddaş) |
| Real-time | **WebSocket** (hibernation API) — push gecikməsi **~20–60 ms** |
| Oyun taymeri | **DO Alarms** — daimi proses lazım deyil |
| Otaq kodları | **RegistryDO** (atomik unikal kod) |
| Admin sessiyası | HMAC-imzalı token (serverdə vəziyyət saxlanmır) |
| QR | `/api/qr` Worker daxilində (vendored kitabxana) |

```bash
# 1. Giriş və deploy
npx wrangler login
./scripts/deploy-workers.sh          # parol soruşur, sirrləri yazır, deploy edir
# konfiqurasiya: wrangler.workers.toml (root-da wrangler.toml olsa Pages deploy-u qırılır)

# və ya əl ilə
npx wrangler secret put ADMIN_PASSWORD
npx wrangler secret put ADMIN_SECRET      # openssl rand -hex 24
npx wrangler deploy

# 2. Nəticə
# https://tam-siqnal.<hesabınız>.workers.dev
```

**Lokal yoxlama (hesabsız):**

```bash
npm run dev:workers                     # http://127.0.0.1:8787  (konfiq: wrangler.workers.toml)
BASE=http://127.0.0.1:8787 node test/flow-test.mjs        # 63/63
BASE=http://127.0.0.1:8787 node --experimental-websocket test/ws-test.mjs   # 24/24
BASE=http://127.0.0.1:8787 node test/workers-ui-test.mjs  # 14/14 (brauzer)
```

**Ölçülmüş nəticələr (Workers, lokal):**

- WebSocket push gecikməsi: **17 ms** (socket səviyyəsi), brauzerdə DOM yenilənməsi **54–63 ms**
- Gerisayım → oyun DO alarımı ilə **özü** başlayır (heç bir sorğu olmadan)
- 7 eyni vaxtda socket (5 oyunçu + ekran + admin) sinxron
- Paket ölçüsü: **182 KiB** (gzip 37 KiB) — pulsuz limit 1 MiB
- Bağlantı kəsiləndə presence dərhal yenilənir, yenidən qoşulma avtomatik

### `pages.dev` ilə fərq (vacib)

| | Variant A (Pages + proxy) | Variant C (Workers) |
|---|---|---|
| Ünvan | `sayt.pages.dev` ✅ | `tam-siqnal.<hesab>.workers.dev` |
| Xarici server | var (SSE + fayl baza) | **yoxdur** |
| Real-time | SSE (proxy-dən keçir) | **WebSocket birbaşa** |
| Cold start | host-dan asılı | **yoxdur** |
| Baza itkisi riski | disk konfiqurasiyasından asılı | DO SQLite (avtomatik davamlı) |

Pages Functions WebSocket-i Durable Object-ə ötürə bilmir, ona görə WebSocket rejimi yalnız Worker özü saytı verəndə işləyir. **Hər ikisi eyni kod bazasındadır** — klient əvvəl WebSocket, olmasa SSE, olmasa polling istifadə edir (`public/js/net.js`).

### Pulsuz limitlər (Variant C)

| Resurs | Free | 45 dəq oyun üçün |
|---|---|---|
| Sorğu | 100 000/gün | ~2–3 min sorğu |
| WebSocket mesajı | 100 000/gün | ~50 mesaj/dəqiqə × 6 cihaz ≈ 13 min |
| DO yaddaş oxuma/yazma | 1 mln/gün | ~5 min |
| CPU | 10 ms/sorğu | kifayətdir (məntiq yüngüldür) |

Yəni **gündə 5–8 komanda** rahat sığır. Daha çoxu üçün Workers Paid ($5/ay) kifayətdir.

### Öz domeniniz

Cloudflare → Workers & Pages → `tam-siqnal` → **Settings → Domains & Routes → Add custom domain** → `siqnal.azerconnect.az`. SSL avtomatik.

---

## Tez-tez rast gəlinən problemlər

| Simptom | Səbəb | Həll |
|---|---|---|
| `/api/health` → `API_ORIGIN_NOT_CONFIGURED` | env dəyişəni yoxdur | Pages → Settings → Environment variables |
| `/api/health` → 502 `UPSTREAM_UNREACHABLE` | API oyanmır / URL səhvdir | Render loquna bax, URL-in `https://` ilə olduğunu yoxla |
| İlk açılış 30–60 s gecikir | Render free cold start | Fly/Docker istifadə et və ya `min_machines_running = 1` |
| Oyun var, restartdan sonra otaqlar yoxdur | müvəqqəti disk | Volume + `DATA_DIR` |
| 5 dəqiqədən sonra yenilənmir | SSE kənar tərəfindən kəsilib | klient avtomatik polling-ə keçir; `net.js`-də intervalı artır |
| QR kod `localhost` göstərir | `location.origin` yanlış mənşədən götürülüb | saytı `pages.dev` ünvanından açın |

---

## Bir baxışda əmrlər

```bash
# ─── Variant C: tam Cloudflare (tövsiyə olunur) ───
npx wrangler login
./scripts/deploy-workers.sh                    # → https://tam-siqnal.<hesab>.workers.dev

# ─── Variant A: pages.dev ───
git push origin main                            # API → Render (deploy/render.yaml)
npx wrangler@3 login
./scripts/deploy-cloudflare.sh https://SIZIN-API.onrender.com   # → https://saytinadi.pages.dev

# ─── yoxlama ───
curl https://<ünvan>/api/health
# {"ok":true,"runtime":"cloudflare-workers","rooms":0,...}   ← Variant C
```

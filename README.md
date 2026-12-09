# TAM SİQNAL · «Şəbəkə çöküb»

**Azerconnect Group** korporativ dəyərləri üzərində qurulmuş **real, tam funksional, real-time multiplayer rəqəmsal escape room** platforması.

> 45 dəqiqə. 5 əməkdaş. 3 dəyər. 1 missiya.

Platforma heç bir xarici kitabxana və ya CDN tələb etmir — **təmiz Node.js** (server) + **vanilla JS/CSS** (müştəri). Bütün düymələr, qeydiyyat, məlumat bazası, sinxronizasiya, animasiyalar, səs effektləri və admin paneli real işləyir.

---

## 1. Sürətli başlanğıc

```bash
# Node.js 18+ tələb olunur
npm start              # və ya: node server.js

# brauzerdə açın
http://localhost:3000
```

**Aparıcı paneli:** `http://localhost:3000/admin`
**Standart parol:** `siqnal2026` → `ADMIN_PASSWORD` mühit dəyişəni ilə dəyişdirin:

```bash
ADMIN_PASSWORD="gizli-parol" PORT=8080 node server.js
```

Oyun məlumatları `data/db.json` faylında saxlanılır (atomik yazma, server yenidən başladıqda itmir).

---

## 2. Səhifələr

| Səhifə | Ünvan | Təyinat |
|---|---|---|
| Ana səhifə | `/` | Animasiyalı şəbəkə xəritəsi, dəyərlər, girişlər |
| İştirakçı qeydiyyatı | `/register?room=XXXXXX` | Ad, soyad, departament, vəzifə, otaq kodu |
| Komanda gözləmə otağı | `/lobby?room=XXXXXX` | 5 blok, hazırlıq statusu, 5 saniyəlik gerisayım |
| Fərdi iştirakçı ekranı | `/play?room=XXXXXX` | Missiya 1 → 2 → 3 → Final (avtomatik keçid) |
| Ümumi komanda ekranı | `/screen?room=XXXXXX` | Meeting room ekranı: QR, sayğac, taymer, bərpa animasiyası, əsas səs mənbəyi |
| Aparıcı paneli | `/admin` | Otaq yaratma, idarəetmə, cavablar, jurnal |
| Nəticə səhifəsi | `/results?room=XXXXXX` | Yekun nəticə, dəyərlər |
| Statistik hesabat | `/stats?room=XXXXXX` | Detallı hesabat + CSV + çap |

Missiya 1/2/3 və final kod paneli `/play` daxilində ayrı mərhələlər kimi açılır (mərhələlər serverdən idarə olunur və bütün cihazlarda eyni anda dəyişir).

---

## 3. Oyun axını

1. **Aparıcı** `/admin`-də parolla daxil olur → «Otaq yarat» → sistem **6 rəqəmli unikal kod** və **QR kod** yaradır.
2. **Əməkdaşlar** QR-ı skan edir və ya kodu daxil edir → qeydiyyat forması → `BAŞLA`.
3. Sistem **atomik** olaraq sıra nömrəsi verir: `İştirakçı 01 … 05`. Altıncı iştirakçı rədd edilir (`ROOM_FULL`).
4. Beş nəfər «HAZIRAM» basdıqda **5 saniyəlik gerisayım** başlayır → oyun başlama səsi, şəbəkənin çökməsi animasiyası, **45 dəqiqəlik server əsaslı taymer**, Missiya 1 açılır.
5. Hər missiya tamamlandıqda növbəti mərhələ **bütün cihazlarda avtomatik** açılır.
6. Bərpa göstəricisi: **0% → 33% → 66% → 100%**.
7. Final kod təsdiqləndikdə taymer dayanır, OFFLINE → ONLINE, şəbəkə xətləri işıqlanır, uğur melodiyası və «ŞƏBƏKƏ BƏRPA OLUNDU / TAM SİQNAL» ekranı bütün cihazlarda görünür.

### Missiyalar və dəyərlər

| # | Dəyər | Missiya | Məzmun |
|---|---|---|---|
| 1 | **Mövqeyini bildir** (Speak up) | İtirilmiş siqnal | 5 məxfi kart (3 saniyə intervalla açılır), şifahi paylaşım, komanda cavab paneli: stansiya sıralaması + etibarlı kanal seçimi → 5 rəqəmli kod |
| 2 | **Mənə güvən** (Count on me) | Şəbəkənin yenidən qurulması | Hər iştirakçı **başqasının** modul açarını daşıyır; açarlar şifahi ötürülür, modullar açılır, 5 xəritə hissəsi ortaq xəritəyə real vaxtda yerləşdirilir |
| 3 | **Məhdudiyyətləri mübahisələndir** (Be disruptive) | Alternativ marşrut | A–H stansiyaları, identifikatorlar, bloklanmış standart marşrut; hər iştirakçıda fərqli məxfi məlumat; alternativ marşrutun qurulması |
| — | Final | Şəbəkənin bərpası | Rəqəmsal klaviatura, 5 rəqəmli kod, OFFLINE/ONLINE indikatorları, siqnal səviyyəsi |

Məxfi məlumatlar **yalnız serverdə** saxlanılır və hər iştirakçıya yalnız öz kartı/fraqmenti/açarı göndərilir — digər iştirakçının məxfi kartı texniki olaraq ekranına düşmür.

**Mərhələ müddətləri (tövsiyə):** Başlanğıc 5 dəq · Missiya 1 — 10 dəq · Missiya 2 — 12 dəq · Missiya 3 — 13 dəq · Final 5 dəq. Əsas limit 45 dəqiqədir (Təlim ssenarisində 60 dəqiqə).

---

## 4. Aparıcı paneli (`/admin`)

- Parolla qorunur, sessiya 12 saat etibarlıdır.
- **Otaqlar:** yaratma, seçmə, silmə; hər otaq üçün kod + QR + qoşulma linki.
- **Komanda:** ad, ssenari (Standart 45 dəq / Təlim 60 dəq).
- **İştirakçılar:** siyahı, onlayn/offlayn status, redaktə, silmə.
- **Yenidən qoşulma:** sessiyasını itirmiş iştirakçı üçün yeni token + link yaradılır və kopyalanır (eyni nömrə və ad qorunur).
- **İdarəetmə:** başlat, fasilə, davam et, +5/+10 dəqiqə əlavə vaxt, oyunu bitir, sıfırla.
- **Düzgün cavablar** bloku (yalnız aparıcı üçün): ardıcıllıq, kod, açarlar, marşrut, final kod.
- **Hadisələr jurnalı** (real vaxtda) və statistika hesabatına keçid.
- **Test alətləri:** missiyaları məcburi tamamlama (məşq/demo üçün).

---

## 5. Səs

Bütün səslər **Web Audio API** ilə orijinal sintez olunur (audio faylı tələb olunmur):

giriş siqnalı · missiya başlanğıcı · şəbəkə çöküşü · rəqəm düymələri · yanlış cavab · kilidin açılması · missiya tamamlanması · son 5 dəqiqə xəbərdarlığı · son 60 saniyə gerisayımı · final uğur melodiyası.

- Brauzer autoplay məhdudiyyəti ilə əlaqədar audio **ilk istifadəçi toxunuşunda** aktivləşir.
- Sağ yuxarıdakı düymə dövr edir: **cihaz səsi → ümumi ekran rejimi → səssiz**. Ana səhifədə **«Səsi yoxla»** düyməsi var.
- **Ümumi ekran** (`/screen`) əsas səs mənbəyi kimi işləyir; iştirakçılar ümumi ekran rejimini seçdikdə telefonları səssiz qalır (5 telefondan eyni səsin gəlməməsi üçün).

---

## 6. Texniki arxitektura

```
server.js              HTTP server, REST API, SSE hub, server taymeri, QR endpoint
lib/content.js         Bütün oyun məzmunu və məxfi cavablar (yalnız serverdə)
lib/rooms.js           Otaq/oyun məntiqi, status keçidləri, state qurucuları
lib/store.js           data/db.json (atomik yazma)
lib/qr/                Daxili QR kod generatoru (SVG, xarici asılılıq yoxdur)
public/                Səhifələr, CSS, JS modulları (i18n, audio, net, common)
test/                  Avtomatik testlər (API, UI, responsiv, reconnect)
```

- **Sinxronizasiya:** Server-Sent Events (`/api/stream`) + avtomatik polling fallback. Bütün əmrlər `POST /api/action` ilə serverdə təsdiqlənir — müştəri tərəfinə etibar edilmir.
- **Taymer:** server vaxtı əsaslıdır (`endsAt`, `startAt`), müştəri yalnız offset hesablayır. Fasilə zamanı taymer dayanır və davam etdikdə düzgün kompensasiya olunur.
- **Otaq izolyasiyası:** hər otaq ayrı obyekt, ayrı kod, ayrı iştirakçı siyahısı, ayrı hadisə jurnalı. Eyni vaxtda istənilən sayda komanda oynaya bilər.
- **Çoxdilli:** AZ/EN interfeys (cihaz üzrə yadda saxlanılır), Azərbaycan əlifbasının bütün hərfləri dəstəklənir (ə, ı, ö, ü, ş, ç, ğ).

---

## 7. Dizayn

- Palitra: `#00315D` tünd göy · `#00B6F9` açıq mavi · `#2F5B21` tünd yaşıl · `#59AE38` yaşıl · ağ/neytral.
- **Qırmızı** yalnız xəta, OFFLINE və xəbərdarlıq statuslarında istifadə olunur.
- Animasiyalı şəbəkə xətləri (canvas), siqnal indikatorları, rəqəmsal kilidlər, interaktiv xəritələr, gerisayım, keçid animasiyaları.
- Responsiv: mobil (390px), planşet (768px), desktop (1440px), meeting room (1920px) — avtomatik test olunur.
- `prefers-reduced-motion` dəstəyi var.

### Loqo və dəyər ikonları (placeholder)

Rəsmi loqo və dəyər ikonları təqdim olunmadığı üçün **özbaşına brend işarəsi yaradılmamışdır**:

- Loqo: `public/js/common.js` → `logoMarkup()` (loqo sahəsi `data-logo` atributu ilə işarələnib, «LOGO ÜÇÜN YER» yazısı və dashed çərçivə).
- Dəyər ikonları: `valuesMarkup()` içindəki dashed `◇` placeholder-ları.

Rəsmi fayllar hazır olduqda yalnız bu iki funksiyada `<img src="...">` ilə əvəz etmək kifayətdir.

---

## 8. Testlər

```bash
node test/flow-test.mjs        # 63 API yoxlaması: qeydiyyat, kodlar, marşrut, final, admin
node test/ui-test.mjs          # Playwright: 5 mobil cihazla tam oyun + skrinşotlar
node test/responsive-test.mjs  # 4 ekran ölçüsündə 12 səhifə: üfüqi sürüşmə yoxlaması
node test/reconnect-test.mjs   # Sessiya itkisi və yenidən qoşulma
node test/proxy-test.mjs       # Pages proxy (Variant A) — 12/12
BASE=http://127.0.0.1:8787 npm run test:ws         # WebSocket + DO (Variant C) — 24/24
BASE=http://127.0.0.1:8787 npm run test:workers-ui # Workers brauzer testi — 14/14
```

UI testləri üçün Playwright tələb olunur (`npm i -D playwright && npx playwright install chromium`). Skrinşotlar `test/screens/` qovluğuna yazılır.

Son nəticə: **API 63/63 · UI 44/44 · Responsiv 48/48 · Reconnect 7/7 · Proxy 12/12**.
Workers rejimi: **API 63/63 · WebSocket 24/24 · Brauzer 14/14** (push gecikməsi ~17 ms).

---

## 8.1. Loqo və brend qrafikası

**Hazır:** `public/img/logo.png` (şəffaf fonlu azerconnect GROUP loqosu) və `public/img/favicon.png` əlavə olunub — başlıqda avtomatik görünür, tünd loqo üçün açıq «çip» fonu avtomatik qurulur.

Loqo dəyişdirmək üçün **kod dəyişmək lazım deyil** — sadəcə faylı əvəz edin (`logo.svg` prioritetlidir):

| Fayl | Nə üçün |
|---|---|
| `public/img/logo.svg` (və ya `.png` / `.webp`) | Başlıqdaki loqo — bütün səhifələrdə |
| `public/img/value-1.svg` … `value-3.svg` | Dəyər ikonları (yoxsa `◇`) |
| `public/img/favicon.svg` və ya `.png` | Brauzer nişanı |

Şəkil varsa avtomatik istifadə olunur, yoxsa placeholder qalır (`App.Brand` — `public/js/common.js`).
Tələblər: şəffaf fon, açıq rəng (tünd interfeys), enli format (hündürlük avtomatik 30 px, mobil 24 px).
Ətraflı: [`public/img/README.md`](public/img/README.md).

```bash
cp logo.svg public/img/logo.svg
git add public/img && git commit -m "loqo" && git push
```

---

## 9. Cloudflare-ə deploy

Tam təlimat: **[DEPLOY.md](DEPLOY.md)**. İki işlək variant var:

**C. Sıfır server (tövsiyə olunur)** — statik sayt + API + real-time + baza hamısı Cloudflare-də:
Workers Static Assets + Worker router + **Durable Objects** (otaq başına) + **WebSocket**.
Xarici host, cold start, disk yoxdur.

```bash
npm run dev:workers            # lokal: http://127.0.0.1:8787 (konfiq: wrangler.workers.toml)
./scripts/deploy-workers.sh    # → https://tam-siqnal.<hesab>.workers.dev

# testlər (Workers rejimi)
BASE=http://127.0.0.1:8787 node test/flow-test.mjs                        # 63/63
BASE=http://127.0.0.1:8787 npm run test:ws                                # 24/24, push ~17ms
BASE=http://127.0.0.1:8787 npm run test:workers-ui                        # 14/14 brauzer
```

**A. `pages.dev` ünvanı mütləqdirsə** — statik hissə Pages-də, `/api/*` → Pages Function proxy
(`functions/api/[[path]].js`), real-time server (SSE + fayl bazası) → Render / Fly / Docker.
Sıfırdan tam bələdçi: **[DEPLOY-PAGES.md](DEPLOY-PAGES.md)**.

```bash
npm start                      # API  → 127.0.0.1:3000
npm run dev:pages              # Pages + Functions → 127.0.0.1:8788 (hesab lazım deyil)
BASE=http://127.0.0.1:8788 node test/flow-test.mjs   # 63/63 proxy üzərindən
node test/proxy-test.mjs       # proxy funksiyası: 12/12

npx wrangler login
./scripts/deploy-cloudflare.sh https://SIZIN-API.onrender.com   # → https://saytinadi.pages.dev
```

Klient hər iki rejimi avtomatik seçir (`public/js/net.js`): **WebSocket → SSE → polling**.

---

## 10. Arxitektura — iki rejim

| Qat | Node rejimi (`node server.js`) | Workers rejimi (`wrangler deploy`) |
|---|---|---|
| HTTP | `server.js` (Node http) | `worker/index.js` |
| Oyun məntiqi | `lib/rooms.js` | **eyni fayl** |
| Vəziyyət | `data/db.json` (`lib/store.js`) | Durable Object yaddaşı |
| Real-time | SSE `/api/stream` | WebSocket `/api/ws` |
| Taymer | 500 ms `setInterval` | DO Alarms |
| Admin sessiyası | yaddaşda token | HMAC-imzalı token |

## 11. Korporativ dəyərlər (dəyişdirilmir)

1. **Mövqeyini bildir** — Speak up
2. **Mənə güvən** — Count on me
3. **Məhdudiyyətləri mübahisələndir** — Be disruptive

Bu üç dəyər oyunun missiya strukturu, interfeys mətnləri və yekun ekranının əsasını təşkil edir; əlavə dəyər yaradılmır.

# ADDIM-ADDIM — `saytınadı.pages.dev` (Variant A)

Hər addımda iki şey var: **nə edirəm** və **nə görməliyəm**. Yoxlama görünmürsə, növbəti addıma keçməyin.
Ümumi vaxt: **20–25 dəqiqə**. Lazım olan: GitHub, Render, Cloudflare hesabları (hamısı pulsuz açılır).

---

## Mərhələ 1 — Reponu GitHub-a qoy (5 dəq)

**1.1** GitHub → sağ yuxarı **+** → **New repository**
- Repository name: `tam-siqnal`
- Private seçə bilərsiniz (Pages private reponu da oxuyur)
- **Create repository** (README/gitignore/lisens əlavə etməyin)

**1.2** Terminalda (bu qovluqda):

```bash
cd /home/user
git remote add origin https://github.com/<İSTİFADƏÇİ>/tam-siqnal.git
git push -u origin main
```

> Repo artıq hazırdır (ilk commit atılıb, 81 fayl izlənir). Əgər `git` xətası gəlsə:
> `git init -b main && git add -A && git commit -m "Tam siqnal"` sonra yuxarıdakı iki sətri təkrarlayın.

**✅ Görməliyəm:** GitHub səhifəsində `public/`, `worker/`, `functions/`, `server.js`, `DEPLOY.md` görünür. `node_modules` **yoxdur**.

---

## Mərhələ 2 — API serverini Render-də qaldır (7 dəq)

**2.1** [render.com](https://render.com) → **Get Started** → **GitHub ilə qeydiyyat** (kart tələb etmir).

**2.2** Sağ yuxarı **New +** → **Blueprint** → `tam-siqnal` reponu seç → **Connect**.

**2.3** Render `deploy/render.yaml` faylını oxuyub plan göstərəcək → **Apply**.
Sonra servis açılır → **Environment** bölməsi:

| Key | Value |
|---|---|
| `ADMIN_PASSWORD` | öz güclü parolunuz (məs. `Siqnal-2026-Az`) |

**2.4** İlk deploy bitənə qədər gözləyin (2–3 dəq, loqda `Live` yazılacaq).
Yuxarıda ünvan görünəcək: `https://tam-siqnal-api.onrender.com` (adınız fərqli ola bilər).

**2.5** Yoxlama — brauzerdə açın:

```
https://tam-siqnal-api.onrender.com/api/health
```

**✅ Görməliyəm:** `{"ok":true,"transport":"sse","rooms":0,...}`

> ⚠️ `transport":"sse"` sözü vacibdir. `"ws"` görünürsə, səhvən Worker ünvanını açmısınız.
> ⚠️ Pulsuz planda server 15 dəq boşluqdan sonra yatır → ilk açılış 30–60 s çəkə bilər.
> Tədbir günü üçün **Starter ($7/ay)** seçin: yatmır və **Disk** əlavə etmək mümkün olur
> (Settings → Disks → mount path `/var/data` + `DATA_DIR=/var/data`). Pulsuz planda disk yoxdur,
> ona görə restartda otaqlar silinir.

---

## Mərhələ 3 — Cloudflare Pages layihəsi (5 dəq)

**3.1** [dash.cloudflare.com](https://dash.cloudflare.com) → qeydiyyat → sol menyuda **Workers & Pages**.

**3.2** **Create** → **Pages** sekmesi → **Connect to Git** → GitHub-ı icazələndir → `tam-siqnal` → **Begin setup**.

**3.3** Formu **eynilə** bu kimi doldurun:

| Sahə | Dəyər |
|---|---|
| Project name | `tam-siqnal` → ünvan: `tam-siqnal.pages.dev` (başqa ad yazsanız, ünvan da dəyişir) |
| Production branch | `main` |
| Framework preset | **None** |
| Build command | **(boş buraxın)** |
| Build output directory | `public` |
| Root directory | **(boş / `/`)** |

**3.4** **Save and Deploy** → 30–60 s gözləyin.

**✅ Görməliyəm:** `https://tam-siqnal.pages.dev` açılır və ana səhifə (TAM SİQNAL, animasiyalı şəbəkə) görünür.
Oyunun özü hələ işləməyəcək — API ünvanı verilməyib. Bu normaldır.

> Xəta: `Durable Objects ... not exported` → repoda kök `wrangler.toml` var. Bizdə `wrangler.workers.toml` adlandırılıb, dəyişməyin.

---

## Mərhələ 4 — API ünvanını Pages-ə bağla (2 dəq)

**4.1** Pages layihəsi → **Settings** → **Variables and Secrets** (köhnə adı *Environment variables*) → **Add**

| Name | Value | Environment |
|---|---|---|
| `API_ORIGIN` | `https://tam-siqnal-api.onrender.com` | Production (+ Preview) |

**4.2** **Save**. Dəyişən yalnız yeni deploy-da tətbiq olunur:
**Deployments** → ən son deploy → **⋯** → **Retry deployment**.

**4.3** Yoxlama — brauzerdə:

```
https://tam-siqnal.pages.dev/api/health
```

**✅ Görməliyəm:** `{"ok":true,"transport":"sse","rooms":0,...}` (yəni Pages proxy API-yə çatır).

Xəta variantları:
- `API_ORIGIN_NOT_CONFIGURED` → dəyişən yazılmayıb və ya **Retry deployment** edilməyib
- `502 UPSTREAM_UNREACHABLE` → API ünvanı səhvdir və ya Render yatıb (birinci `/api/health`-i birbaşa açın)

---

## Mərhələ 5 — Oyunu canlı yoxla (5 dəq)

**5.1** `https://tam-siqnal.pages.dev/admin` → parolunuzla giriş.

**5.2** **Otaq yarat** → 6 rəqəmli kod + QR görünür.

**5.3** Telefonla QR-ı skan edin → `https://tam-siqnal.pages.dev/register?room=XXXXXX` açılmalıdır.

**5.4** 5 cihazla (və ya 5 brauzer pəncərəsi ilə) qeydiyyatdan keçin → gözləmə otağında sayğac `5/5` → 5 saniyə gerisayım → **Missiya 1**.

**5.5** Yuxarı sağ küncdə **«BAĞLANTI VAR»** yazısı olmalıdır (bu, canlı SSE bağlantısıdır).

**5.6** Bir cihazı kilidləyin, 15 saniyə sonra açın → oyun özü bərpa olunur, iştirakçı yenidən qoşulur.

**✅ Görməliyəm:** hər addımda 5 cihaz eyni anda dəyişir, taymer 45:00-dan aşağı sayır, admin paneldə bağlantı statusları görünür.

---

## Mərhələ 6 — Sonrakı düzəlişlər (hər dəfə 2 dəq)

```bash
git add -A && git commit -m "düzəliş" && git push
```

**✅ Görməliyəm:** Cloudflare Pages ~1 dəqiqəyə, Render ~2 dəqiqəyə özü yenilənir. Heç bir düymə basmaq lazım deyil.

---

## Hazırlıq yoxlaması (istəsəniz)

```bash
./scripts/preflight-pages.sh https://tam-siqnal-api.onrender.com
```

`✅ Hazırdır` yazmalıdır. Hər hansı `✗` varsa, sətri oxuyun — orada səbəb yazılıb.

---

## Tez-tez ilişilən yerlər

| Nə görürəm | Nə etməliyəm |
|---|---|
| Sayt açılır, amma qeydiyyat işləmir | Mərhələ 4 (API_ORIGIN + Retry deployment) |
| İlk açılış 30–60 s | Render free yuxudan oyanır → Starter plan və ya Fly |
| QR `localhost` göstərir | Saytı `pages.dev` ünvanından açın |
| Restartdan sonra otaqlar yox | Disk + `DATA_DIR` (yalnız pullu planda) |
| Tam sıfır server istəyirəm | `DEPLOY.md` → Variant C (`./scripts/deploy-workers.sh`) |

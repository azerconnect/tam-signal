# Loqo və brend qrafikası

**Hazır vəziyyət:** `logo.png` (azerconnect GROUP, şəffaf fon) və `favicon.png` artıq əlavə olunub —
saytın başlığında avtomatik görünür.

Bu qovluqda **rəsmi loqo** saxlanılır. Fayl varsa oyun onu **avtomatik** istifadə edir,
yoxsa dizaynda olan **placeholder** («LOQO ÜÇÜN YER») qalır. Kod dəyişmək lazım deyil.

## Loqo

| Fayl adı | Format | Nə üçün |
|---|---|---|
| `logo.svg` | SVG (tövsiyə) | Başlıqdaki loqo — bütün səhifələrdə |
| `logo.png` | PNG, şəffaf fon, ≥ 600×160 px | SVG olmadıqda |
| `logo.webp` | WebP | ehtiyat variant |

**Tünd loqo avtomatik aşkarlanır** və arxasına açıq (ağ) yumşaq «çip» qoyulur ki, tünd göy fonda
görünsün. Açıq rəngli loqo qoysanız, çip avtomatik söndürülür (`App.Brand.inspect()` — parlaqlıq ölçümü).

Qaydalar:
- Ad **dəqiq** `logo.svg` olmalıdır (kiçik hərflərlə).
- Fon **şəffaf**, loqo **açıq rəngdə** (ağ / #EAF6FF) — interfeys tünd göy fondadır.
- Hündürlük avtomatik 30 px-ə (mobil 24 px) salınır, eni 190 px-i keçmir. Ona görə loqo **enli** (horizontal) olmalıdır.
- Tünd fon üçün ayrıca ağ versiya varsa, onu istifadə edin.

## Dəyər ikonları (istəyə bağlı)

| Fayl adı | Dəyər |
|---|---|
| `value-1.svg` | 01 · Mövqeyini bildir / Speak up |
| `value-2.svg` | 02 · Mənə güvən / Count on me |
| `value-3.svg` | 03 · Məhdudiyyətləri mübahisələndir / Be disruptive |

Fayl yoxdursa `◇` placeholder göstərilir. SVG təsviri 26×26 px ölçüsündə açıq rəngdə olmalıdır.

## Favicon

`favicon.svg` və ya `favicon.png` (32×32) — brauzer nişanında görünəcək.

## Necə əlavə etmək

1. Faylları **bu qovluğa** (`public/img/`) kopyalayın
2. Dəyişikliyi göndərin:
   ```bash
   git add public/img
   git commit -m "loqo əlavə edildi"
   git push
   ```
3. Pages/Worker ~1 dəqiqəyə yeni versiyanı yayımlayır; brauzerdə `Ctrl + F5`

> Yoxlamaq üçün: ana səhifəni açın — başlıqda placeholder əvəzinə loqonuz görünməlidir.

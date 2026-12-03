# 🌟 MehrNur — Inklyuziv ta'lim platformasi

**Jonli demo:** <https://muxammadova1013.github.io/mehrnur/>

Bolalar uchun logopedik talaffuz mashqlari. So'zlar mavzularga bo'lingan, har bir mashqda emoji, bo'g'inlarga bo'linish va tovush uchun maslahat beriladi. Muvaffaqiyatli talaffuz uchun yulduzchalar yig'iladi.

## Imkoniyatlar

- **10 mavzu, 103 ta so'z**: Oziq-ovqat, Hayvonlar, Oila, Uy jihozlari, Tabiat, Tana a'zolari, Maktab, Transport, Ranglar, Raqamlar va shakllar
- Mikrofon orqali talaffuzni tekshirish (Chrome va Edge tavsiya etiladi)
- So'zni ovozli eshitish
- Har bir so'z uchun emoji, bo'g'in va maslahat
- Natijalar brauzerda saqlanadi: yulduzchalar, o'rganilgan so'zlar, mavzu progressi
- Mobil qurilmalarga moslashgan, klaviatura va ekran o'quvchi uchun qulay
- Backend ishlamasa ham statik rejimda ishlaydi (GitHub Pages uchun)

## Sahifalar

| Sahifa | Tavsif |
| --- | --- |
| `fronted/index.html` | Mavzular ro'yxati va progress |
| `fronted/mashq.html?mavzu=hayvonlar` | Tanlangan mavzu bo'yicha mashq |
| `fronted/mashq.html?mavzu=aralash` | Barcha mavzular aralash |
| `fronted/yutuqlar.html` | Yulduzchalar va o'rganilgan so'zlar |

## Kompyuterda ishga tushirish

```powershell
py backend/api.py
```

Brauzerda oching: <http://127.0.0.1:8001>

Server portini o'zgartirish:

```powershell
py backend/api.py --port 9000
```

## GitHub Pages orqali internetga chiqarish

1. Repo **Settings → Pages** bo'limiga o'ting.
2. **Build and deployment → Source: Deploy from a branch** ni tanlang.
3. Branch: `main`, folder: `/ (root)` va **Save** tugmasini bosing.
4. Bir necha daqiqadan so'ng sayt manzili tayyor bo'ladi:

```
https://FOYDALANUVCHI.github.io/REPO/fronted/index.html
```

Repo ildizidagi `index.html` avtomatik ravishda shu sahifaga yo'naltiradi. Frontend ma'lumotlarni avval backend API'dan, u ishlamasa `data/exercises.json` faylidan oladi.

## Render orqali backend bilan chiqarish

Repoda `render.yaml` va `Procfile` mavjud.

1. [Render](https://render.com) da GitHub bilan ro'yxatdan o'ting.
2. **New → Blueprint** ni tanlab, reponi ulang.
3. Render `render.yaml` asosida xizmatni yaratadi.

Qo'lda sozlash uchun start buyrug'i:

```bash
python backend/api.py --host 0.0.0.0 --port $PORT
```

## Tuzilma

```text
backend/api.py          API va statik fayllar serveri
data/exercises.json     Mavzular va so'zlar
fronted/
  index.html            Mavzular sahifasi
  mashq.html            Mashq sahifasi
  yutuqlar.html         Natijalar sahifasi
  css/style.css         Umumiy uslublar
  js/shared.js          API, saqlash va talaffuz tekshiruvi
  js/index.js           Mavzular sahifasi logikasi
  js/mashq.js           Mashq sahifasi logikasi
  js/yutuqlar.js        Natijalar sahifasi logikasi
```

## Eslatma

Nutqni aniqlash (Speech Recognition) faqat xavfsiz HTTPS manzilda yoki `localhost`da ishlaydi. GitHub Pages HTTPS taqdim etadi. Brauzer sifatida Chrome yoki Edge'dan foydalanish tavsiya etiladi.

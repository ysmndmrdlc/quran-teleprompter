# Kur'an Teleprompter — Meta Ray-Ban Display

Harekeli (üstün, esre, ötre, şedde, cezm, med) Kur'an-ı Kerim'i Meta Ray-Ban Display
gözlüğünde teleprompter gibi yukarı akarak okumak için bir **Web App**.

## Kullanım (Neural Band)
| Hareket | Tuş | Ne yapar |
|---|---|---|
| Pinch (tık) | Enter | Başlat / durdur |
| Sağa kaydır | → | Hızlandır (0.25x – 3x) |
| Sola kaydır | ← | Yavaşlat |
| Aşağı kaydır | ↓ | Sonraki ayet |
| Yukarı kaydır | ↑ | Önceki ayet |
| Geri tuşu | — | Menüye dön |

Menüden sure, cüz (1–30) veya sayfa (1–604, Medine mushafı) seçilir. Kaldığın yer saklanır;
"Devam et" oradan sürdürür. İlk açılıştan sonra tüm sureler önbelleğe alınır (internetsiz çalışır).

## Gözlüğe ekleme
1. Meta AI uygulaması v272+, gözlük yazılımı v125+.
2. Meta AI uygulamasında *App version*'a 5 kez dokunup Developer Mode'u aç.
   (9 Aralık 2026'dan itibaren Meta geliştirici hesabının doğrulanmış olması gerekiyor.)
3. Devices → Display Glasses settings → App connections → Web apps → **Add a web app**,
   ad: `Kuran`, URL: **https://ysmndmrdlc.github.io/quran-teleprompter/**

Tek dokunuşla ekleme bağlantısı (QR'a çevrilip telefonla okutulabilir):
`fb-viewapp://web_app_deep_link?appName=Kuran&appUrl=https%3A%2F%2Fysmndmrdlc.github.io%2Fquran-teleprompter%2F`

## Geliştirme
```bash
cd site && python3 -m http.server 4173   # http://127.0.0.1:4173 (600×600 pencerede dene)
node --test tests/*.test.mjs             # testler
node scripts/build-data.mjs              # veriyi yeniden üret (gerekmez, data/ repoda)
```
Masaüstünde ok tuşları + Enter Neural Band'i taklit eder; Esc geri gider.
Meta'nın *Meta Ray-Ban Display Simulator* Chrome eklentisiyle de denenebilir.
`site/` klasörü statik; herhangi bir HTTPS sunucusunda (ör. GitHub Pages) yayınlanabilir.
Dosyalar değişince `site/sw.js` içindeki `VERSION`'ı artır.

## Kaynaklar ve atıf
- Metin: King Fahd Glorious Qur'an Printing Complex (KFGQPC) Hafs metni, Quran.com API v4
  (`text_qpc_hafs`) üzerinden, değiştirilmeden.
- Hat: KFGQPC Uthmanic Script HAFS (UthmanicHafs1Ver18), KFGQPC tarafından ücretsiz dağıtılır.

# Kur'an Teleprompter — Meta Ray-Ban Display Web App (kısa tasarım)

## Amaç
Arapça okumayı yeni öğrenen kullanıcı, Kur'an-ı Kerim'i Meta Ray-Ban Display gözlüğünde
teleprompter gibi yukarı akan, harekeli hat ile okuyabilsin.

## Hedefler
- Osmanlı (Uthmani) Hafs metni, TAM hareke (üstün/esre/ötre/şedde/cezm/med), KFGQPC Hafs fontu.
- Büyük punto, geniş satır aralığı, siyah zemin + açık yazı (yeni okuyan için).
- Otomatik akış; Neural Band ile duraklat / hız +/- / ayet ileri-geri.
- Sure / cüz / sayfa seçerek başlama; kaldığın yeri localStorage'da saklama.
- Metin + font uygulamayla birlikte gelir (offline çalışır).
- GitHub Pages (HTTPS) üzerinde yayın; Meta AI app > Add a Web App.

## Hedef dışı
Meal, ses/kıraat, MCP, telefon uygulaması.

## Yaklaşımlar
1. **Web App (seçildi)** — HTML/CSS/JS, gözlükte doğrudan çalışır, en hafif yol.
2. Device Access Toolkit (native iOS/Android) — bu iş için gereğinden ağır.
3. MCP sunucusu — yapay zekâya araç bağlar, ekrana sayfa çizemez; amaca uymuyor.

## Yapanın kararına bırakılanlar
- Neural Band hareketlerinin tuş eşlemesi (Meta starter kit'e göre).
- Metin kaynağı: Tanzil Uthmani (değiştirilmeden, atıfla); font: KFGQPC Uthmanic Hafs.

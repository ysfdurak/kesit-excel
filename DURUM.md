# Durum

Bu tablo projenin şu anki gerçek durumudur; ayrıntı `docs/` altındaki proje rehberindedir.
Her sürümde ya da doğrulamada güncellenir; `tools/durum-kontrol.mjs` CI'da tutarlılığını denetler (şablon: ysfdurak.com/sablonlar/durum).

| Alan | Değer |
|---|---|
| **Sürüm** | 0.11.1 |
| **Son doğrulama** | 2026-12-29 · 0.11.1: MCP'de alan sayısı tutmayan CSV satırı söylenir, kapanmayan tırnakta dosya okunmaz; kurum kurulumunda geri bildirim düğmesi: tests/mcp.test.mjs, npm test 275/275 · önceki: 2026-12-28 · 0.11.0: metin olarak yazılmış sayı uyarısı ve ondalık virgül; bağımsız denetimde 706 formülün 154'ünü yalnız yeni, 0'ını yalnız eski sürüm doğru yaptı, 385 görevin cevabı değişmedi (LibreOffice karşılaştırması; gerçek Excel'de denenmedi) · önceki: 2026-12-24 · Tekrar bölümü (1-3-7-16-35 gün), ortak kayıt parçası; 0.9.4 kaydı ve yedeğiyle açılınca ilerleme eksiksiz (`tests/kayit.test.mjs`); 252 test · önceki: 2026-12-24 · bütün metin “sen” diye konuşuyor, hiçbir ipucu çözümü yazmıyor (`tests/metin-dili.test.mjs`), ağır görevlerin denetimi yaklaşık 5 kat hızlı; 246 test · önceki: 2026-12-24 · sınır değeri ve hata nedeni: 385 formül görevinin çözümü geçiyor, eşitliği yanlış yazılmış 84 denemeden 82’si reddediliyor (kalan 2’nin gerekçesi `tests/esik.test.mjs`’te); seviye testi yedekle taşınıyor; 242 test, LibreOffice 300/300 · önceki: 2026-12-24 · ortak gezinme: “‹ Kesit”, her derste Önceki/Sonraki, kaldığın ders ana sayfa kartında; beş uygulama ve ana sayfa telefonda uçtan uca denendi (ysfdurak.github.io `tests/gezinme`) · önceki: 2026-12-23 · yedinci tur: 14 soruda şıklar karşıt düzende yeniden yazıldı; konuyu bilmeyen çözücü %25 → %22 (şans %25) · önceki: 2026-12-23 · altıncı tur: 37 soruda ikişerli karşıt şıklar; konuyu bilmeyen çözücü %35 → %25 (şans %25) · önceki: 2026-12-23 · kör çözücü ölçümü artık 11 karışımın ortalaması: %35 (şans %25) · önceki: 2026-12-22 · ikinci tur, 22 şık: konuyu bilmeyen çözücü %43 → %36 (şans %25) · önceki: şıklar bilmeden çözülemesin: 115 sorunun şıkları yeniden yazıldı; konuyu bilmeyen çözücü %86 → %43 (şans %25), `tests/soru-denetimi.cjs` CI’da · önceki: 2026-12-15 · yeni adrese geçiş: yönlendirme, ilerleme aktarımı ve çevrimdışı açılış Chrome'da denendi · önceki: 2026-12-01 · GitHub proje denetim kaydı (GH-001…038) gözden geçirmesi, CI yeşil |
| **Test** | `npm test` + sözdizimi |
| **Demo** | https://kesit.ysfdurak.com/excel/ |
| **Yayın** | Cloudflare Workers (`wrangler.jsonc`), `main` dalından otomatik. GitHub Pages açık kalır: eski adresten yönlendirme ve ilerleme aktarımı (`tasima.js`) oradan çalışır |
| **Bilinen sınır** | Türkçe Excel gösterim adlarının bir kısmı Windows’ta elle doğrulanmalı (`docs/PROJE.md`). |
| **Sonraki adım** | Türkçe Excel’de ders kitaplarını açıp dene (kullanıcı). |

Commit bilgisi bilerek bu tabloda yok: belge kendi commit'ini yazamaz; doğrulanan commit, CI çalıştırmasının özetinde görünür.

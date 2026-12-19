# Kesit Excel MCP sunucusu

Kesit Excel'in formül motoru ve alıştırmaları, Claude Desktop gibi MCP istemcilerinin kullanabileceği yerel bir sunucu olarak da çalışır. Web uygulamasıyla **aynı kodu** kullanır (`docs/motor/`, `docs/icerik/`); iki taraf ayrı ayrı bakım istemez.

## Kurulum

```bash
git clone https://github.com/ysfdurak/kesit-excel
cd kesit-excel/mcp && npm ci
```

Node 20 ya da üstü gerekir. `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "kesit-excel": {
      "command": "node",
      "args": ["/tam/yol/kesit-excel/mcp/server.mjs", "/Users/siz/Belgeler/excel"]
    }
  }
}
```

Sondaki klasör(ler) **izinli klasörlerdir**: `formul_hesapla` yalnız bunların içindeki `.csv`/`.tsv` dosyalarını okuyabilir (`.txt` okunmaz: not ve parola dosyası olabilir) (en fazla 5 MB). Klasör verilmezse dosya okuma kapalıdır ("Dosya okuma kapalı" hatası); formüller yine çalışır. Sunucu dosya **yazmaz**, ağa çıkmaz.

## Araçlar

| Araç | Girdi | Çıktı |
|---|---|---|
| `formul_hesapla` | `formul`; isteğe bağlı `sayfa`, `hucre`, `veri` (satırlar, ilk satır başlık) ya da `csv_dosya` | `sonuc`, Türkçe `gosterim`, taşan dizinin boyutu ve ilk 50 satırı, kullanılan işlevler (TR/EN), hata açıklaması |
| `formul_cevir` | `formul`, `hedef` (`tr`/`en`) | Çevrilmiş formül (boşluklar korunur) |
| `islev_bilgisi` | `ad` ya da `ara` / `kategori` | Söz dizimi, açıklama, örnek, işlevin geçtiği dersler |
| `alistirma_getir` | `ders` (m4-d3), `alistirma` (a1), `cozum_goster`; ya da `rol` | Soru, sayfa ve sütunlar, hedef hücre, ipuçları; rolün ders sırası |
| `alistirma_denetle` | `ders`, `alistirma` ve alıştırmanın türüne göre `formul` / `pivot` / `adimlar` / `grafik` / `kurallar` / `pano` / `vba` / `secim` / `dogrulama` / `bicim_kodu` / `hucre` / `sayi` / `yeni_ad` (LAMBDA tanımı dahil) / `filtre` (Gelişmiş Filtre: `{ liste, olcut, benzersiz, hucreler }`) / `birlestir` (`{ kaynaklar, islev, solSutun, ustSatir }`) / `pano.zaman` (Zaman Çizelgesi) / `model` | `tamam`, açıklama, gizli denemede yakalandı mı, ipucu, (Power Query için) M kodu |
| `grafik_ciz` | `sayfa`, `alan` (A1:D5) ya da `pivot`; `secenek` (`tur`, `baslik`, `yigin`, `eksenMin`, `veriEtiketi`, `egilim`…), `tema`, `genislik` | Kategori ve seri adları, renkleri gömülü `svg` metni |
| `durum_cozumle` | `tur` (`hedefAra` \| `cozucu`), `sayfa`, `model`, isteğe bağlı `hucreler` | Hedef Ara: bulunan değer ve sonuç; Çözücü: değişken değerleri, amaç, "doğrusal değil" ya da "olurlu değil" iletisi |
| `makro_calistir` | `kod` (VBA), isteğe bağlı `sayfa`, `makro`, `oku` (en çok 500 hücre), `girdiler` (InputBox) | `tamam`, hata satırı ve iletisi, MsgBox/Debug.Print çıktısı, yazılan hücre sayısı, okunan değerler |

Hazır sayfalar: Satışlar, Ürünler, Personel, İzinler, Teslimat, Bütçe, Tatiller, Bayi, Müşteri ham, Ürün ham, Hedef; model sayfaları: Kredi, Yatırım, Fiyat, Üretim, Vardiya, Denetim, Listeler, Kayıt, İadeler, Ocak, Şubat, Mart, Çeyrek, Görevler, Bölgeler, Vardiyalar, Talep. Her veri sayfası aynı adla bir Excel Tablosudur: `=TOPLA(Satışlar[Adet])`. Kendi veriniz `Veri` sayfasına A1'den yazılır; metin değerler Türkçe girişe göre çevrilir ("1.250,50" → 1250,5; "15.03.2025" → tarih).

## Örnek konuşmalar

- "Satışlar sayfasında Web kanalından gelen Kitap adedini Türkçe formülle hesapla." → `formul_hesapla`
- "Bu formülü İngilizce Excel'e çevir: =EĞER(DÜŞEYARA(A2;$F$2:$G$9;2;YANLIŞ)>1,5;"evet";"hayır")" → `formul_cevir`
- "Finans rolü için ders sırasını ver, sonra 12.4'ün ikinci alıştırmasını getir." → `alistirma_getir`
- "Şu formülüm doğru mu: =ETOPLA(F2:F241;"Elektronik";H2:H241)" → `alistirma_denetle`
- "Kategori başına toplam adedi çubuk grafikle çiz." → `grafik_ciz` (pivot: satir Kategori, değer Adet)
- "Bu makro 300 satırlık veride de çalışır mı?" → `makro_calistir`, sonra `alistirma_denetle` (vba)
- "Vardiya sayfasında en az kaç operatörle haftayı kapatırız?" → `durum_cozumle` (cozucu, tamsayı)
- "İade nedenlerinin Pareto grafiğini çiz" → `grafik_ciz` (sayfa İadeler, alan A1:B9, tur pareto)
- "Depo taşıma planını Gantt olarak göster" → `grafik_ciz` (sayfa Görevler, alan A1:C9, tur gantt; tarih sütunu kendiliğinden seri olur)
- "=GRUPLAÖLÇÜT(F2:F241;H2:H241;TOPLA) ne döndürür?" → `formul_hesapla`

## Güvenlik

- Yalnız okuma: dosya yazma aracı yok, tüm araçlar `readOnlyHint`.
- İzinli klasör denetimi gerçek yol (`realpath`) üzerinden yapılır; sembolik bağla dışarı çıkılamaz.
- VBA yorumlayıcısı yalnız bellekteki kopya kitap üzerinde çalışır; dosya, ağ, kabuk, `CreateObject` ve Windows API yoktur. 2 milyon adım ve 300.000 hücre yazma sınırı sonsuz döngüyü durdurur.
- Formül uzunluğu 4000 karakter, iç içe işlev 64, dizi 200.000 hücre, CSV 5 MB ile sınırlı; motor `eval` kullanmaz.

# Sürüm notları

## Yayınlanmadı

- **Özet tabloda tıklanan sayının formülü hep aynı sonucu verir:** Say özetinde boş değerler de sayılıyor, (boş) satırında ölçüt "null" yazılıyor, 0,05 gibi öğeler noktalı yazıldığı için formül hata veriyordu.
- **Ölçüt boş hücreye bağlıysa 0 sayılır** (EĞERSAY, ETOPLA, ÇOKETOPLA ailesi), Excel'deki gibi. Boş hücreleri saymak için ölçüte `""` yazılır.
- **`=0,1+0,2=0,3` DOĞRU:** karşılaştırma işleçleri sayılara Excel gibi 15 basamakla bakar; tutar denkliği kontrolünde olmayan fark görünmez.
- **YILORAN hesaplanıyor** (beş temelin beşi); önceden tanınan adlar arasındaydı ama #AD? veriyordu. 213 işlev.
- **Grafik ve koşullu biçim eşiği:** 0.5 yazınca 5, 1.250 yazınca 1,25 okunuyordu; kutular artık hücreye yazılan sayı gibi okunur, okunamayan değer söylenir.
- **İki sekme:** tema ve rol öbür sekmeden geri dönmez, silinen taslak geri gelmez.

## 0.11.1 · 29 Aralık 2026 (Bozuk CSV)

- **MCP'de bozuk CSV söylenir:** alan sayısı başlıkla tutmayan satır varsa sonuçla birlikte satır numarası yazılır; kapanmayan tırnakta dosya okunmaz.
- **Geri bildirim:** sayfanın altındaki düğme kurum kurulumunda da çalışır, ağ isteği göndermez.

## 0.11.0 · 28 Aralık 2026 (Metin olarak yazılmış sayı)

- **Hücredeki metin sayı toplama girmiyor:** `=TOPLA(A1;3)` yazıp A1'de metin olarak saklanmış "5" varsa sonuç 8 çıkıyordu; Excel gibi 3 çıkıyor. ORTALAMA, MAK, MİN, ÇARPIM, BAĞ_DEĞ_SAY, ORTANCA ve NBD de aynı. Aralıkta (`A1:A9`) zaten doğruydu; ders 3.1'in anlattığı da bu. Doğrudan yazılan metin (`=TOPLA("5";3)`) ve işleç (`=A1+3`) eskisi gibi 8 verir.
- **`=B1*(1+0,2)` çalışıyor:** işlev ve noktalı virgül içermeyen formülde parantez içindeki ondalık virgül #FORMÜL veriyordu. KDV ve zam hesabının en yaygın yazımı artık 1,2 ile çarpıyor.
- **Metin olarak yazılmış sayı haber veriliyor:** formül böyle bir hücreye bakıyorsa altında tek satır çıkar: "D3'te metin olarak yazılmış sayı var; Excel bunu toplamaz." **Sayıya çevir** düğmesi hücreyi sayıya döndürür, sonuç yenilenir, **Geri al** eski hâline getirir. Hesap kendiliğinden değişmez. Excel'in yeşil üçgeni ve "Sayıya Dönüştür" seçeneğinin karşılığıdır; Formül atölyesinde ve derslerin canlı örneklerinde çıkar, alıştırmalarda çıkmaz. Tarih ve başı sıfırlı kod ("0034") sayılmaz.
  - Metin bir formülden geliyorsa (`=SOLDAN("120 TL";3)`) hangi hücrenin formülü olduğu yazar ve onu SAYIYAÇEVİR içine almanı söyler; formüle dokunmaz.
  - `=TOPLA(FİLTRE(…))`, SIRALA, BENZERSİZ, LET ve `=TOPLA(EĞER(aralık=…;…))` metni atladığında da çıkar.
  - Sicil, telefon, posta kodu gibi duran sütunda çevirme önerilmez.
  - **Geri al** başka formüle geçince de durur; birden çok çevirme sırayla geri alınır.
- **`=LN(2,5)`, `=ABS(-7,9)`, `=SQRT(6,25)` doğru sonuç veriyor:** adı iki dilde aynı ya da İngilizce olan tek bağımsız değişkenli işlevde ",5" sessizce atılıyordu (LN(2) = 0,693). Virgül artık ondalık okunuyor. İki bağımsız değişken alabilen işlevde (`=TRUNC(-7,9)`, `=ROUND(2,5)`, `=LOG(8,2)`, `=SUM(1,5)`) virgül eskisi gibi ayırıcıdır.
- **Eksik ya da fazla bağımsız değişken sessiz geçmiyor:** `=KUVVET(2,5)` 1, `=ROUND(2,567,1)` #SAYI! veriyordu; artık kaç tane beklendiğini söylüyor. Ayırıcı öğüdü yalnız formülde virgül varsa eklenir.
- **`İNDİS` başvuru döndürüyor:** `=TOPLA(İNDİS(D2:D9;4);1)` metni saymaz, `=TOPLA(İNDİS(D2:D9;1):İNDİS(D2:D9;3))` çalışır.

## 0.10.0 · 24 Aralık 2026 (Tekrar)

- **Tekrar bölümü:** çözdüğün her alıştırma 1, 3, 7, 16 ve 35 gün sonra yeniden gelir; yanlış yaptığın ertesi gün. Formül sorularında tablodaki sayılar her gün değişir. Önceden çözdüklerin günde on tane sıraya girer.
- **İlerleme daha güvende:** tarayıcıdan kalıcı saklama istenir; kayıt alanı dolarsa önce taslaklar bırakılır, ilerleme yazılır; 30 gündür yedek alınmadıysa hatırlatılır.
- **Büyük yedek yüklenebiliyor:** 200 KB'ı geçen yedek "Dosya çok büyük" deyip reddediliyordu.

## 0.9.4 · 24 Aralık 2026 (tek dil, düşündüren ipucu, donmayan denetim)

- **Uygulama "sen" diye konuşuyor:** ders, görev, ipucu, denetim ve yapay zekâ aracı metinlerindeki 1.600'den fazla "yazın, seçersiniz" öteki dört Kesit gibi "yaz, seçersin" oldu.
- **İpucu çözümü yazmıyor:** 46 görevde ipucu, cevabın kendisiydi. Artık hangi işlevin hangi sütunla kullanılacağını adım adım söylüyor.
- **Denetim ekranı dondurmuyor:** "Eksik değerler" dersinin son görevi gibi ağır formüllerde sonuç yaklaşık 5 kat hızlı geliyor.
- **Telefonda uygulamanın adı:** üst çubukta "‹ Kesit" yanında Excel işareti ve adı görünüyor.

## 0.9.3 · 24 Aralık 2026 (sınır değeri ve hata nedeni)

- **Sınır değeri denetleniyor:** "500 ve üstü" isteyen görevde "500'den büyük" yazan formül artık geçmiyor. Gizli kopyada bazı satırlar tam eşiğe eşitleniyor (prim, onay sınırı, tarih aralığı). Önceden 8 görev yanlış formülü "Doğru" sayıyordu.
- **Yanlış cevabın gerçek nedeni:** `$` uyarısı yalnız sorun gerçekten `$` ise çıkıyor ve hangi başvurunun nasıl yazılacağını söylüyor. İlk farklı satır girdisiyle gösteriliyor (J4 = 15%), hata sınır değerindeyse bu söyleniyor.
- **Seviye testi sonucu ve son ders yedekle taşınıyor:** yeni cihaza yüklenen yedekte önerilen modül kaybolmuyor.
- **EĞERSAY ailesi, metin saklanan numara:** müşteri no ya da barkod metin olarak saklanmışsa ölçüt onu da buluyor (Excel gibi). Ders 9.2'deki "Yinelenen" görevi bu yüzden hep boş sonuç veriyordu.
- **MCP, CSV okuma:** Türkçe Excel'in kaydettiği CSV'de harfler bozulmuyor; hücresinde `12"` geçen satırlar birleşmiyor.

## 0.9.2 · 22 Aralık 2026 (gerçek Excel dosyalarıyla sınama)

- **8 yeni işlev:** LN, LOG10, LOG, ÜS, STDSAPMA, STDSAPMAS, VAR, VARS. İnternetten indirilen 617 gerçek Excel dosyasındaki 8.578 formül motorda hesaplandı ve Excel'in dosyada sakladığı sonuçla karşılaştırıldı; bu işlevler gerçek dosyalarda geçiyor ama motorda yoktu.
- **ETOPLA, EĞERSAY ve benzerleri:** aralık yerine tanımsız bir ad yazılınca 0 dönüyordu; artık Excel gibi #AD? veriyor. Yanlış yazılmış ad sessizce sıfıra dönmüyor.

## 0.9.1 · 22 Aralık 2026 (kurum paketi)

- **Kurum paketi: nginx örneği düzeldi.** Örnek ayarla kurulunca tarayıcı uygulamayı açmak yerine dosyayı indiriyordu. Önceki paketi nginx'e kuranlar `types {` satırının üstüne `include /etc/nginx/mime.types;` ekleyerek de düzeltebilir.

## 0.6.2 (Kasım 2026): veri kitabı derslerle eşit

- **Veri kitabı (.xlsx):** 12 sayfadan 28 sayfaya; ders model sayfaları (Kredi, Yatırım, Üretim, Vardiya, Denetim, Bölgeler, Talep, Ocak/Şubat/Mart…) eklendi, başlıklı sayfalar Excel Tablosu (Satışlar[Adet] gerçek Excel'de çalışır). LibreOffice'te sonuçlar Kesit'le aynı.
- **Veri sayfası:** kitabı indirme kartı; model sayfalarında görünen "undefined" kaynak ve boş açıklama düzeltildi.

## 0.6.1 (Kasım 2026): bulmayı kolaylaştırma

- **Dersler:** arama kutusu, Temel/Orta/İleri süzgeci, katlanır modüller (ilk bitmemiş modül açık); telefonda sayfa 16.381 px'ten 4.392 px'e indi.
- **Sık hatalar ve mülakat:** arama kutusu ve sonuç sayısı. Üstteki **Ara** düğmesi işlevlerle birlikte ilgili dersleri de gösteriyor.
- **Düzeltmeler:** seviye testinde soru başlığının kart kenarına binmesi, telefonda kapalı menünün gölgesinin sol kenara sızması, masaüstünde süs şeridinin başlığa binmesi, ana sayfadaki seviye kartlarının paragraf yığınına dönmesi.

## 0.6.0 (Kasım 2026): Türkçe kurslardan ofis pratikleri

Türkçe kurumsal Excel eğitimleri (ULUSEM, ODTÜ, Yenibiriş, Boğaziçi Enstitüsü, IIENSTITU) ile karşılaştırmada eksik kalan konular.
- **Modül 21 · Ofis pratikleri, güvenlik ve paylaşım (7 ders):** kısayollar, Git > Özel ve formülle seri; renge göre filtre ve rengi üreten kuralı sayma; KÖPRÜ ile içindekiler ve FORMÜLMETNİ; not/açıklama ve birimli sayı biçimi (kg, lt, adet); tanımlayıcı istatistik ve Çözümleyici Araç Takımı; dosya şifreleme, değiştirme parolası, Belge Denetçisi; yazdırma, PDF ve PowerPoint'e bağlantılı aktarma, şerit özelleştirme.
- **Motor:** KÖPRÜ, FORMÜLMETNİ, ÇARPIKLIK, BASIKLIK, TRIMMEAN (190 işlev).
- 111 ders, 250 alıştırma; 152 test, LibreOffice 266/266.

## 0.5.0 (Kasım 2026): eksiklerin tamamlanması

0.4.0 karşılaştırmasında "yok" kalan konular.
- **Yeni dersler:** 18.8 Mevsimsellik ve mevsim endeksiyle tahmin (Tahmin Sayfası/ETS ile karşılaştırma), 18.9 Düzenli ifadeler (NORMİFADEAYIKLA, NORMİFADEDEĞİŞTİR, REGEXTEST; KVKK için e-posta maskeleme), 18.10 Taşma başvurusu `M2#`, TRIMRANGE ve PERCENTOF, 20.8 Zaman Çizelgesi ile dönem seçen pano.
- **Yeni alıştırmalar:** 18.1'de isteğe bağlı parametreli LAMBDA (`[oran]`, ISOMITTED), 19.3'te Veri > Birleştir (etiketsiz birleştirme Mart sırası yüzünden yakalanır).
- **Motor:** `M2#` taşma başvurusu, LAMBDA isteğe bağlı parametre ve ISOMITTED, REGEXTEST/NORMİFADEAYIKLA/NORMİFADEDEĞİŞTİR, PERCENTOF (GRUPLAÖLÇÜT'te iki bağımsız değişkenli özet), TRIMRANGE (185 işlev); Birleştir (`veriaraclari.js`).
- **Arayüz:** panoda Zaman Çizelgesi (ay ya da ay aralığı), formül denetiminde Gözcü Penceresi, Birleştir kutusu.
- **Bilinçli olarak yok:** harita grafiği (Excel'de Bing çevrimiçi hizmeti ister), TAHMİN.ETS algoritması, Hızlı Doldurma'nın desen tahmini, kamera aracı.
- 104 ders, 231 alıştırma; 145 test, LibreOffice 262/262.

## 0.4.0 (Kasım 2026): modern formüller, veri araçları, pano tasarımı

İleri Excel (Excel Off The Grid, Microsoft Press next-gen formulas, Udemy LAMBDA kursları) ve pano kurslarıyla (Gharani, My Online Training Hub, GoSkills, Udemy 50+ grafik, STL) ikinci karşılaştırmada çıkan eksikler.
- **Modül 18 · Modern formüller (7 ders):** LAMBDA ve adlandırılmış işlev; BYROW, BYCOL, MAP; SCAN ve REDUCE; GRUPLAÖLÇÜT ve ÖZETÖLÇÜT; SÜTUNA, SATIRSAR, GENİŞLET ve formülle özetlemeyi kaldırma; EĞİM, KORELASYON, TAHMİN.DOĞRUSAL; SIKLIK, TOPLAMA ve uçucu işlevler.
- **Modül 19 · Veri araçları (5 ders):** Gelişmiş Filtre (VE/YA DA, ile başlar, boş satır tuzağı), benzersiz kayıtlar, 3B başvuru ve Birleştir (sırası farklı Mart sayfasıyla), Hızlı Doldurma ve formül karşılığı, özel sıralama, Alt Toplam ve gruplama.
- **Modül 20 · Pano tasarımı ve özel grafikler (7 ders):** pano süreci (5 soru, taslak, yerleşim, koruma), madde grafiği ve ilerleme halkası, ibre ve ne zaman kullanılmayacağı, Pareto, Gantt/kelebek/halter, vurgu ve hedef çizgisi, vaka: formülle KPI panosu.
- **Motor:** LAMBDA (çağrı sözdizimi, Ad Yöneticisi, eta, kapanış), 28 yeni işlev (179), 3B başvuru, Gelişmiş Filtre, 8 grafik türü (24), vurgu ve hedef çizgisi, iki düzeyli kategori.
- **MCP:** `alistirma_denetle` Gelişmiş Filtre alır; grafik seçeneklerinde vurgu ve hedef çizgisi.
- 100 ders, 218 alıştırma, 20 soruluk seviye testi; 136 test, LibreOffice 255/255.

## 0.3.0 (Kasım 2026): kitap tasarımı, senaryo ve finans, ileri pano

Muadil müfredatlarla (Microsoft MO-211, Macquarie/Coursera Advanced, Gharani pano kursu, Maven Power Pivot) karşılaştırmada çıkan eksikler.
- **Modül 15 · Kitap tasarımı ve denetim (7 ders):** Excel Tablosu ve yapılandırılmış başvuru, adlandırılmış aralıklar, veri doğrulama (liste, sayı, tarih, özel, bağımlı liste), özel sayı biçimi, formül denetimi (izle, değerlendir), koruma ve hesaplama seçenekleri.
- **Modül 16 · Senaryo ve finans (7 ders):** DEVRESEL_ÖDEME, BD, GD, TAKSİT_SAYISI, FAİZ_ORANI; ödeme planı (FAİZTUTARI, ANA_PARA_ÖDEMESİ); NBD, İÇ_VERİM_ORANI, amortisman; Hedef Ara; Veri Tablosu ve Senaryo Yöneticisi; Çözücü ile ürün karması; vaka: haftalık vardiya planı (tamsayı).
- **Modül 17 · İleri pano ve pivot (6 ders):** hesaplanmış alan ve tuzağı, ayrıntıya inme ve ÖZETVERİAL, form denetimleri, dinamik grafik aralığı (FİLTRE, KAYDIR), dinamik başlık ve ilk N, veri modeline köprü.
- **Motor:** Tablo ve ad başvuruları; DOLAYLI, KAYDIR, ADRES, ÖZETVERİAL ve 16 finans işlevi (151 işlev); özel biçim, doğrulama, formül denetimi, Hedef Ara, Veri Tablosu, Senaryo, Çözücü (Simplex LP + dal-sınır), hesaplanmış alan, ayrıntı.
- **Arayüz:** ızgarada formül denetimi düğmeleri, doğrulama listesi ve geçersiz veri halkası; özet tabloda hesaplanmış alan ve çift tıkla ayrıntı; derslerde form denetimleri ve grafik önizleme.
- **MCP:** `durum_cozumle` aracı; `alistirma_denetle` yeni türleri kabul eder.
- 81 ders, 170 alıştırma, 17 soruluk seviye testi; 108 test, LibreOffice 219/219.

## 0.2.0 (Kasım 2026): görselleştirme ve makro

- **Modül 13 · Görselleştirme (7 ders):** soruya göre grafik seçimi; 15 grafik türü (sütun, çubuk, çizgi, alan, pasta, halka, dağılım, kabarcık, birleşik, şelale, histogram, kutu, ağaç haritası, huni, radar); pivot grafik ve dilimleyici; koşullu biçim (formülle kural dahil); veri çubuğu, renk ölçeği, simge ve mini grafik; kötü grafiği düzeltme; dilimleyicili pano vakası.
- **Modül 14 · Makro (6 ders):** kaydedici ve VBA düzenleyicisi, Range/Cells ve son satır, If ve Select Case, biçimlendirme, Function ve WorksheetFunction, Office Scripts, Power Automate ve makro güvenliği.
- **Görselleştirme atölyesi:** Grafik, Pivot grafik, Koşullu biçim ve Pano sekmeleri; tablo görünümü, araç ipucu, SVG/PNG indirme, açık/koyu tema.
- **Makro atölyesi:** tarayıcıda çalışan VBA yorumlayıcısı, makro kaydedici (R1C1), biçim araç çubuğu, `.bas` indirme (Windows-1254) ve gerçek Excel için veri kitabı (`docs/indir/kesit-excel-veri.xlsx`).
- **Denetçi:** grafik, pivot grafik, koşullu biçim, pano, makro ve çoktan seçmeli alıştırmalar. Makro gizli kopyası veriyi uzatır; sabit son satır yakalanır.
- **MCP:** `grafik_ciz` ve `makro_calistir` araçları; `alistirma_denetle` yeni türleri kabul eder.
- 61 ders, 124 alıştırma, 14 soruluk seviye testi; 79 test, LibreOffice 177/177.

## 0.1.0 (Kasım 2026)

İlk sürüm.

- Formül motoru: 131 işlev, Türkçe ve İngilizce yazım, dinamik diziler ve taşma, dizi sabitleri, 1900 tarih sistemi, Türkçe METNEÇEVİR. LibreOffice Calc ile 146 formül + 31 elle doğrulanmış vaka karşılaştırması.
- 12 modül, 48 ders, 99 alıştırma; gizli varyantlı denetçi (sonucu elle yazmak, eksik/gereksiz `$`, yanlış başvuru yakalanır).
- Özet tablo atölyesi (eşdeğer formül), Power Query atölyesi (20 adım, M kodu).
- Öğrenme yolları (6 rol), seviye testi, sık hatalar, mülakat soruları, işlev rehberi, ilerleme yedeği, koyu tema, çevrimdışı çalışma, `?lang=en` tanıtım.
- Yerel stdio MCP sunucusu: `formul_hesapla`, `formul_cevir`, `islev_bilgisi`, `alistirma_getir`, `alistirma_denetle`.

// Kesit Excel · çalışma kitabı: sayfalar, hücreler, hesaplama, dinamik dizi taşması, döngü koruması.
import { ayristir, degerlendir, coz, Dizi, Hata, H, belirtec, islevAdi, hataMi, sayiMetin, metinSayi, TR_EN, adresCoz, alanCoz, kaydir, HATA_TR, SINIR, adres, Bas, Lambda } from './formul.js';
import { ISLEVLER, basvuruAyristiriciKur } from './islevler.js';
// DOLAYLI'nın metni başvuruya çevirmesi için ayrıştırıcı (döngüsel içe aktarmayı önlemek için buradan bağlanır)
basvuruAyristiriciKur(m => ayristir('=' + m, ISLEVLER));
import { bicimle, trSayi } from './tarih.js';

const anahtar = (r, c) => r + ',' + c;
const trB = s => String(s).toLocaleUpperCase('tr');

// metinSayilari() iletisindeki fiil: formülde yalnız toplayanlar varsa "toplamaz", yalnız sayan varsa "saymaz"
const TOPLAYAN = new Set(['SUM', 'SUMIF', 'SUMIFS', 'SUMPRODUCT']), SAYAN = new Set(['COUNT']);
const KATMAYAN = new Set(['AVERAGE', 'AVERAGEIF', 'AVERAGEIFS', 'MIN', 'MAX', 'MINIFS', 'MAXIFS', 'PRODUCT', 'MEDIAN', 'MODE.SNGL', 'LARGE', 'SMALL', 'RANK', 'RANK.EQ', 'STDEV', 'STDEV.S', 'STDEV.P', 'STDEVP', 'VAR', 'VAR.S', 'VARP',
  'PERCENTILE.INC', 'QUARTILE.INC', 'SUBTOTAL', 'AGGREGATE', 'NPV', 'IRR', 'XNPV', 'XIRR', 'PERCENTOF', 'SKEW', 'KURT', 'TRIMMEAN']);

// Hesaba girmeyen numara sütunlarının başlıkları (küçük harfle): "Sicil", "Müşteri no", "Telefon", "Posta kodu", "Stok kodu"
const KOD_BASLIK = /^(sicil|posta kodu|barkod|kod|no|numara|pk|id|iban|sku|ean|zip|postcode)$|\s(kodu|no|no\.|numarasi|sicili|kimlik|id|code|number)$|^(sicil|posta|barkod|t\.?c\.?|vergi|zip|postal)\s+(no|numara|kod|kimlik|code|number)/;
// "Telefon" bir ürün grubunun adı da olabilir: yalnız değer telefon uzunluğundaysa (en az 7 rakam) numara sayılır
const TEL_BASLIK = /^(telefon|tel|gsm|cep|cep telefonu|faks|phone|mobile)\b|\s(telefonu|telefon|phone)$/;

export class Sayfa {
  constructor(kitap, ad) { this.kitap = kitap; this.ad = ad; this.h = new Map(); }
  kullanilan() {
    let r = 0, c = 0;
    for (const k of this.h.keys()) { const [a, b] = k.split(',').map(Number); if (a > r) r = a; if (b > c) c = b; }
    for (const k of this.kitap.tasma.keys()) { const [s, rc] = k.split('!'); if (s !== this.ad) continue; const [a, b] = rc.split(',').map(Number); if (a > r) r = a; if (b > c) c = b; }
    return { r, c };
  }
}

export class Kitap {
  constructor({ bugun = null } = {}) {
    this.sayfalar = new Map(); this.islevler = ISLEVLER; this.bugun = bugun;
    this.adlar = new Map(); this.tablolar = new Map(); this.adDerinlik = 0;
    this.sifirla();
  }
  sifirla() { this.sonuc = new Map(); this.tasma = new Map(); this.tasmaBoyut = new Map(); this.tasmaSahibi = new Map(); this.hesapta = new Set(); this.capalar = new Map(); this.adim = { n: 0 }; }
  sayfa(ad = 'Sayfa1') { const v = this.sayfaBul(ad); if (v) return v; const s = new Sayfa(this, ad); this.sayfalar.set(ad, s); return s; }
  sayfaBul(ad) { if (this.sayfalar.has(ad)) return this.sayfalar.get(ad); const b = trB(ad); for (const [k, v] of this.sayfalar) if (trB(k) === b) return v; return null; }

  // içerik: '=' ile başlayan metin formüldür; sayı, mantıksal, null ya da metin değerdir
  yaz(sayfaAd, adr, icerik) {
    const s = this.sayfa(sayfaAd), p = typeof adr === 'string' ? adresCoz(adr) : adr;
    if (!p) throw new Error('Geçersiz adres: ' + adr);
    const k = anahtar(p.r, p.c);
    if (icerik == null || icerik === '') { s.h.delete(k); }
    else if (typeof icerik === 'string' && icerik.startsWith('=') && icerik.length > 1) {
      let agac = null, hata = null;
      try { agac = ayristir(icerik, ISLEVLER); } catch (e) { hata = e.message; }
      s.h.set(k, { f: icerik, agac, hata });
    } else s.h.set(k, { v: icerik });
    this.sifirla();
  }
  // Değer girişi: kullanıcı "1.234,5" ya da "15.03.2025" yazarsa sayıya çevrilir (Excel'in yaptığı gibi)
  yazGiris(sayfaAd, adr, metin) {
    if (typeof metin !== 'string' || metin.startsWith('=')) return this.yaz(sayfaAd, adr, metin);
    const t = metin.trim(), b = trB(t);
    if (b === 'DOĞRU' || b === 'TRUE') return this.yaz(sayfaAd, adr, true);
    if (b === 'YANLIŞ' || b === 'FALSE') return this.yaz(sayfaAd, adr, false);
    const n = sayiMetin(t);
    return this.yaz(sayfaAd, adr, n == null ? metin : n);
  }
  // Tablo yükle: başlıklar ilk satırda; tarihler seri sayı olarak verilmeli.
  // Excel Tablosu olarak da kaydedilir (ad: sayfa adı, boşluklar _): =TOPLA(Satışlar[Adet]). Veri uzayınca tablo da uzar.
  tablo(sayfaAd, basliklar, satirlar, bas = 'A1', tabloAdi = String(sayfaAd).replace(/\s+/g, '_')) {
    const p = adresCoz(bas), s = this.sayfa(sayfaAd);
    basliklar.forEach((h, j) => s.h.set(anahtar(p.r, p.c + j), { v: h }));
    satirlar.forEach((row, i) => row.forEach((v, j) => { if (v != null && v !== '') s.h.set(anahtar(p.r + 1 + i, p.c + j), { v }); }));
    if (tabloAdi) this.tablolar.set(trB(tabloAdi), { ad: tabloAdi, sayfa: s.ad, r1: p.r, c1: p.c, r2: p.r + Math.max(1, satirlar.length), c2: p.c + basliklar.length - 1 });
    this.sifirla();
  }
  // Ad Yöneticisi: ad → formül ("=Satışlar!$H$2:$H$241", "=0,18", "=Ürünler[Fiyat]")
  adTanimla(ad, tanim) {
    const a = String(ad).trim();
    if (!/^[A-Za-zÇĞİÖŞÜçğıöşü_\\][\wÇĞİÖŞÜçğıöşü.]*$/.test(a)) throw new Error('Ad harf ya da _ ile başlamalı, boşluk içermemeli');
    if (adresCoz(a) || /^[RrCc]\d*$/.test(a)) throw new Error('Ad bir hücre adresine benzememeli (ör. KDV1 değil, KDV_Oranı)');
    const f = String(tanim).startsWith('=') ? String(tanim) : '=' + tanim;
    this.adlar.set(trB(a), { ad: a, f, agac: ayristir(f, ISLEVLER) });
    this.sifirla();
  }
  adDegeri(adB, bag) {
    const n = this.adlar.get(adB);
    if (n) {
      if (++this.adDerinlik > 32) { this.adDerinlik = 0; return H.DONGU; }
      try { return degerlendir(n.agac, bag); } finally { this.adDerinlik--; }
    }
    const t = this.tablolar.get(adB);
    if (t) return new Bas(t.sayfa, t.r1 + 1, t.c1, t.r2, t.c2);
    return undefined;
  }
  // Yapılandırılmış başvuruyu (Tablo[Sütun], [@Sütun]) hücre başvurusuna çevirir
  tabloBul(sayfaAd, r, c) {
    const ayni = [...this.tablolar.values()].filter(t => trB(t.sayfa) === trB(sayfaAd) && r >= t.r1 && r <= t.r2);
    // Önce hücreyi kapsayan (ya da hemen sağındaki hesaplanan sütun) tablo; yoksa o satırlardaki tek tablo (yanına yazılan yardımcı sütun)
    return ayni.find(t => c >= t.c1 && c <= t.c2 + 1) || (ayni.length === 1 ? ayni[0] : null);
  }
  tabloBasvuru(n, bag) {
    const t = n.tablo ? this.tablolar.get(trB(n.tablo)) : this.tabloBul(bag.sayfa.ad, bag.satir, bag.sutun);
    if (!t) return H.BASV;
    const sutunNo = ad => { if (ad == null) return null; for (let c = t.c1; c <= t.c2; c++) if (trB(String(this.hucre(t.sayfa, t.r1, c) ?? '')) === trB(ad)) return c; return -1; };
    let c1 = t.c1, c2 = t.c2;
    if (n.s1 != null) { c1 = sutunNo(n.s1); c2 = n.s2 != null ? sutunNo(n.s2) : c1; if (c1 < 0 || c2 < 0) return H.BASV; }
    if (n.satirlik) { if (bag.satir <= t.r1 || bag.satir > t.r2 || trB(bag.sayfa.ad) !== trB(t.sayfa)) return H.DEGER; return new Bas(t.sayfa, bag.satir, c1, bag.satir, c2); }
    const [r1, r2] = n.ozel === 'baslik' ? [t.r1, t.r1] : n.ozel === 'tumu' ? [t.r1, t.r2] : n.ozel === 'toplam' ? [t.r2 + 1, t.r2 + 1] : [t.r1 + 1, t.r2];
    return new Bas(t.sayfa, r1, c1, r2, c2);
  }
  // İlk hücreye formülü yazar, altına göreli başvuruları kaydırarak doldurur (Excel'de çift tıklayıp aşağı doldurma)
  doldur(sayfaAd, ilk, formul, n) { const p = adresCoz(ilk); for (let i = 0; i < n; i++) this.yaz(sayfaAd, { r: p.r + i, c: p.c }, kaydir(formul, i, 0)); }
  icerik(sayfaAd, r, c) { const s = this.sayfaBul(sayfaAd); const h = s && s.h.get(anahtar(r, c)); return h ? (h.f != null ? h.f : h.v) : null; }
  formulHatasi(sayfaAd, r, c) { const s = this.sayfaBul(sayfaAd); const h = s && s.h.get(anahtar(r, c)); return h && h.hata ? h.hata : null; }

  hucre(sayfaAd, r, c) {
    const s = this.sayfaBul(sayfaAd); if (!s) return H.BASV;
    const h = s.h.get(anahtar(r, c));
    if (h) return h.f != null ? this.formulHesapla(s, r, c, h) : h.v;
    const tk = s.ad + '!' + anahtar(r, c);
    if (!this.tasma.has(tk)) this.oncekiCapalar(s, r, c);
    return this.tasma.has(tk) ? this.tasma.get(tk) : null;
  }
  // Boş hücre okunurken, onu taşmayla doldurabilecek (solunda/üstünde) formüller önce hesaplanır.
  // Sayfanın formülleri bir kez listelenir, hesaplananlar listeden düşer: 24 Aralık 2026'ya kadar her boş hücrede sayfanın
  // bütün hücreleri taranıyordu; 240 satırlık koşullu aramada denetim ekranı saniyelerce donduruyordu.
  oncekiCapalar(s, r, c) {
    let l = this.capalar.get(s.ad);
    if (!l) {
      l = [];
      for (const [k, h] of s.h) if (h.f != null) { const [a, b] = k.split(',').map(Number); l.push({ a, b, h, k: s.ad + '!' + k }); }
      this.capalar.set(s.ad, l);
    }
    if (!l.length) return;
    let biten = false;
    for (const x of l) {
      if (x.a > r || x.b > c) continue;
      if (this.sonuc.has(x.k)) biten = true;
      else if (!this.hesapta.has(x.k)) { this.formulHesapla(s, x.a, x.b, x.h); biten = true; }
    }
    if (biten) this.capalar.set(s.ad, this.capalar.get(s.ad).filter(x => !this.sonuc.has(x.k)));
  }
  formulHesapla(s, r, c, h) {
    const k = s.ad + '!' + anahtar(r, c);
    if (this.sonuc.has(k)) return this.sonuc.get(k);
    if (this.hesapta.has(k)) return H.DONGU;
    this.hesapta.add(k);
    const iz = this.metinKaydi; this.metinKaydi = null; // başka hücrenin baktıkları bu formülün notuna karışmasın
    let v;
    try {
      if (h.hata) v = new Hata('#FORMÜL');
      else { v = coz(degerlendir(h.agac, { kitap: this, sayfa: s, satir: r, sutun: c, adim: this.adim, bugun: this.bugun, degisken: null }), { kitap: this }); if (v instanceof Lambda) v = H.HESAP; }
    } catch (e) { v = new Hata(e && e.kod ? e.kod : '#CALC!'); }
    this.hesapta.delete(k); this.metinKaydi = iz;
    if (v instanceof Dizi) {
      if (v.satir === 1 && v.sutun === 1) v = v.v[0][0];
      else { const d = v; v = this.tasir(s, r, c, d); if (v !== H.TASMA && v !== H.SAYI) this.tasmaBoyut.set(s.ad + '!' + anahtar(r, c), { R: d.satir, C: d.sutun }); }
    }
    if (v == null) v = 0; // =A1 (A1 boş) Excel'de 0 gösterir
    if (typeof v === 'number' && !Number.isFinite(v)) v = H.SAYI;
    this.sonuc.set(k, v);
    return v;
  }
  tasir(s, r, c, d) {
    if (d.satir * d.sutun > SINIR.hucreDizi) return H.SAYI;
    for (let i = 0; i < d.satir; i++) for (let j = 0; j < d.sutun; j++) {
      if (!i && !j) continue;
      const kk = anahtar(r + i, c + j), tk = s.ad + '!' + kk;
      if (s.h.has(kk) || (this.tasmaSahibi.has(tk) && this.tasmaSahibi.get(tk) !== anahtar(r, c))) return H.TASMA;
    }
    for (let i = 0; i < d.satir; i++) for (let j = 0; j < d.sutun; j++) {
      if (!i && !j) continue;
      const tk = s.ad + '!' + anahtar(r + i, c + j), x = d.v[i][j];
      this.tasma.set(tk, x == null ? 0 : x); this.tasmaSahibi.set(tk, anahtar(r, c));
    }
    const x = d.v[0][0]; return x == null ? 0 : x;
  }
  hesapla() {
    this.sifirla();
    for (const s of this.sayfalar.values()) for (const [k, h] of s.h) if (h.f != null) { const [r, c] = k.split(',').map(Number); this.formulHesapla(s, r, c, h); }
    return this;
  }
  // Hücredeki formülün baktığı ama sayı saymadığı "metin olarak yazılmış sayı" değerleri. Hesabı değiştirmez.
  // hucreler: elle yazılmış metin ({ sayi, kod }; kod: sütunu sicil, telefon, posta kodu gibi duruyor, çevrilmesi önerilmez).
  // formuller: metin veren formülün hücresi (=SOLDAN("120 TL";3)). belirsiz: metin var ama hangi hücreden geldiği söylenemiyor (ara sonuç).
  // ingilizce: formül İngilizce adla yazılmış (öğüt VALUE der, SAYIYAÇEVİR değil)
  // eylem: Excel bunları "toplamaz", "saymaz" ya da "hesaba katmaz"
  metinSayilari(sayfaAd, r, c) {
    const s = this.sayfaBul(sayfaAd), h = s && s.h.get(anahtar(r, c)), yok = { hucreler: [], formuller: [], belirsiz: false, eylem: '' }; if (!h || !h.agac) return yok;
    const kos = vekil => {
      const iz = this.metinKaydi = { hucre: new Map(), dizi: [], vekil };
      try { coz(degerlendir(h.agac, { kitap: this, sayfa: s, satir: r, sutun: c, adim: { n: 0 }, bugun: this.bugun, degisken: null }), { kitap: this }); } catch { /* hatalı formülün kendi iletisi var */ } finally { this.metinKaydi = null; }
      return iz;
    };
    const iz = kos(null); let belirsiz = false;
    if (iz.dizi.length) {
      // Süzülen, sıralanan değerin geldiği hücre: her metin sayının sonuna görünmeyen, hücreye özel bir boşluk dizisi eklenip formül bir kez daha hesaplanır
      const gelen = [], damga = new Map();
      const ikinci = kos((ad, x, y) => {
        const v = this.hucre(ad, x, y); if (metinSayi(v) == null) return v;
        const k = ad + '!' + x + ',' + y; if (!damga.has(k)) { damga.set(k, gelen.length); gelen.push({ ad, x, y, v }); }
        return v + '\u2004' + damga.get(k).toString(2).replace(/0/g, '\u2002').replace(/1/g, '\u2003');
      });
      const bulunan = new Set();
      for (const v of ikinci.dizi) {
        const m = /\u2004([\u2002\u2003]+)$/.exec(v), g = m && gelen[parseInt(m[1].replace(/\u2002/g, '0').replace(/\u2003/g, '1'), 2)];
        if (g) { bulunan.add(g.v); this.metinHucre(g.ad, g.x, g.y, iz.hucre); }
      }
      belirsiz = iz.dizi.some(v => !bulunan.has(v));
    }
    if (!iz.hucre.size && !belirsiz) return yok;
    const islevler = belirtec(h.f.slice(1)).filter(t => t.t === 'fn'), adlar = islevler.map(t => islevAdi(t.v, ISLEVLER)).filter(a => TOPLAYAN.has(a) || SAYAN.has(a) || KATMAYAN.has(a));
    const hepsi = [...iz.hucre.values()].sort((x, y) => x.sayfa === y.sayfa ? x.c - y.c || x.r - y.r : 0), kodlar = new Map();
    for (const x of hepsi) x.kod = this.kodGibi(x, kodlar);
    return { hucreler: hepsi.filter(x => !x.formul), formuller: hepsi.filter(x => x.formul), belirsiz, ingilizce: islevler.length > 0 && islevler.every(t => !TR_EN[trB(t.v)] || TR_EN[trB(t.v)] === trB(t.v)),
      eylem: !adlar.length ? 'hesaba katmaz' : adlar.every(a => TOPLAYAN.has(a)) ? 'toplamaz' : adlar.every(a => SAYAN.has(a)) ? 'saymaz' : 'hesaba katmaz' };
  }
  // Hücrede (ya da taşan formülün sonucunda) metin olarak yazılmış sayı varsa kayda ekler; formülse formülün durduğu hücre yazılır
  metinHucre(sayfaAd, r, c, kayit) {
    const s = this.sayfaBul(sayfaAd); if (!s) return;
    let h = s.h.get(anahtar(r, c)), k = anahtar(r, c);
    if (h ? h.f == null && metinSayi(h.v) == null : !this.tasma.has(s.ad + '!' + k)) return;
    const n = metinSayi(this.hucre(s.ad, r, c)); if (n == null) return;
    if (!h) { k = this.tasmaSahibi.get(s.ad + '!' + k); [r, c] = k.split(',').map(Number); h = s.h.get(k); }
    kayit.set(s.ad + '!' + k, { sayfa: s.ad, r, c, ...(h.f != null ? { formul: true } : { sayi: n }) });
  }
  // Sütun kod ya da numara gibi mi: aynı sütunda başı sıfırlı değer var ya da başlığı öyle diyor. Çevirmek baştaki sıfırı ve eşleşmeyi bozar.
  kodGibi(x, bellek = new Map()) {
    const a = x.sayfa + '!' + x.c;
    if (!bellek.has(a)) {
      let sifirli = false; const basliklar = [], telefon = [];
      for (const [k, h] of this.sayfaBul(x.sayfa).h) {
        const i = k.indexOf(','); if (+k.slice(i + 1) !== x.c) continue;
        const v = h.f != null ? this.hucre(x.sayfa, +k.slice(0, i), x.c) : h.v; if (typeof v !== 'string') continue;
        if (/^\s*0\d[\d ]*$/.test(v)) { sifirli = true; continue; }
        const m = v.replace(/([a-zçğıöşü])([A-ZÇĞİÖŞÜ])|_/g, '$1 $2').toLocaleLowerCase('tr') /* MusteriNo, stok_kodu */.replace(/ı/g, 'i').trim(); if (KOD_BASLIK.test(m)) basliklar.push(+k.slice(0, i)); else if (TEL_BASLIK.test(m)) telefon.push(+k.slice(0, i));
      }
      bellek.set(a, { sifirli, basliklar, telefon });
    }
    const b = bellek.get(a), rakam = String(this.hucre(x.sayfa, x.r, x.c)).replace(/\D/g, '').length;
    return b.sifirli || b.basliklar.some(r => r < x.r) || (rakam >= 7 && b.telefon.some(r => r < x.r));
  }
  // Bir alanın değerleri (2B)
  degerler(sayfaAd, alan) {
    const a = typeof alan === 'string' ? alanCoz(alan) : alan, o = [];
    for (let r = a.r1; r <= a.r2; r++) { const s = []; for (let c = a.c1; c <= a.c2; c++) s.push(this.hucre(sayfaAd, r, c)); o.push(s); }
    return o;
  }
  // Bir formülü hücreye yazmadan, verilen konumdaymış gibi hesaplar (koşullu biçim kuralları, doğrulama)
  formulDegerlendir(sayfaAd, r, c, formul) {
    const s = this.sayfaBul(sayfaAd); if (!s) return H.BASV;
    let agac; try { agac = ayristir(formul, ISLEVLER); } catch { return new Hata('#FORMÜL'); }
    try { const v = coz(degerlendir(agac, { kitap: this, sayfa: s, satir: r, sutun: c, adim: this.adim, bugun: this.bugun, degisken: null }), { kitap: this }); return v instanceof Dizi ? v.v[0][0] : v; }
    catch (e) { return new Hata(e && e.kod ? e.kod : '#CALC!'); }
  }
  // Hazır bir AST'yi hesaplar (VBA WorksheetFunction köprüsü)
  formulDegerlendirAgac(sayfaAd, agac) {
    const s = this.sayfaBul(sayfaAd); if (!s) return H.BASV;
    try { const v = coz(degerlendir(agac, { kitap: this, sayfa: s, satir: 1, sutun: 1, adim: this.adim, bugun: this.bugun, degisken: null }), { kitap: this }); return v; }
    catch (e) { return new Hata(e && e.kod ? e.kod : '#CALC!'); }
  }
  tasmaMi(sayfaAd, r, c) { const s = this.sayfaBul(sayfaAd); return !!s && this.tasmaSahibi.has(s.ad + '!' + anahtar(r, c)); }
}

// Ekranda gösterim (Türkçe): sayı Türkçe biçim, hata Türkçe kodu, mantıksal DOĞRU/YANLIŞ
export function goster(v, bicim = null) {
  if (v == null) return '';
  if (hataMi(v)) return HATA_TR[v.kod] || v.kod;
  if (typeof v === 'boolean') return v ? 'DOĞRU' : 'YANLIŞ';
  if (typeof v === 'number') return bicim ? bicimle(v, bicim) : trSayi(v);
  return String(v);
}
export { adres };

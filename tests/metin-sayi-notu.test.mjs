// Metin sayı notu, bağımsız denetimin eksikleri (28 Aralık 2026): formülün verdiği metin, FİLTRE/LET/SIRALA sonucu, kod sütunu, TOPLAMA(3;…).
// Hesap değişmez; yalnız hangi hücrenin neden sayılmadığı söylenir.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Kitap } from '../docs/motor/kitap.js';
import { ayristir, adres } from '../docs/motor/formul.js';
import { ISLEVLER } from '../docs/motor/islevler.js';

function kitap() {
  const k = new Kitap({ bugun: 46000 });
  k.tablo('S', ['Şube', 'Sicil', 'Tutar', 'Ham', 'Stok', 'Telefon', 'Adet'], [
    ['a', '10045', '120', '120 TL', '0034', '5321234567', 1], ['b', '10046', '120', '80 TL', '34000', '5331234567', 2],
    ['a', 10047, 50, 'yok', '06100', '5341234567', 3], ['b', '10048', '1.250,50', '30 TL', '35000', '5351234567', 4]]);
  k.yaz('S', 'H2', '=SOLDAN(D2;3)'); k.yaz('S', 'H3', '=SOLDAN(D3;2)'); k.yaz('S', 'H4', '=C4*2');
  return k;
}
const not = (f, k = kitap()) => {
  k.yaz('S', 'K20', f); k.hesapla(); const v = k.hucre('S', 20, 11), x = k.metinSayilari('S', 20, 11), ad = l => l.map(h => adres(h.r, h.c) + (h.kod ? '*' : '')).join(' ');
  return { v: v && v.kod ? v.kod : v, h: ad(x.hucreler), f: ad(x.formuller), b: x.belirsiz, e: x.eylem, en: !!x.ingilizce };
};
const bak = (f, v, h, fm, b = false) => { const x = not(f); assert.deepEqual([x.v, x.h, x.f, x.b], [v, h, fm, b], f + ' ' + JSON.stringify(x)); return x; };

test('metin sayı formülden geliyorsa formülün hücresi söylenir, çevrilecekler arasında değildir', () => {
  assert.equal(bak('=TOPLA(H2;1)', 1, '', 'H2').e, 'toplamaz');
  bak('=TOPLA(H2:H4)', 100, '', 'H2 H3'); bak('=TOPLA(C2;H2;1)', 1, 'C2', 'H2');
  assert.equal(bak('=BAĞ_DEĞ_SAY(H2:H4)', 1, '', 'H2 H3').e, 'saymaz');
  bak('=H2+1', 121, '', ''); bak('=TOPLA(SAYIYAÇEVİR(H2);1)', 121, '', '');
  assert.equal(not('=SUM(H2,1)').en, true); assert.equal(not('=TOPLA(H2;1)').en, false);
});

test('taşan formülün metni: formülün durduğu hücre bir kez yazılır', () => {
  const k = kitap(); k.yaz('S', 'J2', '=SOLDAN(D2:D3;2)');
  assert.deepEqual([not('=TOPLA(J2:J3)', k).v, not('=TOPLA(J2:J3)', k).f, not('=TOPLA(J3;1)', k).f], [0, 'J2', 'J2']);
});

test('FİLTRE, SIRALA, BENZERSİZ, LET, AL, EĞER(aralık) sonucu toplanırken atlanan metnin hücresi bulunur', () => {
  // C2 ve C3 aynı metin ("120"): süzgeç hangisini getirdiyse o söylenir
  bak('=TOPLA(FİLTRE(C2:C5;A2:A5="a"))', 50, 'C2', ''); bak('=TOPLA(FİLTRE(C2:C5;A2:A5="b"))', 0, 'C3 C5', '');
  bak('=TOPLA(EĞER(A2:A5="b";C2:C5))', 0, 'C3 C5', ''); bak('=TOPLA(SIRALA(C2:C5))', 50, 'C2 C3 C5', '');
  bak('=LET(x;C2:C5;TOPLA(x))', 50, 'C2 C3 C5', ''); bak('=LET(x;FİLTRE(C2:C5;A2:A5="a");TOPLA(x)*2)', 100, 'C2', '');
  bak('=TOPLA(AL(C2:C5;1))', 0, 'C2', ''); bak('=TOPLA(FİLTRE(H2:H4;A2:A4="a"))', 100, '', 'H2');
  const b = not('=TOPLA(BENZERSİZ(C2:C5))'); assert.equal(b.v, 50); assert.match(b.h, /C2.*C5/);
  bak('=SUM(FILTER(C2:C5,A2:A5="a"))', 50, 'C2', '');
});

test('hücresi söylenemeyen ara sonuç da haber verilir; sayıya çevrilen ya da yalnız sayı olan haber verilmez', () => {
  bak('=TOPLA(SOLDAN(D2:D3;2))', 0, '', '', true); bak('=TOPLA(FİLTRE(C2:C5;C2:C5="1.250,50"))', 0, '', '', true);
  for (const [f, v] of [['=TOPLA(FİLTRE(C2:C5;A2:A5="a")*1)', 170], ['=TOPLA(FİLTRE(G2:G5;A2:A5="a"))', 4], ['=TOPLA(--SOLDAN(D2:D3;2))', 92], ['=METİNBİRLEŞTİR("";DOĞRU;FİLTRE(C2:C5;A2:A5="a"))', '12050'], ['=SATIRSAY(FİLTRE(C2:C5;A2:A5="a"))', 2]]) bak(f, v, '', '');
});

test('TOPLAMA(3;…) ve ALTTOPLAM(3;…) metni sayar: not çıkmaz; toplayanda çıkar', () => {
  bak('=TOPLAMA(3;6;C2:C5)', 4, '', ''); bak('=ALTTOPLAM(3;C2:C5)', 4, '', ''); bak('=BAĞ_DEĞ_DOLU_SAY(C2:C5)', 4, '', '');
  bak('=TOPLAMA(9;6;C2:C5)', 50, 'C2 C3 C5', ''); bak('=TOPLAMA(2;6;C2:C5)', 1, 'C2 C3 C5', ''); bak('=TOPLAMA(14;6;C2:C5;1)', 50, 'C2 C3 C5', '');
});

test('kod gibi duran sütun işaretlenir (*): çevrilmesi önerilmez', () => {
  bak('=MAK(B2:B5)', 10047, 'B2* B3* B5*', ''); // başlık "Sicil"
  bak('=BAĞ_DEĞ_SAY(E2:E5)', 0, 'E3* E5*', ''); // aynı sütunda "0034", "06100"
  bak('=TOPLA(F2:F5)', 0, 'F2* F3* F4* F5*', ''); bak('=TOPLA(B2;C2)', 0, 'B2* C2', '');
  // "Telefon" ürün grubu başlığı altında tutar: telefon uzunluğunda değil, çevrilebilir
  const k = new Kitap({}); k.tablo('S', ['Ay', 'Telefon', 'Müşteri No', 'POSTA KODU', 'ID', 'Notu', 'MusteriNo', 'stok_kodu', 'Piyano'], [['Ocak', '1250', '17', '34000', '5', '90', '101', '12', '8']]);
  k.yaz('S', 'K20', '=TOPLA(B2:I2)'); k.hesapla();
  assert.deepEqual(k.metinSayilari('S', 20, 11).hucreler.map(h => adres(h.r, h.c) + (h.kod ? '*' : '')), ['B2', 'C2*', 'D2*', 'E2*', 'F2', 'G2*', 'H2*', 'I2']);
});

test('not hesabı değiştirmez, ikinci bakışta aynı çıkar; büyük sütunda hızlı', () => {
  const k = kitap(), f = '=TOPLA(FİLTRE(C2:C5;A2:A5="a"))', a = not(f, k); k.metinSayilari('S', 20, 11); assert.deepEqual(not(f, k), a); assert.equal(k.metinKaydi, null); assert.equal(k.icerik('S', 2, 3), '120');
  const b = new Kitap({}), h = b.sayfa('S').h; for (let r = 1; r <= 5000; r++) { h.set(r + ',1', { v: String(r % 50 + 1) }); h.set(r + ',2', { v: r % 2 }); }
  b.yaz('S', 'D1', '=TOPLA(FİLTRE(A1:A5000;B1:B5000=1))'); b.hesapla(); const t = performance.now(), n = b.metinSayilari('S', 1, 4);
  assert.equal(n.hucreler.length, 2500); assert.ok(n.hucreler.every(x => x.r % 2 === 1)); assert.ok(performance.now() - t < 3000);
});

test('bağımsız değişken sayısı iletisi: ayırıcı öğüdü yalnız formülde virgül varsa', () => {
  const ileti = f => { try { ayristir(f, ISLEVLER); return ''; } catch (e) { return e.message; } };
  for (const f of ['=EĞERHATA(1/0)', '=EĞERSAY(B2:B5)', '=KUVVET(2)', '=EĞERSAY("a,b")', '=LN(2;5)']) { const m = ileti(f); assert.match(m, /bağımsız değişken/, f); assert.doesNotMatch(m, /yırıcı|virgül/, f); }
  for (const f of ['=KUVVET(2,5)', '=ROUND(LN(2,5),2)', '=LN(2,5;3)']) assert.match(ileti(f), /yırıcı ; olmalı/, f);
  assert.equal(ileti('=Pİ(1)'), 'Pİ bağımsız değişken almaz, parantezinin içi boş kalır: Pİ()');
});

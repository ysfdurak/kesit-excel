// Zor veri turu, ikinci tur (28 Aralık 2026): kesit-2-02 ve "metin olarak yazılmış sayı" notu.
//  1) İşlev fazla bağımsız değişken alamıyorsa virgül ondalıktır: =LN(2,5) eskiden LN(2) = 0,693 veriyordu, ,5 sessizce atılıyordu.
//  2) Başvurudan seçilen hücre başvurudur: =TOPLA(İNDİS(D2:D9;4);1) içindeki metin "7" sayılmaz; İNDİS(…):İNDİS(…) aralık kurar.
//  3) Formül metin sayıya bakıyorsa haber verilir, hesap değişmez.
// Beklenen değerler Math ve elle hesap; 304 rastgele formül ayrıca LibreOffice 24.2 ile karşılaştırıldı.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Kitap } from '../docs/motor/kitap.js';
import { hataMi, yazimBul, cevir, metinSayi, ARGUMAN_SAYISI } from '../docs/motor/formul.js';
import { formulAdimlari } from '../docs/motor/dogrulama.js';
import { ISLEVLER } from '../docs/motor/islevler.js';
import { ISLEV_BILGI } from '../docs/icerik/islev-bilgi.js';

// A: 2,5 · 3,25 · -1,75 · metin "7" · "elma" · metin "1.250,50" · metin tarih · kod "0034"    B: 100 20 30 40
function kitap() {
  const k = new Kitap({ bugun: 45900 }), h = k.sayfa('Veri').h;
  [2.5, 3.25, -1.75, '7', 'elma', '1.250,50', '05.01.2024', '0034'].forEach((v, i) => h.set((i + 1) + ',1', { v }));
  [100, 20, 30, 40].forEach((v, i) => h.set((i + 1) + ',2', { v }));
  k.sifirla(); return k;
}
function hesap(f, k = kitap()) { k.yaz('Veri', { r: 1, c: 10 }, f); k.hesapla(); const v = k.hucre('Veri', 1, 10); return hataMi(v) ? v.kod : v; }
const yakin = (f, b) => { const v = hesap(f); assert.ok(typeof v === 'number' && Math.abs(v - b) < 1e-9, `${f} → ${v}, beklenen ${b}`); };

test('tek bağımsız değişkenli işlevde virgül ondalıktır', () => {
  for (const [f, b] of [['=LN(2,5)', Math.log(2.5)], ['=SQRT(6,25)', 2.5], ['=EXP(0,5)', Math.exp(0.5)], ['=LN(A2*0,2)', Math.log(0.65)], ['=ABS(-7,9)', 7.9], ['=ABS(-7,9)*2', 15.8], ['=ABS(A2*1,5)', 4.875],
    ['=ABS(0,5-A1)', 2], ['=LOG10(100,5)', Math.log10(100.5)], ['=B1*LN(2,5)', 100 * Math.log(2.5)], ['=INT(7,9)', 7], ['=LN(ABS(-2,5))', Math.log(2.5)], ['=ABS(A2)+ABS(-0,75)', 4], ['=LN((B2+0,5)*2)', Math.log(41)]]) yakin(f, b);
});

test('gerçekten iki bağımsız değişkenli İngilizce yazım bozulmaz', () => {
  for (const [f, b] of [['=TRUNC(-7,9)', -7], ['=ROUND(2,5)', 2], ['=ROUND(2.567,1)', 2.6], ['=MOD(7,5)', 2], ['=LOG(8,2)', 3], ['=SUM(1,5)', 6], ['=MAX(A1,5)', 5], ['=POWER(2,5)', 32], ['=IF(B1>50,1,2)', 1],
    ['=ABS(MIN(1,-5))', 5], ['=LN(MAX(2,5))', Math.log(5)], ['=ROUND(LN(2.5),2)', 0.92], ['=SUM(LN(2.5),3)', Math.log(2.5) + 3], ['=LEN("a,b")', 3], ['=SUM({1,2;3,4})', 10], ['=LAMBDA(x,y,x*y)(6,7)', 42]]) yakin(f, b);
  assert.equal(yazimBul('LN(2,5)'), 'tr'); assert.equal(yazimBul('TRUNC(-7,9)'), 'en');
  assert.equal(cevir('=LN(2,5)', 'en', ISLEVLER), '=LN(2.5)', 'TR ⇄ EN düğmesi de aynı okur');
});

test('iki yazımda da okunamayan bağımsız değişken sayısı sessiz geçmez', () => {
  for (const f of ['=LN(2,5;3)', '=ROUND(2,567,1)', '=POWER(1,1,3)', '=SUM(LN(2,5),3)', '=KUVVET(2,5)', '=YUVARLA(2,5)']) {
    const k = kitap(); assert.equal(hesap(f, k), '#FORMÜL', f); assert.match(k.formulHatasi('Veri', 1, 10), /bağımsız değişken/);
  }
});

test('bağımsız değişken sayıları işlev başvurusundaki söz dizimiyle aynı', () => {
  const FARKLI = new Set(['TEXTSPLIT', 'GROUPBY', 'INDEX', 'AGGREGATE']); // başvuruda kısaltılmış yazılanlar
  for (const x of ISLEV_BILGI) {
    if (FARKLI.has(x.en)) continue;
    let ic = /^[^(]*\((.*)\)$/.exec(x.sozdizimi.trim())[1]; while (/\([^()]*\)/.test(ic)) ic = ic.replace(/\([^()]*\)/g, '');
    const s = ARGUMAN_SAYISI[x.en]; if (ic.includes('…')) { assert.equal(s, undefined, x.en); continue; }
    const p = ic.trim() ? ic.split(';') : [];
    assert.deepEqual(s, { az: p.filter(y => !/^\s*\[/.test(y)).length, cok: p.length }, x.en);
  }
});

test('İNDİS başvuru döndürür; : işleci iki başvurudan aralık kurar', () => {
  for (const [f, b] of [['=SUM(INDEX(A1:A8,4),1)', 1], ['=TOPLA(İNDİS(A1:A8;4);1)', 1], ['=BAĞ_DEĞ_SAY(İNDİS(A1:A8;4))', 0], ['=İNDİS(A1:A8;4)+1', 8], ['=SUM(INDEX(B1:B4,1):INDEX(B1:B4,3))', 150], ['=TOPLA(B2:İNDİS(B1:B4;4))', 90],
    ['=TOPLA(İNDİS(A1:B4;0;2))', 190], ['=SATIR(İNDİS(B1:B4;3))', 3], ['=TOPLA(İNDİS(B1:B4*2;2);1)', 41]]) yakin(f, b);
  assert.equal(hesap('=TOPLA(5:İNDİS(B1:B4;2))'), '#VALUE!');
});

test('metin sayı notu: hesabı değiştirmez, hangi hücreye bakılmadığını söyler', () => {
  const not = f => { const k = kitap(); hesap(f, k); const x = k.metinSayilari('Veri', 1, 10); return [x.hucreler.map(h => 'AB'[h.c - 1] + h.r + '=' + h.sayi).join(' '), x.eylem]; };
  assert.deepEqual(not('=TOPLA(A4;1)'), ['A4=7', 'toplamaz']);
  assert.deepEqual(not('=TOPLA(A1:A8)'), ['A4=7 A6=1250.5', 'toplamaz'], 'tarih, kod ve düz metin sayılmaz');
  assert.deepEqual(not('=BAĞ_DEĞ_SAY(A1:A8)'), ['A4=7 A6=1250.5', 'saymaz']);
  assert.deepEqual(not('=ORTALAMA(A4;1)'), ['A4=7', 'hesaba katmaz']);
  assert.deepEqual(not('=ETOPLA(B1:B4;40;A1:A4)'), ['A4=7', 'toplamaz']);
  assert.deepEqual(not('=ETOPLA(B1:B4;20;A1:A4)'), ['', ''], 'ölçüte uymayan satır söylenmez');
  assert.deepEqual(not('=TOPLA(İNDİS(A1:A8;4);1)'), ['A4=7', 'toplamaz']);
  for (const f of ['=A4+1', '=TOPLA(A4*1;1)', '=TOPLA(B1:B4)', '=EĞERSAY(A1:A8;"7")', '=SAYIYAÇEVİR(A4)', '=UZUNLUK(A8)', '=TOPLA("7";1)', '=ESAYIYSA(A4)']) assert.deepEqual(not(f), ['', ''], f);
});

test('metin sayı notu başka hücrenin baktıklarına karışmaz', () => {
  const k = kitap(); k.yaz('Veri', { r: 2, c: 10 }, '=TOPLA(A1:A8)'); k.yaz('Veri', { r: 1, c: 10 }, '=TOPLA(J2;1)');
  assert.equal(k.metinSayilari('Veri', 1, 10).hucreler.length, 0); assert.equal(k.metinSayilari('Veri', 2, 10).hucreler.length, 2);
});

test('metinSayi: kod ve uzun numara sayı sayılmaz', () => {
  assert.equal(metinSayi('1.250,50'), 1250.5); assert.equal(metinSayi(' 7 '), 7); assert.equal(metinSayi('0,5'), 0.5); assert.equal(metinSayi('%'), null);
  for (const v of ['0034', '1234567890123456', '05.01.2024', '12:30', 'E01', '', 7, null]) assert.equal(metinSayi(v), null, String(v));
});

test('Formülü değerlendir adımları hücredeki sonuçla biter', () => {
  for (const f of ['=TOPLA(A4;1)', '=TOPLA(İNDİS(A1:A8;4);1)', '=A4+1', '=TOPLA(B1:İNDİS(B1:B4;2))']) {
    const k = kitap(), v = hesap(f, k), a = formulAdimlari(k, 'Veri', 1, 10); assert.equal(a[a.length - 1].metin, '=' + String(v).replace('.', ','), f + ' → ' + a.map(x => x.metin).join(' | '));
  }
});

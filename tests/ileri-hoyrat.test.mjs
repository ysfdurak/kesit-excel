// İleri hoyrat bulguları (1 Ocak 2027). Beklenen değerler gerçek Excel'in belgeli davranışıdır: COUNTIFS ve YEARFRAC Microsoft sayfalarından,
// 15 basamaklı karşılaştırma Excel'in sayı duyarlığından; özet tabloda ise tıklanan sayının kendisi.
import test from 'node:test';
import assert from 'node:assert/strict';
import { TABLOLAR } from '../docs/icerik/veri.js';
import { pivot, esdegerFormul, OZETLER } from '../docs/motor/pivot.js';
import { Kitap } from '../docs/motor/kitap.js';
import { hataMi } from '../docs/motor/formul.js';

const hesap = (f, veri = []) => { const k = new Kitap({ bugun: 45900 }); for (const [a, v] of veri) k.yaz('V', a, v); k.yaz('V', 'Z20', '=' + f); k.hesapla(); const v = k.hucre('V', 20, 26); return hataMi(v) ? v.kod : v; };

test('özet tabloda bir sayıya tıklayınca verilen formül o sayıyı verir (bütün tablolar, bütün özetler)', () => {
  const fark = []; let n = 0, bos = 0, ondalik = 0;
  for (const [ad, t] of Object.entries(TABLOLAR)) {
    const B = t.basliklar; if (!B) continue;
    const k = new Kitap({ bugun: 45900 }), h = k.sayfa('V').h; B.forEach((b, c) => h.set('1,' + (c + 1), { v: b }));
    t.satirlar.forEach((r, i) => r.forEach((v, c) => { if (v != null) h.set((i + 2) + ',' + (c + 1), { v }); })); k.sifirla();
    for (const s of B.filter((b, i) => new Set(t.satirlar.map(r => r[i])).size <= 30)) for (const d of B.slice(0, 8)) for (const o of Object.keys(OZETLER)) {
      if (d === s) continue; let p; try { p = pivot(t, { satir: s, degerler: [{ alan: d, ozet: o }] }); } catch { continue; }
      p.satirAnahtarlari.forEach((a, i) => {
        if (i > 8 && a != null) return; n++; if (a == null) bos++; if (typeof a === 'number' && a % 1) ondalik++;
        const e = esdegerFormul(p, i, 0, 'V', t); k.yaz('Z', 'A1', e.formul.replace(/; /g, ';')); let v = k.hucre('Z', 1, 1); v = hataMi(v) ? v.kod : v; const b = p.satirlar[i][1];
        if (!((b == null && (v === 0 || v === '#DIV/0!')) || b === v || (typeof b === 'number' && typeof v === 'number' && Math.abs(b - v) < 1e-6))) fark.push(`${ad} ${s}=${a} ${d}: tablo ${b}, ${e.formul} = ${v}`);
      });
    }
  }
  assert.ok(n > 2000 && bos > 20 && ondalik > 20, `kapsam: ${n} hücre, ${bos} boş öğe, ${ondalik} ondalıklı öğe`); assert.deepEqual(fark.slice(0, 5), [], fark.length + ' uyuşmazlık');
});
test('özel karakterli öğe joker sayılmaz; mantıksal öğe Türkçe yazılır', () => {
  const t = { basliklar: ['Kod', 'Adet'], satirlar: [['A*', 1], ['AB', 10], ['A?', 100], ['A"', 1000]] }, p = pivot(t, { satir: 'Kod', degerler: [{ alan: 'Adet', ozet: 'toplam' }] });
  const veri = [['A1', 'Kod'], ['B1', 'Adet'], ...t.satirlar.flatMap((r, i) => [['A' + (i + 2), r[0]], ['B' + (i + 2), r[1]]])];
  p.satirAnahtarlari.forEach((a, i) => assert.equal(hesap(esdegerFormul(p, i, 0, 'V', t).formul.slice(1).replace(/; /g, ';'), veri), p.satirlar[i][1], a));
  const m = { basliklar: ['Var', 'Adet'], satirlar: [[true, 1], [false, 2]] }, q = pivot(m, { satir: 'Var', degerler: [{ alan: 'Adet', ozet: 'toplam' }] }); assert.match(q.satirAnahtarlari.map((_, i) => esdegerFormul(q, i, 0, 'V', m).formul).join(), /DOĞRU/);
});
test('ölçüt boş hücreye bağlıysa 0 sayılır; boşları saymak için "" yazılır', () => {
  const v = [['A1', 'miktar'], ['A3', 0], ['A4', 5], ['A5', 0], ['B2', 100], ['B3', 200], ['B4', 300], ['B5', 400]];
  for (const [f, b] of [['EĞERSAY(A2:A5;H1)', 2], ['ÇOKEĞERSAY(A2:A5;H1)', 2], ['ETOPLA(A2:A5;H1;B2:B5)', 600], ['ÇOKETOPLA(B2:B5;A2:A5;H1)', 600], ['EĞERORTALAMA(A2:A5;H1;B2:B5)', 300], ['ÇOKEĞERMAK(B2:B5;A2:A5;H1)', 400],
    ['EĞERSAY(A2:A5;"")', 1], ['EĞERSAY(A2:A5;"=")', 1], ['EĞERSAY(A2:A5;"<>")', 3], ['EĞERSAY(A2:A5;"="&H1)', 1], ['EĞERSAY(A2:A5;A3)', 2]]) assert.equal(hesap(f, v), b, f);
});
test('karşılaştırma işleçleri 15 anlamlı basamağa bakar; gerçek farklar durur, KAÇINCI tam eşleşmesi değişmez', () => {
  for (const [f, b] of [['0,1+0,2=0,3', true], ['1,1*3=3,3', true], ['19,99*3=59,97', true], ['EĞER(4,35*100=435;"Tamam";"Fark var")', 'Tamam'], ['0,1+0,2<>0,3', false], ['0,1+0,2>0,3', false], ['0,1+0,2>=0,3', true], ['0,1+0,2<=0,3', true],
    ['1,00000000000001=1', false], ['0,3=0,30000000001', false], ['1234567,89=1234567,9', false], ['0=0,0000000000000001', false], ['-5=5', false], ['2>1', true], ['"a"="A"', true], ['"2"=2', false], ['H1=0', true],
    ['TOPLA.ÇARPIM(--(A1:A2=0,3))', 2], ['KAÇINCI(0,3;A1;0)', '#N/A']]) assert.equal(hesap(f, [['A1', '=0,1+0,2'], ['A2', 0.3]]), b, f);
});
test('YILORAN: Microsoft örnekleri, beş temel, ters sıra, geçersiz temel', () => {
  const T = (y, a, g) => `TARİH(${y};${a};${g})`;
  for (const [f, b] of [[`YILORAN(${T(2024, 1, 1)};${T(2024, 12, 31)})`, 1], [`YILORAN(${T(2012, 1, 1)};${T(2012, 7, 30)})`, 0.58055556], [`YILORAN(${T(2012, 1, 1)};${T(2012, 7, 30)};1)`, 0.57650273], [`YILORAN(${T(2012, 1, 1)};${T(2012, 7, 30)};3)`, 0.57808219],
    [`YILORAN(${T(2012, 7, 30)};${T(2012, 1, 1)};1)`, 0.57650273], [`YILORAN(${T(2023, 1, 1)};${T(2024, 1, 1)};1)`, 1], [`YILORAN(${T(2024, 1, 31)};${T(2024, 3, 31)};4)`, 60 / 360], [`YILORAN(${T(2023, 2, 28)};${T(2023, 8, 31)})`, 0.5], [`YILORAN(${T(2024, 1, 1)};${T(2024, 1, 31)};2)`, 30 / 360],
    [`YILORAN(${T(2020, 1, 1)};${T(2024, 1, 1)};1)`, 1461 / (1827 / 5)]]) assert.ok(Math.abs(hesap(f) - b) < 5e-9, f + ' = ' + hesap(f));
  assert.equal(hesap(`YILORAN(${T(2024, 1, 1)};${T(2024, 2, 1)};5)`), '#NUM!'); assert.equal(hesap('YILORAN("yok";1)'), '#VALUE!');
});
test('sayı kutusu hücreye yazılan sayı gibi okunur (grafik eşiği, koşullu biçim)', async () => {
  const { kutuSayi } = await import('../docs/js/yardim.js');
  for (const [y, b] of [['0.5', 0.5], ['0,5', 0.5], ['0.125', 0.125], ['-0.5', -0.5], ['1.250', 1250], ['1.250,5', 1250.5], ['12.5', 12.5], ['500', 500], [' 7 ', 7], [1.234, 1.234], ['', null], ['yok', null], ['1.1.2024', null], ['10:30', null]]) assert.equal(kutuSayi(y), b, String(y));
});

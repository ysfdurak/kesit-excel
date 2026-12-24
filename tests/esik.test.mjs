// Eşik ve hata nedeni (denetim KEX-02, KEX-03, 24 Aralık 2026): "500 ve üstü" isteyen görevde ">500" yazan formül geçmemeli;
// yanlış cevabın nedeni tahminle değil denenerek söylenmeli ($'ı doğru formüle "$ işaretlerine bakın" denmez).
import test from 'node:test';
import assert from 'node:assert/strict';
import { DERSLER } from '../docs/icerik/dersler.js';
import { SAYFALAR } from '../docs/icerik/sayfalar.js';
import { formulDenetle, kosulluDenetle, makroDenetle, kitapKur } from '../docs/motor/denetci.js';
import { isaretCevir } from '../docs/motor/esik.js';

const ALISTIRMALAR = DERSLER.flatMap(d => d.alistirmalar.map(a => ({ ...a, yol: d.id + '/' + a.id })));
const FORMUL = ALISTIRMALAR.filter(a => (!a.tur || a.tur === 'formul') && typeof a.cozum === 'string');
const bul = yol => ALISTIRMALAR.find(a => a.yol === yol);

test('işaret çevirme: işlem ve ölçüt metni, <> dokunulmaz', () => {
  assert.deepEqual(isaretCevir('=I2>=500'), ['=I2>500']);
  assert.deepEqual(isaretCevir('=EĞERSAY(I2:I9;"<"&P2)'), ['=EĞERSAY(I2:I9;"<="&P2)']);
  assert.deepEqual(isaretCevir('=EĞER(D2<>"";1;0)'), []);
  assert.equal(isaretCevir('=VE(I2>=5;I2<=9)').length, 3);
});

// Eşitliği açıp kapatmanın sonucu gerçekten değiştirmediği görevler: burada tutması doğru, nedeni yanında yazılı.
const ESIT_ANLAMLI = {
  // Fiyatın ortalamaya tam eşit olması uygulamada yok; ortalama da veriyle birlikte değişir
  'm8-d4/e2 =LET(o;ORTALAMA(I2:I241);EĞERSAY(I2:I241;">="&o))': 1,
  // 120 dakika = 1/12 gün ikili sayıda tam yazılamaz: eşik satırı koymak doğru ama başka yazılmış formülü (H2-F2>120/1440) haksız düşürürdü
  'm9-d8/a2 =EĞER(H2="";"";EĞER((H2-F2)*1440>=120;"Uzun";""))': 1,
};
test('hiçbir formül görevi, sınırı yanlış yazılmış çözümü kabul etmez', () => {
  const gecen = []; let deneme = 0;
  for (const a of FORMUL) for (const f of isaretCevir(a.cozum)) {
    deneme++; if (formulDenetle(a, SAYFALAR, f).tamam) gecen.push(a.yol + ' ' + f);
  }
  assert.ok(deneme > 40, 'deneme sayısı beklenenden az: ' + deneme);
  assert.deepEqual(gecen.filter(x => !(x in ESIT_ANLAMLI)), []);
});

test('bütün formül görevlerinin kendi çözümü geçer', () => {
  const kalan = FORMUL.map(a => [a.yol, formulDenetle(a, SAYFALAR, a.cozum)]).filter(([, r]) => !r.tamam).map(([y, r]) => y + ': ' + r.mesaj);
  assert.deepEqual(kalan, []); assert.ok(FORMUL.length > 350);
});

test('doğru ama başka yazılmış formüller eşik denemesinde düşmez', () => {
  for (const [yol, f] of [
    ['m3-d2/a2', '=EĞER(I2<500;"";EĞER(I2>1000;"";"Orta"))'], ['m3-d2/a2', '=EĞER(VE(500<=I2;1000>=I2);"Orta";"")'],
    ['m3-d8/a2', '=EĞER(I2*H2-$P$2>=0;H2*$P$4*I2;0)'], ['m3-d8/a3', '=EĞERSAY(I2:I241;">="&P2)'],
    ['m4-d3/e2', '=TOPLA.ÇARPIM((D2:D241="İzmir")*(I2:I241>=500)*H2:H241)'], ['m9-d8/a2', '=EĞER(H2="";"";EĞER(H2-F2>120/1440;"Uzun";""))'],
    ['m9-d8/a1', '=EĞER(H2="";"";EĞER(G2>H2;"Sıra hatası";""))'], ['m21-d2/a1', '=TOPLA.ÇARPIM((D2:D43<C2:C43*90%)*D2:D43)'],
  ]) { const a = { ...bul(yol), gerekli: undefined }, r = formulDenetle(a, SAYFALAR, f); assert.ok(r.tamam, yol + ' ' + f + ': ' + r.mesaj); }
});

test('$ iletisi yalnız neden $ ise verilir; sınır hatası sınır diye söylenir', () => {
  const d = (yol, f) => formulDenetle(bul(yol), SAYFALAR, f).mesaj;
  // KEX-02 kanıtı: $ gerekmeyen formül, hata >= yerine >
  const m = d('m3-d3/e1', '=ÇOKEĞER(J2>0,15;"Yüksek";J2>0,05;"Orta";J2>0;"Düşük";DOĞRU;"Yok")');
  assert.doesNotMatch(m, /\$ işaret/); assert.match(m, /J4 = 15%/); assert.match(m, /beklenen Yüksek/); assert.match(m, /sınır değer/);
  // Gerçek $ eksiği: hangi başvurunun nasıl yazılacağı söylenir
  const p = d('m3-d8/a1', '=EĞER(I2>=P2;"Yüksek";"Normal")'); assert.match(p, /\$ işaret/); assert.match(p, /P2 yerine P\$2/);
  // Gereksiz $
  assert.match(d('m3-d8/a1', '=EĞER($I$2>=$P$2;"Yüksek";"Normal")'), /\$I\$2 yerine \$I2/);
  // Ne $ ne sınır: neden uydurulmaz
  const y = d('m3-d3/a2', '=ÇOKEĞER(H2>=50;"Toptan";H2>=2;"Çoklu";DOĞRU;"Tekil")'); assert.doesNotMatch(y, /\$ işaret|Ve üstü/); assert.match(y, /H\d+ = 5\).*beklenen Toptan/);
  // Sınırı yanlış yazılmış hiçbir çözüm $ ile suçlanmaz
  for (const a of FORMUL) for (const f of isaretCevir(a.cozum)) assert.doesNotMatch(formulDenetle(a, SAYFALAR, f).mesaj, /\$ işaret/, a.yol + ' ' + f);
});

test('koşullu biçim ve makroda da sınır denetlenir', () => {
  const T = { '>=': '>', '>': '>=', '<=': '<', '<': '<=' };
  for (const a of ALISTIRMALAR.filter(x => x.tur === 'kosullu')) a.cozum.forEach((k, i) => {
    const yanlis = T[k.op] ? [{ ...k, op: T[k.op] }] : k.formul ? isaretCevir(k.formul).map(formul => ({ ...k, formul })) : [];
    for (const y of yanlis) assert.equal(kosulluDenetle(a, SAYFALAR, a.cozum.map((x, j) => j === i ? y : x)).tamam, false, a.yol);
  });
  const m = bul('m14-d4/e1'); assert.equal(makroDenetle(m, SAYFALAR, m.cozum).tamam, true);
  assert.equal(makroDenetle(m, SAYFALAR, m.cozum.replace('>=', '>')).tamam, false);
});

test("metin saklanan numara: EĞERSAY yineleneni bulur (Excel gibi), sayı ölçütü değişmez", () => {
  const k = kitapKur({ sayfa: 'Müşteri ham' }, SAYFALAR);
  const h = f => k.formulDegerlendir('Müşteri ham', 2, 9, f);
  assert.equal(h('=EĞERSAY(A2:A7;"102")'), 2); assert.equal(h('=EĞERSAY(A2:A7;"<>102")'), 4); assert.equal(h('=EĞERSAY(A2:A7;">101")'), 0);
  // Çözüm hep boş dönmemeli: 102 ikinci kez geçince işaretlenir
  const a = bul('m9-d2/a1'); k.doldur(a.sayfa, 'F2', a.cozum, 6); k.hesapla();
  assert.deepEqual(k.degerler(a.sayfa, 'F2:F7').flat(), ['', '', '', 'Yinelenen', '', '']);
});

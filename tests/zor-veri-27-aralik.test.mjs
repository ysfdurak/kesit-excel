// Zor veri turu (27 Aralık 2026): iki acil bulgu.
//  kesit-05   Başvurudaki metin sayı TOPLA ailesinde sayı gibi sayılıyordu (ders 3.1 tersini anlatıyor).
//  denetci-01 =B1*(1+0,2) gibi işlevsiz formülde parantez içindeki ondalık virgül #FORMÜL veriyordu.
// Beklenen değerler Excel'in belgelenmiş kuralıdır; LibreOffice 24.2 ile de hesaplatıldı (tools/lo_karsilastir.py, vakalar.json "basvuruMetin").
import test from 'node:test';
import assert from 'node:assert/strict';
import { Kitap } from '../docs/motor/kitap.js';
import { hataMi, yazimBul } from '../docs/motor/formul.js';

// A1 metin "7", A2 sayı 1, A3 metin "elma", A4 DOĞRU, A5 boş, A6 metin "1.250,50", B1 sayı 100
function kitap() {
  const k = new Kitap({ bugun: 45900 });
  const h = k.sayfa('Veri').h;
  h.set('1,1', { v: '7' }); h.set('2,1', { v: 1 }); h.set('3,1', { v: 'elma' }); h.set('4,1', { v: true }); h.set('6,1', { v: '1.250,50' });
  h.set('1,2', { v: 100 });
  k.sifirla();
  return k;
}
function hesap(f) { const k = kitap(); k.yaz('Veri', { r: 1, c: 10 }, f); k.hesapla(); const v = k.hucre('Veri', 1, 10); return hataMi(v) ? v.kod : v; }

test('kesit-05: tek hücre başvurusundaki metin sayı toplama işlevlerinde yok sayılır', () => {
  const beklenen = [
    ['=TOPLA(A1;1)', 1], ['=TOPLA(A1)', 0], ['=TOPLA(A1:A1;1)', 1], ['=TOPLA(A1;A2;A3)', 1], ['=TOPLA(A6)', 0],
    ['=ORTALAMA(A1;1)', 1], ['=MAK(A1;1)', 1], ['=MİN(A1;10)', 10], ['=ÇARPIM(A1;2)', 2],
    ['=BAĞ_DEĞ_SAY(A1)', 0], ['=BAĞ_DEĞ_SAY(A1;A2)', 1], ['=ORTANCA(A1;1;3)', 2],
    ['=SUM(A1,1)', 1],
  ];
  for (const [f, b] of beklenen) assert.equal(hesap(f), b, f);
});

test('kesit-05: başvurudaki sayı olmayan metin ve mantıksal değer de yok sayılır, hata vermez', () => {
  assert.equal(hesap('=TOPLA(A3;1)'), 1, 'metin "elma" başvuruda atlanır');
  assert.equal(hesap('=TOPLA(A4;1)'), 1, 'başvurudaki DOĞRU atlanır');
  assert.equal(hesap('=BAĞ_DEĞ_SAY(A4)'), 0);
  assert.equal(hesap('=TOPLA(A5;1)'), 1, 'boş hücre');
  assert.equal(hesap('=ORTALAMA(A1)'), '#DIV/0!', 'sayılacak değer kalmaz');
  assert.equal(hesap('=NBD(0;A1;A2)'), 1, 'NBD de başvurudaki metni atlar');
});

test('kesit-05: doğrudan yazılan metin ve işleçteki metin eskisi gibi sayıya çevrilir', () => {
  assert.equal(hesap('=TOPLA("7";1)'), 8);
  assert.equal(hesap('=TOPLA(DOĞRU;1)'), 2);
  assert.equal(hesap('=BAĞ_DEĞ_SAY("7")'), 1);
  assert.equal(hesap('=BAĞ_DEĞ_SAY(DOĞRU)'), 1);
  assert.equal(hesap('=TOPLA("elma";1)'), '#VALUE!');
  assert.equal(hesap('=A1+1'), 8, 'işleç metni çevirir');
  assert.equal(hesap('=TOPLA(A1*1;1)'), 8, 'hesaplanmış değer başvuru değildir');
  assert.equal(hesap('=TOPLA(SAYIYAÇEVİR(A1);1)'), 8);
});

test('denetci-01: işlevsiz formülde parantez içindeki ondalık virgül Türkçe yazımdır', () => {
  const beklenen = [
    ['=B1*(1+0,2)', 120], ['=B1*(1+0,18)', 118], ['=B1*(1-0,05)', 95], ['=(1+0,2)*B1', 120], ['=(B1*1,2)', 120],
    ['=B1/(1+0,25)', 80], ['=B1*((1+0,2))', 120], ['=TOPLA(B1)*(1+0,2)', 120], ['=YUVARLA(B1*(1+0,2);2)', 120], ['=B1*(1+20%)', 120],
  ];
  for (const [f, b] of beklenen) { const v = hesap(f); assert.ok(typeof v === 'number' && Math.abs(v - b) < 1e-9, `${f} → ${v}, beklenen ${b}`); }
  assert.equal(yazimBul('B1*(1+0,2)'), 'tr');
});

test('denetci-01: İngilizce yazım bozulmaz (virgül işlev parantezindeyse ayırıcıdır)', () => {
  assert.equal(yazimBul('SUM(1,2)*(3+4)'), 'en');
  assert.equal(yazimBul('TRUNC(-7,9)'), 'en');
  assert.equal(yazimBul('B1*(1+ROUND(2.567,1))'), 'en');
  assert.equal(yazimBul('"(1,2)"&B1'), 'en', 'dizgi içi sayılmaz');
  assert.equal(yazimBul('LAMBDA(x,y,x*y)(6,7)'), 'en', 'LAMBDA çağrısının parantezi gruplama değildir');
  assert.equal(hesap('=LAMBDA(x,y,x*y)(6,7)'), 42);
  assert.equal(hesap('=SUM(1,2)*(3+4)'), 21);
  assert.equal(hesap('=B1*(1+ROUND(0.26,1))'), 130);
  assert.equal(hesap('=B1*(1+0.2)'), 120);
});

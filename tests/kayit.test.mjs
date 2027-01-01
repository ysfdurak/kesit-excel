// Kayıt ve tekrar (KGH-01, KGH-05, KEX-05). Fikstür: tests/veri/eski-kayit.json, 0.9.4 sürümünün kendi koduyla üretildi.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DERSLER } from '../docs/icerik/dersler.js';
import { SAYFALAR } from '../docs/icerik/sayfalar.js';
import { gizliKopya, formulDenetle } from '../docs/motor/denetci.js';

const ESKI = JSON.parse(readFileSync(new URL('./veri/eski-kayit.json', import.meta.url), 'utf8')), ANAHTAR = 'kesit-excel-v1', kop = x => JSON.parse(JSON.stringify(x));
const bugun = () => globalThis.KESIT_TEKRAR.gun();
const uyarilar = [], dinleyici = {};
let sinir = Infinity; const m = new Map();
const depo = { getItem: k => m.get(k) ?? null, setItem(k, v) { let t = String(v).length; for (const [a, b] of m) if (a !== k) t += b.length; if (t > sinir) { const e = new Error('dolu'); e.name = 'QuotaExceededError'; throw e; } m.set(k, String(v)); } };
globalThis.window = globalThis; Object.defineProperty(globalThis, 'localStorage', { value: depo, configurable: true });
globalThis.addEventListener = (t, f) => { dinleyici[t] = f; }; globalThis.dispatchEvent = e => { uyarilar.push(e.detail); return true; };
let n = 0; const ac = async kayit => { m.clear(); if (kayit) m.set(ANAHTAR, JSON.stringify(kayit)); sinir = Infinity; uyarilar.length = 0; return import('../docs/js/durum.js?' + n++); };
/** Eski kaydın her alanı, her dersi, her alıştırma zamanı ve her taslağı yeni kayıtta aynen duruyor mu */
const eksiksiz = (yeni, eski, ad) => { for (const k of ['rol', 'tema', 'seviye']) assert.equal(yeni[k], eski[k], `${ad}: ${k}`); assert.deepEqual(yeni.dersler, eski.dersler, ad + ': dersler'); assert.deepEqual(yeni.taslak, eski.taslak, ad + ': taslaklar'); };

test('eski kayıtla açılınca hiçbir ilerleme kaybolmaz ve yazılan kayıt da eksiksizdir', async () => {
  const D = await ac(ESKI.kayit), say = Object.values(ESKI.kayit.dersler).reduce((t, x) => t + Object.keys(x.a).length, 0);
  assert.ok(say > 450); eksiksiz(kop(D.durum()), ESKI.kayit, 'açılış'); D.sonDers('m3-d1');
  const y = JSON.parse(m.get(ANAHTAR)); eksiksiz(y, ESKI.kayit, 'kayıt'); assert.equal(y.surum, 1);
  assert.equal(D.tekrarSayi(), say, 'çözülmüş her alıştırma tekrar sırasında'); assert.equal(D.tekrarBekleyen().length, 0);
  const g = {}; for (const r of Object.values(y.tekrar)) g[r.d] = (g[r.d] || 0) + 1; assert.equal(Math.max(...Object.values(g)), 10, 'günde en çok on tane');
  assert.deepEqual(JSON.parse(m.get('kesit.ozet.excel')), { bitti: 120, toplam: DERSLER.length });
});
test('eski yedek boş cihaza ve dolu cihaza eksiksiz yüklenir; yeni yedek geri okunur', async () => {
  let D = await ac(null); D.iceAl(JSON.stringify(ESKI.yedek)); eksiksiz(kop(D.durum()), ESKI.kayit, 'boş cihaz'); assert.ok(D.tekrarSayi() > 450);
  D.tekrarIsaretle('m1-d1/a1', true); const yeni = D.disaAktar();
  D = await ac({ surum: 1, dersler: { 'm22-d5': { a: { a1: 5, a2: 6 }, t: null } }, rol: null, tema: null }); D.iceAl(yeni);
  assert.equal(D.durum().dersler['m22-d5'].a.a2, 6, 'cihazdaki ilerleme silinmez'); assert.equal(D.durum().tekrar['m1-d1/a1'].b, 1, 'tekrar durumu yedekle taşınır');
});
test('öbür sekmenin kaydı birleşir; tekrarda son yapılan kalır; sıfırlama benimsenir', async () => {
  const D = await ac(ESKI.kayit), T = globalThis.KESIT_TEKRAR; D.sonDers('m1-d1');
  const o = JSON.parse(m.get(ANAHTAR)); o.dersler['m22-d5'].a.a2 = 99; o.tekrar['m1-d1/a1'] = { b: 2, d: T.ekle(bugun(), 7), s: Date.now() };
  dinleyici.storage({ key: ANAHTAR, newValue: JSON.stringify(o) });
  assert.equal(D.durum().dersler['m22-d5'].a.a2, 99); assert.equal(D.durum().tekrar['m1-d1/a1'].b, 2); eksiksiz({ ...kop(D.durum()), dersler: ESKI.kayit.dersler }, ESKI.kayit, 'iki sekme');
  dinleyici.storage({ key: ANAHTAR, newValue: JSON.stringify({ surum: 1, dersler: {}, sifirlandi: Date.now() + 1 }) }); assert.equal(D.tekrarSayi(), 0);
});
test('öbür sekmede değişen tema ve rol geri dönmez; silinen taslak geri gelmez; yedek yüklemede cihazdaki tema kalır (1 Ocak 2027)', async () => {
  const D = await ac({ surum: 1, dersler: {}, rol: 'analist', tema: 'light', taslak: { 'm1-d1/a1': { v: '=ESKI', t: 5 } } });
  const o = { surum: 1, dersler: {}, rol: 'finans', tema: 'dark', taslak: { 'm1-d1/a1': { v: '=ESKI', t: 5 } } }; dinleyici.storage({ key: ANAHTAR, newValue: JSON.stringify(o) });
  D.sonDers('m1-d2'); let y = JSON.parse(m.get(ANAHTAR)); assert.equal(y.tema, 'dark'); assert.equal(y.rol, 'finans');
  D.taslakYaz('m1-d1', 'a1', ''); assert.equal(D.taslakAl('m1-d1', 'a1'), null); dinleyici.storage({ key: ANAHTAR, newValue: JSON.stringify(o) }); assert.equal(D.taslakAl('m1-d1', 'a1'), null, 'eski taslak öbür sekmeden geri geldi');
  D.iceAl(JSON.stringify({ uygulama: 'Kesit Excel', surum: 1, dersler: {}, tema: 'light', rol: 'analist' })); assert.equal(D.durum().tema, 'dark'); assert.equal(D.durum().rol, 'finans');
  dinleyici.storage({ key: ANAHTAR, newValue: JSON.stringify({ surum: 1, dersler: {}, rol: null, tema: null }) }); assert.equal(D.durum().tema, 'dark', 'boş gelen alan silmez');
});
test('kota dolunca önce taslaklar gider, ilerleme kalır ve kullanıcıya söylenir', async () => {
  const D = await ac(ESKI.kayit); D.sonDers('m1-d1'); D.taslakYaz('m2-d6', 'a1', 'x'.repeat(19000)); sinir = m.get(ANAHTAR).length + 200;
  D.alistirmaTamam('m22-d5', 'a2'); const y = JSON.parse(m.get(ANAHTAR));
  assert.ok(y.dersler['m22-d5'].a.a2, 'yeni çözüm yazıldı'); assert.deepEqual(y.taslak, {}); assert.match(uyarilar[0], /taslakların kaydedilmedi/); assert.equal(D.kayitSorunlu(), false);
  assert.equal(D.taslakAl('m2-d6', 'a1').length, 19000, 'ekrandaki taslak durur');
  sinir = 100; D.sonDers('m1-d2'); assert.equal(D.kayitSorunlu(), true); assert.equal(uyarilar.at(-1), D.KAYIT_YAZILAMADI); assert.ok(JSON.parse(m.get(ANAHTAR)).dersler['m22-d5'].a.a2, 'eski kayıt bozulmaz');
});
test('çözülen alıştırma ertesi gün gelir; ikinci kez çözmek tarihi değiştirmez', async () => {
  const D = await ac(null), T = globalThis.KESIT_TEKRAR; D.alistirmaTamam('m1-d1', 'a1'); assert.equal(D.durum().tekrar['m1-d1/a1'].d, T.ekle(bugun(), 1)); assert.deepEqual(D.tekrarBekleyen(), []);
  D.tekrarIsaretle('m1-d1/a1', true); D.alistirmaTamam('m1-d1', 'a1'); assert.equal(D.durum().tekrar['m1-d1/a1'].d, T.ekle(bugun(), 3));
});
test('tekrarda sayılar değişir ama her formül görevinin kendi çözümü geçer', () => {
  let bakilan = 0, degisen = 0; const kalan = [];
  for (const d of DERSLER) for (const a of d.alistirmalar) if (!a.tur && typeof a.cozum === 'string') {
    bakilan++; const v = gizliKopya(a, SAYFALAR, 100 + bakilan * 37); if (JSON.stringify(v[a.sayfa].satirlar) !== JSON.stringify(SAYFALAR[a.sayfa].satirlar)) degisen++;
    const r = formulDenetle(a, v, a.cozum); if (!r.tamam) kalan.push(`${d.id}/${a.id}: ${r.mesaj}`);
  }
  assert.equal(bakilan, 385); assert.ok(degisen > 300, `sayısı değişen ${degisen}`); assert.deepEqual(kalan, []);
});

// Kullanıcı kararları (19 Aralık 2026): taslak saklama, MCP dosya türü (mcp.test.mjs), alt menü, m9-d1/e1 soru metni.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const depo = new Map();
globalThis.localStorage = { getItem: k => depo.has(k) ? depo.get(k) : null, setItem: (k, v) => { if (String(v).length > 200000) { const e = new Error('kota'); e.name = 'QuotaExceededError'; throw e; } depo.set(k, String(v)); }, removeItem: k => depo.delete(k) };
const olaylar = [];
globalThis.window = { addEventListener() {}, dispatchEvent: e => olaylar.push(e) };
globalThis.CustomEvent = class { constructor(t, o) { this.type = t; this.detail = o && o.detail; } };
const D = await import('../docs/js/durum.js');
const bekle = ms => new Promise(r => setTimeout(r, ms));

test('taslak: alıştırma başına saklanır, yedeğe girer, yedekten geri gelir', async () => {
  D.taslakYaz('m9-d1', 'e1', '=EĞER(EHATALIYSA(D3);"x";"")');
  D.taslakYaz('m14-d2', 'a1', 'Sub Cozum()\n  Range("A1").Value = 1\nEnd Sub\n');
  await bekle(500);
  assert.equal(JSON.parse(depo.get('kesit-excel-v1')).taslak['m9-d1/e1'].v, '=EĞER(EHATALIYSA(D3);"x";"")', 'taslak kayda yazılmadı');
  const yedek = D.disaAktar();
  assert.match(yedek, /EHATALIYSA/, 'taslak yedek dosyasında yok');
  D.sifirla(); assert.equal(D.taslakAl('m9-d1', 'e1'), null);
  D.iceAl(yedek);
  assert.equal(D.taslakAl('m14-d2', 'a1'), 'Sub Cozum()\n  Range("A1").Value = 1\nEnd Sub\n');
});

test('taslak: dev yapıştırma kaydı düşürmez, bozuk kimlik alınmaz', async () => {
  D.taslakYaz('m1-d1', 'a1', 'x'.repeat(30000));
  assert.equal(D.taslakAl('m1-d1', 'a1'), null, 'sınırı aşan taslak saklanmamalı');
  D.taslakYaz('__proto__', 'a1', 'kötü'); assert.equal(D.taslakAl('__proto__', 'a1'), null);
  D.iceAl(JSON.stringify({ uygulama: 'Kesit Excel', surum: 1, dersler: {}, taslak: { 'm2-d2/a1': { v: 'y'.repeat(30000) }, 'yanlis': { v: 'x' } } }));
  assert.equal(D.taslakAl('m2-d2', 'a1'), null);
});

test('kayıt yazılamayınca beş Kesit\'te aynı ileti bir kez yayınlanır', async () => {
  D.taslakYaz('m3-d1', 'a1', 'x'.repeat(19000));
  for (let i = 0; i < 12; i++) D.taslakYaz('m3-d' + (i + 2), 'a1', 'y'.repeat(19000));
  await bekle(500);
  // Kota taslaklar yüzünden dolduysa (KGH-05): taslaklar bırakılır, ilerleme yazılır ve bu bir kez söylenir
  const ileti = () => olaylar.filter(e => e.type === 'kesit-kayit-hatasi').map(e => e.detail);
  assert.equal(ileti().length, 1); assert.match(ileti()[0], /ilerlemen kaydedildi/); assert.deepEqual(JSON.parse(depo.get('kesit-excel-v1')).taslak, {});
  // Depo hiç yazmıyorsa beş Kesit'teki ortak ileti, art arda denemede yine bir kez
  const yaz = localStorage.setItem; localStorage.setItem = () => { const e = new Error('kapalı'); e.name = 'SecurityError'; throw e; };
  D.sonDers('m1-d1'); D.sonDers('m1-d2'); localStorage.setItem = yaz;
  assert.equal(ileti().length, 2); assert.equal(ileti()[1], D.KAYIT_YAZILAMADI);
});

test('alt menü: Excel · Yolum · Dersler · Pratik · Menü (öbür Kesit\'lerle aynı)', () => {
  const nav = readFileSync(new URL('../docs/index.html', import.meta.url), 'utf8').match(/<nav class="mobile-tabs"[\s\S]*?<\/nav>/)[0];
  assert.deepEqual([...nav.matchAll(/<span>([^<]+)<\/span>/g)].map(m => m[1]).slice(0, 4), ['Excel', 'Yolum', 'Dersler', 'Pratik']);
});

test('m9-d1/e1: yöntem şartı (EHATALIYSA) soru metninde söylenir', async () => {
  const { EK_ALISTIRMALAR } = await import('../docs/icerik/ek-alistirmalar.js');
  const a = EK_ALISTIRMALAR['m9-d1'].find(x => x.id === 'e1');
  assert.deepEqual(a.gerekli, ['ISERROR']);
  assert.match(a.soru, /EHATALIYSA ile/);
});

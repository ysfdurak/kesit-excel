// İlerleme ve tercihler bu tarayıcıda (localStorage) saklanır; sunucu yoktur.
import { DERSLER } from '../icerik/dersler.js';
const ANAHTAR = 'kesit-excel-v1';
const bos = () => ({ surum: 1, dersler: {}, rol: null, tema: null, seviye: null, son: null });
let D = oku();
function oku() { try { const v = JSON.parse(localStorage.getItem(ANAHTAR) || 'null'); return v && v.surum === 1 ? { ...bos(), ...v } : bos(); } catch { return bos(); } }
function yaz() {
  try {
    localStorage.setItem(ANAHTAR, JSON.stringify(D));
    // Kesit merkez sayfası (kesit.ysfdurak.com) kartında "x / y ders tamam" gösterir; aynı köken, yalnız iki sayı
    localStorage.setItem('kesit.ozet.excel', JSON.stringify({ bitti: Object.values(D.dersler).filter(d => d && d.t).length, toplam: DERSLER.length }));
  } catch { /* gizli pencere ya da kota: ilerleme bu oturumda kalır */ }
}
export const durum = () => D;
export function alistirmaTamam(dersId, alId) {
  const d = D.dersler[dersId] || (D.dersler[dersId] = { a: {}, t: null });
  d.a[alId] = Date.now(); D.son = dersId; yaz();
}
export function dersTamamla(dersId) { const d = D.dersler[dersId] || (D.dersler[dersId] = { a: {}, t: null }); if (!d.t) d.t = Date.now(); D.son = dersId; yaz(); }
export const dersBitti = id => !!(D.dersler[id] && D.dersler[id].t);
export const alistirmaBitti = (id, a) => !!(D.dersler[id] && D.dersler[id].a[a]);
export function rolSec(r) { D.rol = r; yaz(); }
export function temaSec(t) { D.tema = t; yaz(); }
export function seviyeKaydet(s) { D.seviye = s; yaz(); }
export function sonDers(id) { D.son = id; yaz(); }
export function disaAktar() { return JSON.stringify({ uygulama: 'Kesit Excel', tarih: new Date().toISOString(), ...D }, null, 1); }
// Yalnız beklenen alanlar alınır (yedek dosyası ve öbür sekmenin kaydı için ortak)
function temizle(v) {
  const temiz = bos();
  for (const [k, x] of Object.entries(v.dersler || {})) if (/^m\d+-d\d+$/.test(k) && x && typeof x === 'object') temiz.dersler[k] = { a: Object.fromEntries(Object.entries(x.a || {}).filter(([a, t]) => /^[a-z]\d+$/.test(a) && typeof t === 'number')), t: typeof x.t === 'number' ? x.t : null };
  temiz.rol = typeof v.rol === 'string' ? v.rol : null; temiz.tema = v.tema === 'dark' || v.tema === 'light' ? v.tema : null;
  temiz.sifirlandi = typeof v.sifirlandi === 'number' ? v.sifirlandi : 0;
  return temiz;
}
// Birleştirme: hiçbir şey silinmez; bu cihazdaki kayıt öncelikli, yalnız eksikler eklenir (Kesit SQL, Python, Power BI ile aynı kural)
function birlestir(g) {
  for (const [k, x] of Object.entries(g.dersler)) {
    const d = D.dersler[k] || (D.dersler[k] = { a: {}, t: null });
    for (const [a, t] of Object.entries(x.a)) if (!d.a[a]) d.a[a] = t;
    if (!d.t && x.t) d.t = x.t;
  }
  if (!D.rol && g.rol) D.rol = g.rol; if (!D.tema && g.tema) D.tema = g.tema;
  D.sifirlandi = Math.max(D.sifirlandi || 0, g.sifirlandi || 0) || undefined;
}
export function iceAl(metin) {
  const v = JSON.parse(metin);
  if (!v || v.uygulama !== 'Kesit Excel' || v.surum !== 1 || typeof v.dersler !== 'object') throw new Error('Bu dosya bir Kesit Excel yedeği değil.');
  // Eskiden yedek bu cihazdaki ilerlemenin yerine geçiyordu: eski bir yedek yeni ilerlemeyi siliyordu (ön test 18 Aralık 2026)
  birlestir(temizle(v)); yaz();
}
export function sifirla() { D = { ...bos(), sifirlandi: Date.now() }; yaz(); }
// Aynı tarayıcıda iki sekme: öbür sekmenin kaydı birleştirilir; yoksa son yazan sekme öbüründe çözülen alıştırmaları silerdi.
// Burada yazılmaz (sekmeler arası döngü olmasın). Öbür sekmede sıfırlandıysa sıfırlama benimsenir.
if (typeof window !== 'undefined' && window.addEventListener) window.addEventListener('storage', e => {
  if (e.key !== ANAHTAR || !e.newValue) return;
  let v; try { v = JSON.parse(e.newValue); } catch { return; }
  if (!v || v.surum !== 1 || typeof v.dersler !== 'object' || Array.isArray(v.dersler)) return;
  const g = temizle(v);
  if ((g.sifirlandi || 0) > (D.sifirlandi || 0)) { D = { ...bos(), ...g, seviye: v.seviye ?? null, son: typeof v.son === 'string' ? v.son : null }; return; }
  birlestir(g);
});

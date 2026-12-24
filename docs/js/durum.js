// İlerleme ve tercihler bu tarayıcıda (localStorage) saklanır; sunucu yoktur.
import { DERSLER } from '../icerik/dersler.js';
const ANAHTAR = 'kesit-excel-v1';
const bos = () => ({ surum: 1, dersler: {}, rol: null, tema: null, seviye: null, son: null, taslak: {} });
// Taslak (karar 19 Aralık 2026): alıştırmaya yazılan formül ve makro yenilemede ve ders değişince kaybolmasın; alıştırma başına,
// yedeğe dahil. Kesit SQL'deki gibi boyut sınırı: dev yapıştırma bütün kaydı düşürmesin.
const TASLAK_SINIR = 20000;
const TASLAK_ANAHTAR = /^m\d+-d\d+\/[a-z]\d+$/;
export const KAYIT_YAZILAMADI = 'İlerleme bu tarayıcıya kaydedilemedi: depolama dolu ya da kapalı (gizli pencere). Kaybetmemek için İlerlemem sayfasından yedeği indir.';
let uyarildi = false, sorunlu = false;
/** Son kayıt yazılamadı mı? Uyarı, sayfa dinleyicisi kurulmadan önce yayınlandıysa app.js buradan okur (KEX-01). */
export const kayitSorunlu = () => sorunlu;
let D = oku();
function oku() { try { const v = JSON.parse(localStorage.getItem(ANAHTAR) || 'null'); return v && v.surum === 1 ? { ...bos(), ...v } : bos(); } catch { return bos(); } }
function yaz() {
  try {
    localStorage.setItem(ANAHTAR, JSON.stringify(D));
    // Kesit merkez sayfası (kesit.ysfdurak.com) kartında "x / y ders tamam" gösterir; aynı köken, yalnız iki sayı
    localStorage.setItem('kesit.ozet.excel', JSON.stringify({ bitti: Object.values(D.dersler).filter(d => d && d.t).length, toplam: DERSLER.length }));
    sorunlu = false; return true;
  } catch {   // gizli pencere ya da kota: ilerleme bu oturumda kalır; kullanıcıya bir kez söylenir (beş Kesit'te aynı ileti)
    sorunlu = true;
    if (!uyarildi && typeof window !== 'undefined' && window.dispatchEvent) { uyarildi = true; try { window.dispatchEvent(new CustomEvent('kesit-kayit-hatasi', { detail: KAYIT_YAZILAMADI })); } catch { /* eski tarayıcı */ } }
    return false;
  }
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
export const taslakAl = (dersId, alId) => { const t = (D.taslak || {})[dersId + '/' + alId]; return t && typeof t.v === 'string' ? t.v : null; };
let taslakT = null;
export function taslakYaz(dersId, alId, v) {
  const k = dersId + '/' + alId; if (!TASLAK_ANAHTAR.test(k)) return;
  D.taslak = D.taslak || {};
  if (typeof v !== 'string' || !v.trim()) delete D.taslak[k];
  else if (v.length <= TASLAK_SINIR) D.taslak[k] = { v, t: Date.now() };
  clearTimeout(taslakT); taslakT = setTimeout(yaz, 400);
}
export function disaAktar() { return JSON.stringify({ uygulama: 'Kesit Excel', tarih: new Date().toISOString(), ...D }, null, 1); }
// Yalnız beklenen alanlar alınır (yedek dosyası ve öbür sekmenin kaydı için ortak)
function temizle(v) {
  const temiz = bos();
  for (const [k, x] of Object.entries(v.dersler || {})) if (/^m\d+-d\d+$/.test(k) && x && typeof x === 'object') temiz.dersler[k] = { a: Object.fromEntries(Object.entries(x.a || {}).filter(([a, t]) => /^[a-z]\d+$/.test(a) && typeof t === 'number')), t: typeof x.t === 'number' ? x.t : null };
  temiz.rol = typeof v.rol === 'string' ? v.rol : null; temiz.tema = v.tema === 'dark' || v.tema === 'light' ? v.tema : null;
  // Seviye testinin sonucu ve son açılan ders de yedeğe dahil (KEX-04): önceden okunmuyor, yeni cihazda test baştan isteniyordu
  temiz.seviye = typeof v.seviye === 'string' && /^m\d+$/.test(v.seviye) ? v.seviye : null;
  temiz.son = typeof v.son === 'string' && /^m\d+-d\d+$/.test(v.son) ? v.son : null;
  temiz.sifirlandi = typeof v.sifirlandi === 'number' ? v.sifirlandi : 0;
  for (const [k, x] of Object.entries(v.taslak && typeof v.taslak === 'object' ? v.taslak : {})) if (TASLAK_ANAHTAR.test(k) && x && typeof x.v === 'string' && x.v.length <= TASLAK_SINIR) temiz.taslak[k] = { v: x.v, t: typeof x.t === 'number' ? x.t : 0 };
  return temiz;
}
// Birleştirme: hiçbir şey silinmez; bu cihazdaki kayıt öncelikli, yalnız eksikler eklenir (Kesit SQL, Python, Power BI ile aynı kural)
// canli: öbür sekme az önce yazdı; seviye ve son ders için onunki yenidir (yoksa bu sekme eski seviyeyi geri yazardı)
function birlestir(g, { canli = false } = {}) {
  for (const [k, x] of Object.entries(g.dersler)) {
    const d = D.dersler[k] || (D.dersler[k] = { a: {}, t: null });
    for (const [a, t] of Object.entries(x.a)) if (!d.a[a]) d.a[a] = t;
    if (!d.t && x.t) d.t = x.t;
  }
  if (!D.rol && g.rol) D.rol = g.rol; if (!D.tema && g.tema) D.tema = g.tema;
  if (g.seviye && (canli || !D.seviye)) D.seviye = g.seviye; if (g.son && (canli || !D.son)) D.son = g.son;
  // Taslak: daha yeni yazılan kazanır (iki sekmede aynı alıştırma); yalnız öbüründe olan eklenir
  D.taslak = D.taslak || {};
  for (const [k, x] of Object.entries(g.taslak || {})) if (!D.taslak[k] || (x.t || 0) > (D.taslak[k].t || 0)) D.taslak[k] = x;
  D.sifirlandi = Math.max(D.sifirlandi || 0, g.sifirlandi || 0) || undefined;
}
export function iceAl(metin) {
  const v = JSON.parse(metin);
  if (!v || v.uygulama !== 'Kesit Excel' || v.surum !== 1 || typeof v.dersler !== 'object') throw new Error('Bu dosya bir Kesit Excel yedeği değil.');
  // Eskiden yedek bu cihazdaki ilerlemenin yerine geçiyordu: eski bir yedek yeni ilerlemeyi siliyordu (ön test 18 Aralık 2026)
  birlestir(temizle(v));
  if (!yaz()) throw new Error('Yedek okundu ama bu tarayıcıya kaydedilemedi: depolama dolu ya da kapalı (gizli pencere). Sayfa yenilenince kaybolur; yer açıp yeniden yükle.');
}
export function sifirla() { D = { ...bos(), sifirlandi: Date.now() }; yaz(); }
// Aynı tarayıcıda iki sekme: öbür sekmenin kaydı birleştirilir; yoksa son yazan sekme öbüründe çözülen alıştırmaları silerdi.
// Burada yazılmaz (sekmeler arası döngü olmasın). Öbür sekmede sıfırlandıysa sıfırlama benimsenir.
if (typeof window !== 'undefined' && window.addEventListener) window.addEventListener('storage', e => {
  if (e.key !== ANAHTAR || !e.newValue) return;
  let v; try { v = JSON.parse(e.newValue); } catch { return; }
  if (!v || v.surum !== 1 || typeof v.dersler !== 'object' || Array.isArray(v.dersler)) return;
  const g = temizle(v);
  if ((g.sifirlandi || 0) > (D.sifirlandi || 0)) { D = { ...bos(), ...g }; return; }
  birlestir(g, { canli: true });
});

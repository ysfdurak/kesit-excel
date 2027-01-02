// İlerleme ve tercihler bu tarayıcıda (localStorage) saklanır; sunucu yoktur.
import { DERSLER } from '../icerik/dersler.js';
import '../kesit-kayit.js';   // beş Kesit'te ortak: kaydetme, uyarı, iki sekme, kalıcı saklama, yedek hatırlatması
import '../kesit-tekrar.js';  // beş Kesit'te ortak: 1-3-7-16-35 gün kuralı
const T = globalThis.KESIT_TEKRAR;
const ANAHTAR = 'kesit-excel-v1';
const bos = () => ({ surum: 1, dersler: {}, rol: null, tema: null, seviye: null, son: null, taslak: {}, tekrar: {} });
// Taslak (karar 19 Aralık 2026): alıştırmaya yazılan formül ve makro yenilemede ve ders değişince kaybolmasın; alıştırma başına,
// yedeğe dahil. Kesit SQL'deki gibi boyut sınırı: dev yapıştırma bütün kaydı düşürmesin.
const TASLAK_SINIR = 20000;
const TASLAK_ANAHTAR = /^m\d+-d\d+\/[a-z]\d+$/;
export const KAYIT_YAZILAMADI = globalThis.KESIT_KAYIT.YAZILAMADI;
const K = globalThis.KESIT_KAYIT.kur({ uygulama: 'excel', anahtar: ANAHTAR, uyar: m => { if (typeof window !== 'undefined' && window.dispatchEvent) window.dispatchEvent(new CustomEvent('kesit-kayit-hatasi', { detail: m })); } });
/** Çözülen alıştırmanın tekrar anahtarı: "m2-d6/a1" */
const TEKRAR_ANAHTAR = /^m\d+-d\d+\/[a-z]\d+$/;
const alistirmaVar = k => { const [ders, al] = k.split('/'); return !!DERSLER.find(d => d.id === ders)?.alistirmalar.some(a => a.id === al); };
/** Son kayıt yazılamadı mı? Uyarı, sayfa dinleyicisi kurulmadan önce yayınlandıysa app.js buradan okur (KEX-01). */
export const kayitSorunlu = () => K.sorunlu();
let D = oku(); eskiyiSirayaAl();
function oku() { try { const v = JSON.parse(localStorage.getItem(ANAHTAR) || 'null'); return v && v.surum === 1 ? { ...bos(), ...v } : bos(); } catch { return bos(); } }
function yaz() {
  // Kota dolarsa önce taslaklar bırakılır, ilerleme en son (KGH-05)
  const s = K.yaz(() => JSON.stringify(D), () => JSON.stringify({ ...D, taslak: {} }));
  if (s.tamam) try {
    // Kesit merkez sayfası (kesit.ysfdurak.com) kartında "x / y ders tamam" gösterir; aynı köken, yalnız iki sayı
    localStorage.setItem('kesit.ozet.excel', JSON.stringify({ bitti: Object.values(D.dersler).filter(d => d && d.t).length, toplam: DERSLER.length }));
  } catch { /* özet yalnız Kesit ana sayfasındaki kart içindir */ }
  return s.tamam;
}
// Tekrar eklenmeden önce çözülmüş alıştırmalar (eski kayıt, eski yedek): çözülme sırasıyla, günde on tane sıraya girer
function eskiyiSirayaAl() {
  D.tekrar = T.temizle(D.tekrar, k => TEKRAR_ANAHTAR.test(k));
  const eski = Object.entries(D.dersler || {}).flatMap(([id, x]) => Object.entries(x?.a || {}).map(([a, t]) => [id + '/' + a, t])).filter(([k]) => !D.tekrar[k] && alistirmaVar(k));
  if (eski.length) T.dagit(D.tekrar, eski.sort((a, b) => a[1] - b[1]).map(x => x[0]), 10);
}
/** Bugün gelen, sıradaki ve takipteki tekrarlar */
export const tekrarBekleyen = () => T.bekleyen(D.tekrar, alistirmaVar);
export const tekrarYaklasan = n => T.yaklasan(D.tekrar, alistirmaVar, n).map(k => ({ k, gun: D.tekrar[k].d }));
export const tekrarSayi = () => Object.keys(D.tekrar).filter(alistirmaVar).length;
export const tekrarKalici = () => Object.keys(D.tekrar).filter(k => D.tekrar[k].b >= 3 && alistirmaVar(k)).length;
/** Tekrarın ilk denemesi: doğruysa sonraki aralık, yanlışsa yarın. Kaç gün sonra geleceğini döndürür. */
export function tekrarIsaretle(k, dogru) { const g = T.isaretle(D.tekrar, k, dogru); yaz(); return g; }
export const durum = () => D;
// Anonim ölçüm bağlayıcısı (olcum-ders.js) dinler: yalnız "çözdü" ve "şu dersi bitirdi"; formül ve cevap gitmez. Kurum paketinde dinleyen yoktur.
function ilerlemeBildir(tur, ders) { try { window.dispatchEvent(new CustomEvent('kesit-ilerleme', { detail: { tur, ders } })); } catch { /* ölçüm uygulamayı durdurmaz; Node testinde window yok */ } }
export function alistirmaTamam(dersId, alId) {
  const d = D.dersler[dersId] || (D.dersler[dersId] = { a: {}, t: null });
  const ilkKez = !d.a[alId]; d.a[alId] = Date.now(); D.son = dersId; T.ilk(D.tekrar, dersId + '/' + alId); yaz(); if (ilkKez) ilerlemeBildir('alistirma');
}
export function dersTamamla(dersId) { const d = D.dersler[dersId] || (D.dersler[dersId] = { a: {}, t: null }); const ilkKez = !d.t; if (ilkKez) d.t = Date.now(); D.son = dersId; yaz(); if (ilkKez) ilerlemeBildir('ders', dersId); }
export const dersBitti = id => !!(D.dersler[id] && D.dersler[id].t);
export const alistirmaBitti = (id, a) => !!(D.dersler[id] && D.dersler[id].a[a]);
export function rolSec(r) { D.rol = r; yaz(); }
export function temaSec(t) { D.tema = t; yaz(); }
export function seviyeKaydet(s) { D.seviye = s; yaz(); }
export function sonDers(id) { D.son = id; yaz(); }
export const taslakAl = (dersId, alId) => { const t = (D.taslak || {})[dersId + '/' + alId]; return t && typeof t.v === 'string' && t.v ? t.v : null; };
let taslakT = null;
export function taslakYaz(dersId, alId, v) {
  const k = dersId + '/' + alId; if (!TASLAK_ANAHTAR.test(k)) return;
  D.taslak = D.taslak || {};
  // Silinen taslak boş ve zamanlı durur: öbür sekmenin eski taslağı geri gelmesin
  if (typeof v !== 'string' || !v.trim()) { if (D.taslak[k]) D.taslak[k] = { v: '', t: Date.now() }; }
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
  temiz.tekrar = T.temizle(v.tekrar, k => TEKRAR_ANAHTAR.test(k));
  return temiz;
}
// Birleştirme: hiçbir şey silinmez; bu cihazdaki kayıt öncelikli, yalnız eksikler eklenir (Kesit SQL, Python, Power BI ile aynı kural)
// canli: öbür sekme az önce yazdı; tema, rol, seviye ve son ders için onunki yenidir (yoksa bu sekme eskisini geri yazardı)
function birlestir(g, { canli = false } = {}) {
  for (const [k, x] of Object.entries(g.dersler)) {
    const d = D.dersler[k] || (D.dersler[k] = { a: {}, t: null });
    for (const [a, t] of Object.entries(x.a)) if (!d.a[a]) d.a[a] = t;
    if (!d.t && x.t) d.t = x.t;
  }
  if (g.rol && (canli || !D.rol)) D.rol = g.rol; if (g.tema && (canli || !D.tema)) D.tema = g.tema;
  if (g.seviye && (canli || !D.seviye)) D.seviye = g.seviye; if (g.son && (canli || !D.son)) D.son = g.son;
  // Taslak: daha yeni yazılan kazanır (iki sekmede aynı alıştırma); yalnız öbüründe olan eklenir
  D.taslak = D.taslak || {};
  for (const [k, x] of Object.entries(g.taslak || {})) if (!D.taslak[k] || (x.t || 0) > (D.taslak[k].t || 0)) D.taslak[k] = x;
  D.tekrar = T.birlestir(D.tekrar, g.tekrar);   // iki kayıtta da varsa son tekrarı daha yeni olan
  eskiyiSirayaAl();
  D.sifirlandi = Math.max(D.sifirlandi || 0, g.sifirlandi || 0) || undefined;
}
export function iceAl(metin) {
  const v = JSON.parse(metin);
  if (!v || v.uygulama !== 'Kesit Excel' || v.surum !== 1 || typeof v.dersler !== 'object') throw new Error('Bu dosya bir Kesit Excel yedeği değil.');
  // Eskiden yedek bu cihazdaki ilerlemenin yerine geçiyordu: eski bir yedek yeni ilerlemeyi siliyordu (ön test 18 Aralık 2026)
  birlestir(temizle(v));
  if (!yaz()) throw new Error('Yedek okundu ama bu tarayıcıya kaydedilemedi: depolama dolu ya da kapalı (gizli pencere). Sayfa yenilenince kaybolur; yer açıp yeniden yükle.');
}
export function yedekIndir() { K.indir('kesit-excel-ilerleme.json', disaAktar()); }
/** 30 gündür yedek alınmadıysa sayfanın üstünde hatırlatma */
export const yedekHatirlat = () => K.hatirlat({ ilerlemeVar: () => Object.keys(D.dersler).length > 0, indir: yedekIndir });
export function sifirla() { D = { ...bos(), sifirlandi: Date.now() }; yaz(); }
// Aynı tarayıcıda iki sekme: öbür sekmenin kaydı birleştirilir; yoksa son yazan sekme öbüründe çözülen alıştırmaları silerdi.
// Burada yazılmaz (sekmeler arası döngü olmasın). Öbür sekmede sıfırlandıysa sıfırlama benimsenir.
K.dinle(v => {
  if (v.surum !== 1 || typeof v.dersler !== 'object' || Array.isArray(v.dersler)) return;
  const g = temizle(v);
  if ((g.sifirlandi || 0) > (D.sifirlandi || 0)) { D = { ...bos(), ...g }; return; }
  birlestir(g, { canli: true });
  if (typeof window !== 'undefined' && window.dispatchEvent) window.dispatchEvent(new CustomEvent('kesit-tema'));
});

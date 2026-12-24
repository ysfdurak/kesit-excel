// Kesit Excel · eşik (sınır değeri) denemesi.
// "500 ve üstü" isteyen görevde ">500" yazan formül, veride tam 500 olan satır yoksa doğru görünür. Bu modül çözüm
// formülündeki karşılaştırmaları (I2>=500, ">="&P2, H2*I2>=$P$2, D2<C2*0,9) okur ve gizli kopyada bazı satırları tam eşiğe
// eşitler. Yalnız "temiz" eşikler kullanılır: ondalık gürültüsü, doğru ama başka yazılmış formülü haksız yere düşürmesin.
import { ayristir, belirtec, alanCoz, kaydir, sutunHarf } from './formul.js';
import { ISLEVLER } from './islevler.js';

const TERS = { '>=': '>', '>': '>=', '<=': '<', '<': '<=' };
const OLCUT = /^(>=|<=|>|<)(?!>)/;
// Ölçüt alan işlevler: [ilk ölçüt çiftinin yeri, tekrar eder mi]
const OLCUTLU = { COUNTIF: [0, false], SUMIF: [0, false], AVERAGEIF: [0, false], COUNTIFS: [0, true], SUMIFS: [1, true], AVERAGEIFS: [1, true], MAXIFS: [1, true], MINIFS: [1, true] };

/** Karşılaştırma işaretinde eşitliği açıp kapatan yazımlar (>= ↔ >, <= ↔ <). */
export function isaretCevir(formul) {
  let tk; const bas = formul.startsWith('=') ? 1 : 0;
  try { tk = belirtec(formul.slice(bas)); } catch { return []; }
  const yer = [];
  for (const t of tk) {
    if (t.t === 'op' && t.v in TERS) yer.push([t.bas + bas, t.v]);
    else if (t.t === 'str' && OLCUT.test(t.v)) yer.push([t.bas + bas + 1, t.v.match(OLCUT)[1]]);
  }
  const uygula = l => { let f = formul; for (const [i, v] of [...l].sort((a, b) => b[0] - a[0])) f = f.slice(0, i) + TERS[v] + f.slice(i + v.length); return f; };
  if (yer.length > 4) return [...yer.map(y => uygula([y])), uygula(yer)];
  // En çok 4 işarette bütün alt kümeler (15 deneme): önce tek işaret değişen
  return [...Array(2 ** yer.length).keys()].slice(1).map(m => yer.filter((_, i) => m >> i & 1)).sort((a, b) => a.length - b.length).map(uygula);
}

const gez = (n, f) => { if (!n || typeof n !== 'object') return; f(n); for (const k of ['a', 'b', 'f']) gez(n[k], f); (n.args || []).forEach(x => gez(x, f)); };
const degistir = (n, f) => {
  if (!n || typeof n !== 'object') return n;
  const y = f(n); if (y !== n) return y;
  const o = { ...n }; for (const k of ['a', 'b', 'f']) if (o[k] && typeof o[k] === 'object') o[k] = degistir(o[k], f);
  if (o.args) o.args = o.args.map(x => degistir(x, f)); return o;
};
const temiz = v => typeof v === 'number' && Number.isFinite(v) && Math.abs(v * 100 - Math.round(v * 100)) < 1e-9;

/** Tablonun bazı satırlarını çözümdeki eşiklere eşitler. Döner: { tablo, esikler: [{ sutun, deger }] }; eşik yoksa esikler boş. */
export function esigeEsitle(alistirma, tablolar, kitapKur, { formul = alistirma.cozum, hedef = alistirma.hedef } = {}) {
  const ad = alistirma.sayfa, t = tablolar[ad], bosSonuc = { tablo: t, esikler: [] };
  let agac; try { agac = ayristir(formul, ISLEVLER); } catch { return bosSonuc; }
  const h = alanCoz(hedef.includes(':') ? hedef : hedef + ':' + hedef), n = t.satirlar.length, nc = t.basliklar.length;
  const k = kitapKur(alistirma, tablolar);
  // Tablonun bir sütununu gösteren başvuru: aynı satırdaki hücre (I2) ya da veri aralığı (I2:I241, Satışlar[Adet])
  const sutunu = x => {
    if (x?.t === 'tref') { const c = x.s1 != null && x.s2 == null && x.ozel === 'veri' && (!x.tablo || x.tablo === ad.replace(/ /g, '_')) ? t.basliklar.findIndex(b => b.toLocaleUpperCase('tr') === String(x.s1).toLocaleUpperCase('tr')) + 1 : 0; return c || null; }
    if (x?.t !== 'ref' || x.c1 !== x.c2 || x.c1 > nc || x.tasan || x.sayfa2 || (x.sayfa && x.sayfa !== ad)) return null;
    if (x.tip === 'hucre') return !x.ar1 && hedef.includes(':') && x.r1 === h.r1 ? x.c1 : null;
    return x.tip === 'sutun' || x.r2 - x.r1 >= n / 2 ? x.c1 : null;
  };
  const icerir = (x, c) => { let v = false; gez(x, y => { if (y.t === 'ref' && y.c1 <= c && y.c2 >= c && y.c1 <= nc && (!y.sayfa || y.sayfa === ad)) v = true; if (y.t === 'tref' && sutunu(y) === c) v = true; }); return v; };
  const hesapla = x => { const v = k.formulDegerlendirAgac(ad, x); return typeof v === 'number' || typeof v === 'string' ? v : null; };
  // Bir satırın değerleriyle hesapla: sütun başvuruları o satırdaki sabitle değişir (ez: tek sütunun değerini değiştirmek için)
  const satirda = (x, s, ez = {}) => {
    let bozuk = false;
    const y = degistir(x, d => { const c = sutunu(d); if (!c) return d; const v = c in ez ? ez[c] : s[c - 1]; if (v == null) { bozuk = true; return d; } return { t: typeof v === 'number' ? 'num' : 'str', v }; });
    return bozuk ? null : hesapla(y);
  };
  const isler = [];   // { c, deger(satir) → sayı | null, anahtar }
  const ekle = (c, anahtar, deger) => { if (!isler.some(i => i.c === c && i.anahtar === anahtar)) isler.push({ c, anahtar, deger }); };
  gez(agac, x => {
    if (x.t === 'op' && x.op in TERS) for (const [s, d] of [[x.a, x.b], [x.b, x.a]]) {
      const c = sutunu(s);
      // Öbür taraf doğrudan bir hücreyse (H2<G2) değer kopyalanır: hesap yok, ondalık gürültüsü de yok (saat sütunu)
      if (c) { if (!icerir(d, c)) ekle(c, JSON.stringify(d), sat => { const v = satirda(d, sat); return temiz(v) || (sutunu(d) && typeof v === 'number') ? v : null; }); continue; }
      // H2*I2>=$P$2 gibi: soldaki son sütun, sonuç tam eşik olacak değere getirilir (doğrusal ifade)
      let son = null; gez(s, y => { son = sutunu(y) || son; }); if (!son || icerir(d, son)) continue;
      ekle(son, JSON.stringify([s, d]), sat => {
        const e = satirda(d, sat), v0 = sat[son - 1];
        // Metin sütunu (UZUNLUK(G2)>15): metin tam eşik uzunluğuna getirilir
        if (typeof v0 === 'string' && Number.isInteger(e) && e > 0 && e <= 60) { const v = v0.slice(0, e).trimEnd().padEnd(e, 'a'); return satirda(s, sat, { [son]: v }) === e ? v : null; }
        if (typeof e !== 'number' || !Number.isInteger(v0 * 100)) return null;
        const f0 = satirda(s, sat), f1 = satirda(s, sat, { [son]: v0 + 1 }); if (typeof f0 !== 'number' || typeof f1 !== 'number' || f0 === f1) return null;
        const v = Math.round((v0 + (e - f0) / (f1 - f0)) * 100) / 100;
        return v > 0 && temiz(v) && satirda(s, sat, { [son]: v }) === e ? v : null;
      });
    }
    if (x.t === 'fn' && OLCUTLU[x.ad]) {
      const [ilk, tekrar] = OLCUTLU[x.ad];
      for (let i = ilk; i + 1 < x.args.length && (tekrar || i === ilk); i += 2) {
        const c = sutunu(x.args[i]); if (!c) continue;
        // Ölçüt aşağı doldurulunca değişebilir ("<="&SERİAY(N2;0)): ilk 12 satırın eşikleri
        for (let j = 0; j < Math.min(12, hedef.includes(':') ? h.r2 - h.r1 + 1 : 1); j++) {
          const o = degistir(x.args[i + 1], y => y.t === 'ref' && y.tip === 'hucre' && !y.ar1 ? { ...y, r1: y.r1 + j, r2: y.r2 + j } : y);
          const v = hesapla(o), m = typeof v === 'string' && OLCUT.exec(v); if (!m) continue;
          const e = Number(v.slice(m[1].length).trim().replace(',', '.')); if (Number.isFinite(e) && v.length > m[1].length) ekle(c, String(e), () => e);
        }
      }
    }
  });
  if (!isler.length) return bosSonuc;
  const satirlar = t.satirlar.map(s => s.slice()), dolu = new Set(), esikler = [], sabit = alistirma.sabitSutunlar || [];
  isler.forEach(({ c, deger }) => {
    const baslik = t.basliklar[c - 1]; if (sabit.includes(baslik) || /(^| )(No|Sicil|Kod)$/i.test(baslik)) return;
    const sutun = satirlar.map(s => s[c - 1]).filter(v => v != null); if (!sutun.length || !['number', 'string'].some(tr => sutun.every(v => typeof v === tr))) return;
    const metin = typeof sutun[0] === 'string', tam = !metin && sutun.every(Number.isInteger); let kalan = Math.max(1, Math.min(24, Math.floor(sutun.length * 0.4 / isler.length))); // seyrek sütunda (Çıkış) her eşiğe satır kalsın
    // Satırlar tablonun başına yığılmaz (üçer atlanır): "İzmir ve >=500" gibi ikinci koşul da eşik satırlarında tutabilsin
    for (let x = 0; x < n && kalan; x++) {
      const i = n > 20 ? (x * 3 + Math.floor(x * 3 / n)) % n : x;
      if (dolu.has(i) || satirlar[i][c - 1] == null) continue;
      const v = deger(satirlar[i]); if (v == null || (typeof v === 'string') !== metin || (tam && !Number.isInteger(v))) continue;
      satirlar[i][c - 1] = v; dolu.add(i); kalan--;
      if (esikler.length < 3 && !esikler.some(e => e.sutun === baslik && e.deger === v)) esikler.push({ sutun: baslik, deger: v });
    }
  });
  return { tablo: { ...t, satirlar }, esikler };
}

/** Aşağı (ikiYon: sağa da) doldurulan formülde $ konumunu değiştiren yazımlar: { formul, degisen: [[eski, yeni]] }, en çok 40. */
export function dolarDenemeleri(formul, ikiYon = false) {
  let tk; const bas = formul.startsWith('=') ? 1 : 0;
  try { tk = belirtec(formul.slice(bas)).filter(t => t.t === 'ref' && t.tip !== 'sutun' && t.tip !== 'satir'); } catch { return []; }
  const yaz = (c, r, ac, ar) => (ac ? '$' : '') + sutunHarf(c) + (ar ? '$' : '') + r;
  const metin = (t, ds, dr) => yaz(t.c1, t.r1, t.ac1 !== ds, t.ar1 !== dr) + (t.tip === 'alan' ? ':' + yaz(t.c2, t.r2, (t.ac2 !== ds), (t.ar2 !== dr)) : '');
  const secenek = ikiYon ? [[0, 1], [1, 0], [1, 1]] : [[0, 1]];
  const tekler = tk.flatMap((t, i) => secenek.map(([s, r]) => ({ i, eski: metin(t, false, false), yeni: metin(t, !!s, !!r) })));
  const kume = tekler.map(x => [x]);
  for (let a = 0; a < tekler.length; a++) for (let b = a + 1; b < tekler.length; b++) if (tekler[a].i !== tekler[b].i) kume.push([tekler[a], tekler[b]]);
  if (tk.length > 2) kume.push(tekler.filter((x, j) => tekler.findIndex(y => y.i === x.i) === j && !tk[x.i].ar1));
  return kume.slice(0, 40).filter(l => l.length).map(l => {
    let f = formul; for (const x of [...l].sort((p, q) => tk[q.i].bas - tk[p.i].bas)) { const t = tk[x.i]; f = f.slice(0, t.bas + bas) + x.yeni + f.slice(t.son + bas); }
    return { formul: f, degisen: l.map(x => [x.eski, x.yeni]).filter((x, j, d) => d.findIndex(y => y[0] === x[0]) === j) };
  });
}

/** Formülün, ilk hücreden (dr, dc) uzaktaki kopyasının aynı sayfadan okuduğu tek hücreler: [{ r, c }] (yinelenmez). */
export function okunanHucreler(formul, dr, dc) {
  try { const g = []; for (const t of belirtec(kaydir(formul, dr, dc).replace(/^=/, ''))) if (t.t === 'ref' && t.tip === 'hucre' && !t.sayfa && !t.ar1 && !g.some(x => x.r === t.r1 && x.c === t.c1)) g.push({ r: t.r1, c: t.c1 }); return g; }
  catch { return []; }
}

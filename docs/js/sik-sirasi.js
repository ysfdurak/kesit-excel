// Şık sırası: içerikte doğru şık çoğunlukla ikinci sıradadır (125 sorunun 112'si). Ekranda ve kitapta sıra karıştırılır;
// sıra sorudan türer, yani aynı soru her açılışta aynı görünür. "Hiçbiri / Hepsi" gibi şıklar sonda kalır.
const SONDA = /^(Hiçbiri|Hepsi|İkisi|Yukarıdakiler)/;
export function sikSirasi(a) {
  let h = 2166136261;
  for (const c of a.id + '|' + a.soru) h = Math.imul(h ^ c.codePointAt(0), 16777619) >>> 0;
  const n = a.secenekler.map((_, i) => i), serbest = n.filter(i => !SONDA.test(a.secenekler[i]));
  for (let i = serbest.length - 1; i > 0; i--) {
    h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0; h = Math.imul(h ^ (h >>> 13), 3266489909) >>> 0;
    const j = h % (i + 1); [serbest[i], serbest[j]] = [serbest[j], serbest[i]];
  }
  return serbest.concat(n.filter(i => SONDA.test(a.secenekler[i])));
}

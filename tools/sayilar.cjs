// Projenin dışarıda yazılan sayıları (ysfdurak.com ve Kesit ana sayfası) buradan okunur: sayilar.json. Sayılar içerikten çıkar, elle yazılmaz.
//   node tools/sayilar.cjs            sayilar.json'ı yazar
//   node tools/sayilar.cjs --kontrol  dosya ya da belgedeki sayı içerikten gerideyse durur (CI)
// Anlatım: https://github.com/ysfdurak/ysfdurak.com/blob/main/docs/SAYILAR.md
const fs = require('node:fs'), path = require('node:path');
const kok = path.join(__dirname, '..'), oku = (f) => fs.readFileSync(path.join(kok, f), 'utf8');
const tr = (n) => n.toLocaleString('tr-TR'), en = (n) => n.toLocaleString('en-US');

async function say() {
  const [{ DERSLER }, { ISLEVLER }] = [await import('../docs/icerik/dersler.js'), await import('../docs/motor/islevler.js')];
  return { ders: DERSLER.length, alistirma: DERSLER.reduce((n, d) => n + d.alistirmalar.length, 0), islev: Object.keys(ISLEVLER).length };
}

// Belgede yazan hâli: sayı değişince belge de değişsin
const belge = (s) => ({ 'README.md': [`${tr(s.ders)} ders, ${tr(s.alistirma)} denetlenen alıştırma`, `${tr(s.islev)} işlev`], 'docs/js/en.js': [`${en(s.ders)} lessons`, `${en(s.alistirma)} exercises`, `${en(s.islev)} functions`] });

(async () => {
  const s = await say(), metin = JSON.stringify(s, null, 2) + '\n';
  for (const [k, n] of Object.entries(s)) if (!Number.isInteger(n) || n < 1) throw new Error(`${k}: sayılamadı (${n})`);
  if (!process.argv.includes('--kontrol')) { fs.writeFileSync(path.join(kok, 'sayilar.json'), metin); console.log(metin.trim()); return; }
  const hata = [];
  if (oku('sayilar.json') !== metin) hata.push('sayilar.json içerikten geride: node tools/sayilar.cjs');
  for (const [f, l] of Object.entries(belge(s))) for (const x of l) if (!oku(f).includes(x)) hata.push(`${f}: "${x}" yazmıyor (içerikten sayılan)`);
  if (hata.length) { console.error(hata.join('\n')); process.exit(1); }
  console.log('Sayılar içerikle aynı: ' + JSON.stringify(s));
})();

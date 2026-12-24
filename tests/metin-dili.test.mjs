// Metin dili: uygulama öğrenciyle "sen" diye konuşur (KEX-06), ipucu çözümü yazmaz (KEX-07), denetim ekranı dondurmaz.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { DERSLER } from '../docs/icerik/dersler.js';
import { SAYFALAR } from '../docs/icerik/sayfalar.js';
import { kitapKur } from '../docs/motor/denetci.js';
import { kaydir } from '../docs/motor/formul.js';

const kok = new URL('../', import.meta.url);
const DOSYALAR = [...['docs/icerik', 'docs/js', 'docs/motor'].flatMap(d => readdirSync(new URL(d + '/', kok)).filter(x => x.endsWith('.js')).map(x => d + '/' + x)), 'docs/index.html', 'mcp/server.mjs', 'mcp/ice-aktarma.mjs'];
// Emir kipinin "siz" biçimi eklerden ayırt edilemez (yazın / kitabın), bu yüzden fiiller tek tek yazılır. Yeni fiil gerekirse ekle.
const EMIR = new Set(`yazın seçin gösterin kullanın verin ekleyin getirin yapın doldurun kurun bakın görün çevirin alın deneyin taşırın
koyun basın bulun çarpın toplayın sabitleyin kaldırın birleştirin edin karşılaştırın hesaplayın tıklayın sarın sıralayın açın işaretleyin
sayın bırakın yuvarlayın bağlayın tanımlayın sınayın başlayın silin üretin çıkarın kopyalayın uygulayın çalıştırın çekin değiştirin maskeleyin
saklayın özetleyin temizleyin boşaltın başlatın kapatın deyin çözün vurgulayın geçin atın başvurun düşünün arayın güvenin yapıştırın
dönün bölün gruplayın durdurun gezin gidin karşılayın döndürün standartlaştırın düzeltin denetleyin okuyun gizleyin daraltın hatırlayın anlatın
katın boyayın etiketleyin çağırın değerlendirin kilitleyin olun bilin koruyun öğrenin indirgeyin kaydırın atlayın çalışın katlayın çizin
renklendirin şifreleyin genişletin listeleyin tutun tamamlayın belirtin sıfırlayın filtreleyin adlandırın biçimleyin yükleyin çizdirin hazırlayın kaydedin yazdırın
söyleyin geçirin uydurun ayırın ayrıştırın taşıyın sürükleyin izleyin inceleyin girin kesiştirin indirin yenileyin sorgulayın oluşturun isteyin
kontrol\\ gönderin paylaşın ölçün ilerleyin tekrarlayın planlayın yerleştirin bölüştürün açıklayın cevaplayın yanıtlayın kırpın küçültün büyütün ekletin
süzün azaltın artırın güncelleyin oynatın çıkın bekleyin unutun onarın doğrulayın yorumlayın sunun raporlayın dönüştürün kısaltın bitirin
eşleştirin kısıtlayın tıklatın normalleştirin eşitleyin yaklaştırın`.split(/\s+/));
const SIZ = new Set(['siz', 'sizin', 'sizi', 'size', 'sizde', 'sizden', 'sizinki', 'sizce']);
const DEGIL = /henüz|deniz/;   // "-nız/-niz" ile biten ama kişi eki taşımayan sözcükler
/** Metindeki "siz" kipi sözcükleri. Kod parçaları (size:, .size, EĞER'siz) sayılmaz. */
export function sizKipi(metin) {
  const cikan = [];
  for (const m of metin.matchAll(/[a-zçğıöşüâîA-ZÇĞİÖŞÜ]+/g)) {
    const k = m[0].toLocaleLowerCase('tr'), on = metin.slice(Math.max(0, m.index - 2), m.index), ar = metin.slice(m.index + m[0].length, m.index + m[0].length + 2);
    if (SIZ.has(k)) {
      if (/[a-zçğıöşüA-ZÇĞİÖŞÜ]['’]$/.test(on) || on.endsWith('.') || on.endsWith('-') || /^ ?[:=<>)!;,.]/.test(ar) && (k === 'size' || k === 'sizin')) continue;
      if (/stack size/.test(metin.slice(m.index - 6, m.index + 4))) continue;
      cikan.push(m[0]);
    } else if (EMIR.has(k) || /[a-zçğıöşü]m[ae]y[ıi]n$/.test(k)) cikan.push(m[0]);
    else if (/[aeıiuü]?n[ıiuü]z(?:[ıiuü]n?|[ae]|[dl][ae]|d[ae]n)?$/.test(k) && /[ıiuüae]n[ıiuü]z/.test(k) && !DEGIL.test(k)) cikan.push(m[0]);
  }
  return cikan;
}

test('denetim kendisi: siz kipini bulur, benzeyen sözcüğe takılmaz', () => {
  assert.deepEqual(sizKipi("Formülü yazın, sonucunuz çıkar; isterseniz size gösterelim. Silmeyin."), ['yazın', 'sonucunuz', 'isterseniz', 'size', 'Silmeyin']);
  assert.deepEqual(sizKipi("Kitabın yalnız bir satırı henüz dolu; Deniz Hanım EĞER'siz yazdı. { size: 4 } a.size temiz satırın"), []);
});
test('uygulama ve MCP metinleri "sen" diye konuşur', () => {
  const bulgu = DOSYALAR.flatMap(f => readFileSync(new URL(f, kok), 'utf8').split('\n').flatMap((s, i) => sizKipi(s).map(w => `${f}:${i + 1} ${w}`)));
  assert.equal(bulgu.length, 0, `${bulgu.length} sözcük "siz" kipinde: ${bulgu.slice(0, 15).join(' · ')}`);
});

const sade = s => String(s).replace(/^=/, '').replace(/[\s`*]/g, '').toLocaleUpperCase('tr');
const formuller = c => typeof c === 'string' ? [c] : c && typeof c === 'object' ? Object.entries(c).flatMap(([k, v]) => typeof v === 'object' ? formuller(v) : /formul|kod/i.test(k) ? [String(v)] : []) : [];
test('hiçbir ipucu çözümün kendisini yazmaz', () => {
  let bakilan = 0; const bulgu = [];
  for (const d of DERSLER) for (const a of d.alistirmalar || []) for (const c of formuller(a.cozum).map(sade).filter(c => c.length >= 4)) {
    bakilan++; if ((a.ipuclari || []).some(i => sade(i).includes(c))) bulgu.push(`${d.id}/${a.id}`);
  }
  assert.ok(bakilan > 400, `yalnız ${bakilan} çözüme bakıldı`);
  assert.deepEqual([...new Set(bulgu)], []);
});

// m9-d7/a4 denetimi 1,6 sn sürüyordu: her boş hücre okunurken sayfanın bütün hücreleri yeniden taranıyordu.
// Süre makineye göre değişir; bu yüzden tarama sayısı ölçülür.
test('boş hücre okumak sayfayı baştan taramaz', () => {
  const a = DERSLER.find(d => d.id === 'm9-d7').alistirmalar.find(x => x.id === 'a4'), k = kitapKur(a, SAYFALAR);
  for (let i = 0; i < 240; i++) k.yaz(a.sayfa, { r: 2 + i, c: 13 }, kaydir(a.cozum, i, 0));
  const h = k.sayfa(a.sayfa).h, asil = h[Symbol.iterator].bind(h); let tarama = 0;
  h[Symbol.iterator] = () => { tarama++; return asil(); };
  k.hesapla();
  assert.ok(k.hucre(a.sayfa, 2, 13), 'formül hesaplandı');
  assert.ok(tarama <= 3, `sayfa ${tarama} kez baştan tarandı`);
});

// Ön test (18 Aralık 2026): kendini durmadan çağıran yordam tarayıcının İngilizce "Maximum call stack size exceeded"
// iletisini gösteriyordu (CI'daki Node'da yığın taşması iletiyi düzeltmeye çalışan düzenli ifadeyi de bozuyordu); artık yordam
// çağrı derinliği 300'de Excel'in karşılığı çalışma zamanı hatası 28 (Yığın alanı yetersiz) verilir. (On Error Resume Next varken VBA'da da
// hata üst çerçevede yakalanıp makro biter; o durum değiştirilmedi.)
import test from 'node:test';
import assert from 'node:assert/strict';
import { makroCalistir } from '../docs/motor/vba.js';
import { Kitap } from '../docs/motor/kitap.js';

for (const [ad, kod] of [
  ['düz özyineleme', 'Sub Makro()\n  Makro\nEnd Sub'],
]) {
  test('VBA yığın taşması Türkçe ve anlaşılır: ' + ad, () => {
    const k = new Kitap(); k.sayfa('Sayfa1');
    const r = makroCalistir(kod, k, { sayfa: 'Sayfa1' });
    assert.equal(r.tamam, false, 'sonsuz özyineleme başarıyla bitmiş görünmemeli');
    assert.match(r.hata.mesaj, /Yığın alanı yetersiz/);
    assert.doesNotMatch(r.hata.mesaj, /call stack/i);
  });
}

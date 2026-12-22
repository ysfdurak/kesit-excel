import test from 'node:test';
import assert from 'node:assert/strict';
import { sikSirasi } from '../docs/js/sik-sirasi.js';
import { DERSLER } from '../docs/icerik/dersler.js';
test('doğru şık ekranda hep aynı yerde durmaz', () => {
  const yer = {}; let n = 0;
  for (const d of DERSLER) for (const a of d.alistirmalar) if (a.tur === 'secmeli') {
    const s = sikSirasi(a); n++;
    assert.deepEqual([...s].sort((x, y) => x - y), a.secenekler.map((_, i) => i));
    assert.deepEqual(s, sikSirasi(a));
    yer[s.indexOf(a.dogru)] = (yer[s.indexOf(a.dogru)] || 0) + 1;
  }
  console.log(n, yer);
  assert.ok(n > 100 && Math.max(...Object.values(yer)) / n < 0.4, JSON.stringify(yer));
});

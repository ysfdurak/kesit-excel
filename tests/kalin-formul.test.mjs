import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
// Kalın yazılan formülün içindeki çarpı (**=H2*I2**) kalınlığı bozuyordu: ekranda çıplak ** görünüyor, aradaki metin kalın oluyordu.
test('kalın yazıda tek yıldız formülün parçasıdır', () => {
  const re = new RegExp(readFileSync(new URL('../docs/js/yardim.js', import.meta.url), 'utf8').match(/const re = \/(.*?)\/g;/)[1], 'g');
  const kalin = t => [...t.matchAll(re)].map(m => m[2]).filter(Boolean);
  assert.deepEqual(kalin("M2'deki **=H2*I2** M3'e inince **=H3*I3** olur"), ['=H2*I2', '=H3*I3']);
  assert.deepEqual(kalin('**a** ve 2 * 3 ve **b**'), ['a', 'b']);
});

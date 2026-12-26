import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {inflateSync} from 'node:zlib';
import {unpack} from '../skier-data.js';
import {originalLevels} from '../tools/pack-skier.mjs';

test('both skier levels decompress to the original vertices, weights and triangles', () => {
  const originals = originalLevels();
  let size = 0;
  for (const [i, level] of ['near', 'far'].entries()) {
    const compressed = readFileSync(new URL('../data/skier-' + level + '.bin', import.meta.url));
    const bytes = new Uint8Array(inflateSync(compressed));
    const mesh = unpack(bytes);
    assert.ok(originals[i].equals(mesh), 'repack the ' + level + ' skier after changing it');
    if (level === 'far') assert.ok(compressed.length < 600000);
    size += compressed.length;
  }
  assert.ok(size < 3000000);
});

// Optional. Run "node tools/pack-skier.mjs" after changing data/skier.png.
// This is a container for vertex tables, not a texture. Keep the original
// for older pages, fallback and checking both levels byte for byte.
import {readFileSync, writeFileSync} from 'node:fs';
import {deflateSync, inflateSync} from 'node:zlib';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';

const data = new URL('../data/', import.meta.url);
export function originalLevels() {
  const file = readFileSync(new URL('skier.png', data));
  const width = file.readUInt32BE(16);
  const chunks = [];
  for (let p = 8; p < file.length;) {
    const size = file.readUInt32BE(p);
    if (file.toString('ascii', p + 4, p + 8) === 'IDAT') chunks.push(file.subarray(p + 8, p + 8 + size));
    p += size + 12;
  }
  const rows = inflateSync(Buffer.concat(chunks));
  for (let p = 0, dest = 0; p < rows.length; p += width + 1, dest += width) {
    if (rows[p] !== 0) throw new Error('Expected unfiltered rows');
    rows.copyWithin(dest, p + 1, p + 1 + width);
  }
  const mesh = rows.subarray(4, 4 + rows.readUInt32LE(0));
  const split = 8 + mesh.readUInt32LE(0) * 17 + mesh.readUInt32LE(4) * 12;
  return [mesh.subarray(0, split), mesh.subarray(split)];
}

function pack(mesh) {
  const points = mesh.readUInt32LE(0);
  const corners = mesh.readUInt32LE(4) * 3;
  const out = Buffer.from(mesh);
  // Position and normal deltas. Zigzag folds both signs into small values.
  let offset = 8;
  for (const width of [2, 1]) {
    const shift = 32 - width * 8;
    for (let axis = 0; axis < 3; axis++) {
      let last = 0;
      for (let i = 0; i < points; i++) {
        const v = mesh.readIntLE(offset + (3 * i + axis) * width, width);
        const step = (v - last) << shift >> shift;
        last = v;
        const d = (step << 1) ^ (step >> 31);
        const low = offset + width * axis * points + i;
        out[low] = d;
        if (width === 2) out[low + points] = d >>> 8;
      }
    }
    offset += 3 * points * width;
  }
  const seen = new Uint32Array(points);
  const index = 8 + points * 17;
  for (let i = 0; i < corners; i++) {
    const id = mesh.readUInt32LE(index + i * 4);
    const key = seen[id] ? i - seen[id] : corners + id;
    seen[id] = i + 1;
    for (let plane = 0; plane < 4; plane++) out[index + corners * plane + i] = key >>> (plane * 8);
  }
  return deflateSync(out, {level: 9});
}

if (resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [near, far] = originalLevels();
  writeFileSync(new URL('skier-near.bin', data), pack(near));
  writeFileSync(new URL('skier-far.bin', data), pack(far));
}

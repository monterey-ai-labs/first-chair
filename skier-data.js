// Restore one level of skier.png. Phones only use the second, smaller level.
// The byte layout here is exactly what skier.build reads (tools/pack-skier.mjs).
export function unpack(bytes) {
  const src = new DataView(bytes.buffer, bytes.byteOffset, bytes.length);
  const points = src.getUint32(0, true);
  const corners = src.getUint32(4, true) * 3;
  const index = 8 + points * 17;
  if (index + corners * 4 !== bytes.length) throw new Error('Incomplete skier mesh');

  const mesh = bytes.slice();
  const dst = new DataView(mesh.buffer);
  let offset = 8;
  // Store each axis separately as steps from the previous vertex, with
  // the low bytes together. Assigning back to 8 or 16 bits undoes wrapping.
  for (const width of [2, 1]) {
    for (let axis = 0; axis < 3; axis++) {
      let value = 0;
      for (let i = 0; i < points; i++) {
        const low = offset + (width * axis * points) + i;
        const d = width === 2 ? bytes[low] + 256 * bytes[low + points] : bytes[low];
        value += (d >>> 1) ^ -(d & 1);
        const p = offset + (3 * i + axis) * width;
        if (width === 2) dst.setInt16(p, value, true);
        else dst.setInt8(p, value);
      }
    }
    offset += 3 * points * width;
  }

  // Adjacent triangles often share a vertex. Small numbers point back
  // to the previous use. Larger numbers introduce a new vertex.
  for (let i = 0; i < corners; i++) {
    let key = 0;
    for (let plane = 3; plane >= 0; plane--) {
      key = key * 256 + bytes[index + corners * plane + i];
    }
    if (key >= i && key < corners) throw new Error('Invalid skier reference');
    const id = key >= corners ? key - corners : dst.getUint32(index + (i - 1 - key) * 4, true);
    if (id >= points) throw new Error('Invalid skier vertex');
    dst.setUint32(index + i * 4, id, true);
  }
  return mesh;
}

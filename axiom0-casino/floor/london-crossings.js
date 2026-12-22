// Bounds of the existing simplified deck meshes, in local metres.
// These are gameplay clearances, not surveyed road alignments.
export function deckBounds(b, length) {
  const half = b.foot ? 3 : 11;
  const x = b.along === 'x' ? length / 2 : half, z = b.along === 'z' ? length / 2 : half;
  return { minX: b.p.x-x, maxX: b.p.x+x, minZ: b.p.z-z, maxZ: b.p.z+z, name:b.name };
}

// Subtract only the actual crossing from a river wall. Preserve the bank
// on each side, including when the river runs diagonally below the bridge.
export function clearDecks(wall, decks) {
  let pieces = [wall];
  for (const d of decks) {
    pieces = pieces.flatMap(w => {
      const x0 = Math.max(d.minX, w.minX), x1 = Math.min(d.maxX, w.maxX);
      const z0 = Math.max(d.minZ, w.minZ), z1 = Math.min(d.maxZ, w.maxZ);
      if (x0 >= x1 || z0 >= z1) return [w];
      return [
        { ...w, maxX:x0 }, { ...w, minX:x1 },
        { ...w, minX:x0, maxX:x1, maxZ:z0 },
        { ...w, minX:x0, maxX:x1, minZ:z1 }
      ].filter(p => p.minX < p.maxX && p.minZ < p.maxZ);
    });
  }
  return pieces;
}

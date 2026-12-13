// Map positions are in metres. SVG and tile pixels never enter pin storage.
export function makeProjection({ bounds, rotation, floors, ground }) {
  const [minX, maxX, minZ, maxZ] = bounds;
  const width = rotation === 180 ? maxX - minX : maxZ - minZ;
  const height = rotation === 180 ? maxZ - minZ : maxX - minX;
  function project({ x, z }) {
    if (rotation === 90) return { u: maxZ - z, v: maxX - x };
    if (rotation === 270) return { u: z - minZ, v: x - minX };
    return { u: maxX - x, v: z - minZ };
  }
  function unproject({ u, v }) {
    if (rotation === 90) return { x: maxX - v, z: maxZ - u };
    if (rotation === 270) return { x: minX + v, z: minZ + u };
    return { x: maxX - u, z: minZ + v };
  }
  function containsPosition({ x, z }) {
    return x >= minX && x <= maxX && z >= minZ && z <= maxZ;
  }
  function floorAt({ x, y, z }) {
    // A basement or elevated room can overlap another floor's global height band.
    const inside = ([[a, b], [c, d]]) => x >= Math.min(a, c) && x <= Math.max(a, c)
      && z >= Math.min(b, d) && z <= Math.max(b, d);
    let fallback = ground;
    for (let index = floors.length - 1; index >= 0; index--) {
      for (const extent of floors[index].extents || []) {
        if (y < extent.height[0] || y >= extent.height[1]) continue;
        if (extent.bounds?.some(inside)) return index;
        if (!extent.bounds && fallback === ground) fallback = index;
      }
    }
    return fallback;
  }
  return { width, height, project, unproject, containsPosition, floorAt };
}

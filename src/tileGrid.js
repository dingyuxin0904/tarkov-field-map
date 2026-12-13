// Convert the visible rectangle to the provider's tile grid. The URLs contain
// only public map, level and tile indices. Never send filenames or pin data.
export function visibleTiles(map, layer, view) {
  const { u, v, w, h, scale } = view;
  if (w <= 1 || h <= 1) return [];
  const [sx, tx, sy, ty] = map.tileTransform;
  const [minX, maxX, minZ] = map.bounds;
  const left = tx + sx * (map.rotation === 270 ? minZ : -maxX);
  const top = ty + sy * (map.rotation === 270 ? minX : minZ);
  const zoom = Math.max(map.minZoom, Math.min(map.maxZoom, Math.round(Math.log2(scale / sx))));
  const span = map.tileSize / 2 ** zoom;
  const width = span / sx, height = span / sy;
  const column = pos => (pos * sx + left) / span;
  const row = pos => (pos * sy + top) / span;
  const startX = Math.max(0, Math.floor(column(u - w / (2 * scale))));
  const startY = Math.max(0, Math.floor(row(v - h / (2 * scale))));
  const endX = Math.min(2 ** zoom, Math.ceil(column(u + w / (2 * scale))));
  const endY = Math.min(2 ** zoom, Math.ceil(row(v + h / (2 * scale))));
  const result = [];
  for (let x = startX; x < endX; x++) {
    for (let y = startY; y < endY; y++) {
      result.push({
        href: "https://assets.tarkov.dev/maps/" + layer + "/" + zoom + "/" + x + "/" + y + ".png",
        x: x * width - left / sx, y: y * height - top / sy, width, height,
      });
    }
  }
  const distance = tile => (tile.x + width / 2 - u) ** 2 + (tile.y + height / 2 - v) ** 2;
  return result.sort((a, b) => distance(a) - distance(b));
}

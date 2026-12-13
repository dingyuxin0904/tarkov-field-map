import { surfaces } from "./factorySurfaces.js";

const iron = 0x364549, galvanized = 0x9faeaa, brass = 0xe3aa50, oxide = 0xb96136;
const turn = Math.PI * 2;

function guard(kit, x, z, r, base) {
  const { rod, box, detail } = kit;
  // Leave a break in the handrail at the head of the access ladder.
  const gap = 0.61 / r;
  const steps = 18;
  for (let i = 0; i <= steps; i++) {
    const arc = gap + (turn - 2 * gap) * i / steps;
    const a = x + r * Math.sin(arc), b = z + r * Math.cos(arc);
    if (i % 2 === 0) {
      box(a, b, 0.09, 0.09, base, 1.06, brass);
      detail(() => box(a, b, 0.19, 0.19, base, 0.16, iron));
    }
    if (i === 0) continue;
    const last = arc - (turn - 2 * gap) / steps;
    const rail = (y, radius) => rod(a, y, b, x + r * Math.sin(last), y, z + r * Math.cos(last),
      radius, brass, surfaces.plain, true);
    rail(base + 1.04, 0.06);
    detail(() => rail(base + 0.52, 0.042));
  }
}

function ladder(kit, x, z, h) {
  const { box, detail, rod } = kit;
  for (const sign of [-1, 1]) {
    box(x + sign * 0.42, z, 0.082, 0.13, 0.36, h + 0.96, brass);
    for (let y = 1; y < h; y += 2.1) box(x + sign * 0.42, z - 0.16, 0.1, 0.44, y, 0.11, iron);
  }
  for (let y = 0.46; y < h + 0.4; y += 0.39) box(x, z, 0.8, 0.095, y, 0.065, galvanized);
  detail(() => {
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 6, b = (i + 1) * Math.PI / 6;
      const px = x + Math.cos(a) * 0.58, pz = z + Math.sin(a) * 0.75;
      if (i % 2) box(px, pz, 0.055, 0.055, 2.4, h - 2.1, galvanized);
      for (let y = 2.4; y <= h + 0.4; y += 1.55) {
        rod(px, y, pz, x + Math.cos(b) * 0.58, y, z + Math.sin(b) * 0.75, 0.047, brass, surfaces.plain, true);
      }
    }
  });
}

function tank(kit, x, z, radius, h, index) {
  const { box, tube, rod, detail } = kit;
  const steel = surfaces.metal;
  tube(x, z, radius + 0.35, 0, 0.52, 0x4b5150, steel);
  tube(x, z, radius + 0.2, 0.52, 0.16, iron);
  tube(x, z, radius, 0.68, h - 0.68, 0xffffff, surfaces.tanks[index]);
  for (const y of [0.77, h * 0.36, h - 0.24]) {
    tube(x, z, radius + 0.09, y, 0.13, iron, steel);
    detail(() => tube(x, z, radius + 0.1, y + 0.13, 0.044, galvanized));
  }
  tube(x, z, radius + 0.14, h, 0.16, iron);
  tube(x, z, radius + 0.12, h + 0.16, 0.1, galvanized, steel);
  tube(x, z, radius - 0.08, h + 0.26, 0.08, 0xffffff, surfaces.roof);
  const deck = h + 0.34;
  const hatch = radius * 0.29;
  tube(x, z, hatch + 0.14, deck, 0.09, iron);
  tube(x, z, hatch, deck + 0.09, 0.26, 0x9c7960, steel);
  tube(x, z, hatch + 0.08, deck + 0.35, 0.1, iron);
  tube(x, z, hatch - 0.09, deck + 0.45, 0.08, galvanized, steel);
  guard(kit, x, z, radius - 0.14, deck);
  ladder(kit, x, z + radius + 0.27, deck);

  const px = x - radius * 0.66, pz = z - radius * 0.19;
  tube(px, pz, 0.37, deck, 0.12, iron);
  tube(px, pz, 0.23, deck + 0.12, 0.78, galvanized, steel);
  tube(px, pz, 0.39, deck + 0.9, 0.12, iron);
  tube(px, pz, 0.35, deck + 1.02, 0.06, galvanized);
  // Exterior feed and return run down to a flanged connection above the plinth.
  for (const offset of [-0.19, 0.19]) {
    const a = x + radius * 0.54 + offset, b = z - radius * 0.84;
    const lineZ = b - 0.57, y = deck + 0.61;
    const paint = offset < 0 ? oxide : galvanized;
    tube(a, lineZ, 0.125, 1.34, y - 1.59, paint, steel);
    rod(a, 1.34, lineZ - 0.03, a, 1.34, b + 0.28, 0.145, paint);
    rod(a, y - 0.29, lineZ, a, y, lineZ + 0.29, 0.135, paint);
    rod(a, y, lineZ + 0.24, a, y, b + 1.14, 0.13, paint);
    tube(a, b + 1.11, 0.14, deck, 0.63, paint);
    detail(() => {
      tube(a, b + 1.11, 0.184, deck, 0.1, iron);
      rod(a, y, b + 0.77, a, y, b + 0.91, 0.17, iron);
    });
    for (const height of [1.62, h / 2, h - 0.7]) tube(a, lineZ, 0.18, height, 0.11, iron);
  }
  detail(() => {
    for (let i = 0; i < 16; i++) {
      const angle = turn * i / 16, dx = Math.sin(angle), dz = Math.cos(angle);
      tube(x + hatch * dx, z + hatch * dz, 0.058, deck + 0.45, 0.065, galvanized);
      box(x + (radius + 0.07) * dx, z + (radius + 0.07) * dz, 0.17, 0.24, 0.51, 0.56, iron, angle);
    }
    box(x, z, 0.69, 0.09, deck + 0.68, 0.075, iron);
    for (const dx of [-0.29, 0.29]) box(x + dx, z, 0.08, 0.09, deck + 0.52, 0.17, iron);
    // Inspection port below the vessel number.
    const port = (start, end, r, paint) => rod(x + start * 0.8, 1.89, z + start * 0.6,
      x + end * 0.8, 1.89, z + end * 0.6, r, paint);
    port(radius - 0.14, radius + 0.22, 0.45, iron);
    port(radius + 0.22, radius + 0.31, 0.5, galvanized);
    port(radius + 0.31, radius + 0.38, 0.35, 0x233034);
    for (let i = 0; i < 8; i++) {
      const angle = turn * i / 8;
      const cx = x + (radius + 0.31) * 0.8 + Math.cos(angle) * 0.25;
      const cz = z + (radius + 0.31) * 0.6 - Math.cos(angle) * 0.34;
      const cy = 1.89 + Math.sin(angle) * 0.42;
      rod(cx, cy, cz, cx + 0.045, cy, cz + 0.034, 0.048, iron);
    }
  });
}

export function furnishSilos(kit) {
  const { pipe, rod, tube } = kit;
  for (const [row, z] of [59.4, 70.4, 81.1].entries()) {
    tank(kit, 50.96, z, 3.48, 9.5, row * 2);
    tank(kit, 61.2, z, 2.84, 7.5, row * 2 + 1);
    for (const [y, r, color] of [[6.28, 0.33, oxide], [5.48, 0.16, galvanized]]) {
      pipe(54.33, z, 58.45, z, y, r, color);
      for (const x of [54.52, 58.29]) rod(x - 0.1, y, z, x + 0.1, y, z, r * 1.48, iron);
    }
  }
  for (const [column, x] of [56.7, 65.46].entries()) {
    for (const [row, z] of [18, 24.5].entries()) {
      tank(kit, x, z, 2.65, 11.4, 6 + column * 2 + row);
      tube(x, z, 0.32, 12.21, 1.12, oxide, surfaces.metal);
      tube(x, z, 0.45, 12.5, 0.14, iron);
    }
    pipe(x, 18, x, 24.5, 13.26, 0.32, oxide);
  }
}

import { surfaces } from "./factorySurfaces.js";
import { condenser, medicalTent } from "./equipment.js";
import { createBatch } from "./industrialGeometry.js";
import { furnishSilos } from "./siloHall.js";

const iron = 0x35434a, safety = 0xe0a442, alloy = 0x94a3a1;
const { metal, stripe, plate, tread, cargo } = surfaces;

export function createKit() {
  const batch = createBatch();
  const { box, line, rod, detail } = batch;

  function pipe(x, z, endX, endZ, y, r, paint) {
    const length = Math.hypot(endX - x, endZ - z);
    if (length < 0.005) return;
    const dx = (endX - x) / length, dz = (endZ - z) / length;
    function span(start, end, radius, color, surface) {
      rod(x + start * dx, y, z + start * dz, x + end * dx, y, z + end * dz, radius, color, surface);
    }
    span(0, length, r, paint, metal);
    for (let n = 0.56; n < length - 0.24; n += 5.2) {
      span(n - 0.12, n + 0.12, r * 1.23, iron);
      detail(() => {
        for (const a of [n - 0.14, n + 0.08]) span(a, a + 0.065, r * 1.27, alloy);
        span(n + 0.24, n + 0.4, r * 1.019, safety);
      });
    }
    if (length > 12) {
      for (const n of [0, length]) span(n - 0.06, n + 0.06, r * 1.2, iron);
    }
  }

  function wall(x, z, endX, endZ, h, exterior = false) {
    const thickness = exterior ? 0.68 : 0.42;
    const length = Math.hypot(endX - x, endZ - z);
    if (length < 0.02) return;
    const dx = (endX - x) / length, dz = (endZ - z) / length;
    const panels = Math.ceil(length / 6);
    for (let i = 0; i < panels; i++) {
      const a = i * length / panels, b = (i + 1) * length / panels;
      line(x + a * dx, z + a * dz, x + b * dx, z + b * dz, 0, h, thickness,
        exterior ? 0xadbac0 : 0xe2e0d6, surfaces.wall);
      if (length < 4) continue;
      const px = x + a * dx, pz = z + a * dz;
      box(px, pz, thickness + 0.29, thickness + 0.29, 0, h + 0.19, 0x53626a, 0, metal);
      box(px, pz, thickness + 0.32, thickness + 0.32, h + 0.19, 0.13, alloy);
      detail(() => {
        box(px, pz, thickness + 0.33, thickness + 0.33, 0, 0.49, iron);
        if (exterior) box(px, pz, thickness + 0.31, thickness + 0.31, 0.58, 0.31, safety, 0, metal);
      });
    }
    line(x, z, endX, endZ, h, 0.16, thickness + 0.14, 0xb1b6b0, metal);
    line(x, z, endX, endZ, 0, 0.45, thickness + 0.09, iron);
  }

  function railing(x, z, endX, endZ, y) {
    const count = Math.ceil(Math.hypot(endX - x, endZ - z) / 2.4);
    if (!count) return;
    for (let i = 0; i <= count; i++) {
      box(x + (endX - x) * i / count, z + (endZ - z) * i / count, 0.105, 0.105, y, 1.18, safety);
    }
    line(x, z, endX, endZ, y, 0.16, 0.1, iron);
    for (const dy of [0.57, 1.12]) line(x, z, endX, endZ, y + dy, 0.1, 0.1, safety);
  }

  function stairs(x, z, w, d) {
    const length = Math.max(w, d), across = Math.min(w, d);
    const steps = Math.max(4, Math.ceil(length * 2));
    const yaw = w > d ? 0 : -Math.PI / 2;
    const dx = Math.cos(yaw), dz = -Math.sin(yaw);
    const rise = Math.min(2.25, length * 0.65);
    for (let j = 0; j < steps; j++) {
      const offset = ((j + 0.5) / steps - 0.5) * length;
      const y = rise * (j + 1) / steps;
      box(x + dx * offset, z + dz * offset, length / steps, across, y - 0.12, 0.12, 0xefefef, yaw, tread);
      detail(() => {
        const front = offset - length / steps * 0.45;
        box(x + dx * front, z + dz * front, 0.078, across, y - 0.1, 0.115, safety, yaw);
      });
    }
    for (const side of [-1, 1]) {
      const a = x - side * dz * (across / 2 - 0.06), b = z + side * dx * (across / 2 - 0.06);
      const slope = Math.atan2(rise, length);
      for (const [y, h, color] of [[-0.09, 0.24, iron], [1.07, 0.09, safety]]) {
        box(a, b, Math.hypot(length, rise), 0.12, rise / 2 + y - h / 2, h, color, yaw, metal, slope);
      }
      box(a + dx * length * 0.46, b + dz * length * 0.46, 0.17, 0.17, 0, rise * 0.96, iron);
      for (const t of [0.02, 0.5, 0.98]) {
        box(a + dx * length * (t - 0.5), b + dz * length * (t - 0.5), 0.09, 0.09, rise * t, 1.09, safety);
      }
    }
  }

  function catwalk(a, b, level) {
    const length = a.distanceTo(b);
    const dx = (b.x - a.x) / length, dz = (b.y - a.y) / length;
    line(a.x, a.y, b.x, b.y, -0.67, 0.15, 0.34, 0x956136, metal);
    line(a.x, a.y, b.x, b.y, -0.24, 0.14, 0.31, iron);
    const spans = Math.ceil(length / 7);
    for (let i = 0; i < spans; i++) {
      const x = a.x + dx * i * length / spans, z = a.y + dz * i * length / spans;
      box(x, z, 0.36, 0.36, -level * 3.25, level * 3.25, 0x677579, 0, metal);
      box(x, z, 0.56, 0.56, -1.02, 0.37, iron);
      detail(() => {
        rod(x, -2.66, z, x + dx * 1.85, -0.63, z + dz * 1.85, 0.1, alloy);
        if (i) rod(x, -2.66, z, x - dx * 1.85, -0.63, z - dz * 1.85, 0.1, alloy);
      });
    }
  }

  return { ...batch, pipe, wall, railing, stairs, catwalk };
}

function container(kit, x, z, w, d, y, paint) {
  const { box, detail } = kit;
  const length = Math.max(w, d), width = Math.min(w, d), h = 2.85;
  const yaw = w > d ? 0 : -Math.PI / 2;
  function panel(a, b, u, v, base, height, color, surface) {
    box(x + (w > d ? a : -b), z + (w > d ? b : a), u, v, y + base, height, color, yaw, surface);
  }
  panel(0, 0, length, width, 0.04, h, paint, cargo);
  for (const side of [-1, 1]) {
    for (const zEdge of [0, h]) panel(0, width * side / 2, length, 0.16, zEdge, 0.16, paint, metal);
    for (const end of [-1, 1]) {
      panel(length * end / 2, width * side / 2, 0.19, 0.2, 0, h + 0.19, iron);
      const door = length * end / 2;
      panel(door, width * side / 4, 0.16, width / 2 - 0.12, 0.09, h - 0.15, paint, metal);
      detail(() => {
        for (const sign of [-1, 1]) {
          const lock = width * side / 4 + sign * 0.38;
          panel(door + end * 0.13, lock, 0.09, 0.075, 0.16, h - 0.28, alloy);
          panel(door + end * 0.16, lock, 0.1, 0.23, 1.04, 0.09, iron);
        }
        panel(door + end * 0.1, side * width * 0.25, 0.08, width * 0.41, 2.38, 0.29, 0xffffff, stripe);
      });
    }
    panel(length * 0.28, side * width * 0.5, 2.45, 0.13, 1.61, 0.81, 0xffffff, plate);
  }
  panel(length * 0.28, 0, 2.58, 0.83, h + 0.05, 0.025, 0xffffff, plate);
}

// Indicative heights and details give the floor plan depth without covering its routes.
export function furnishFactory(kit) {
  const { box, pipe, wall, railing, detail, rod } = kit;
  const blue = 0x457890, rust = 0xa85842, steel = 0x76858a;
  furnishSilos(kit);
  for (const [x, z, w, d, y, color] of [
    [6.3, 106.8, 3.3, 8, 0, blue], [23.5, 93, 10.8, 3.3, 0, rust],
    [23.3, 93, 10.8, 3.3, 3.05, 0x42657c], [19, 101, 10.8, 3.2, 0, 0x597573],
    [19, 106.1, 10, 3.1, 0, blue], [19.4, 109.8, 10, 3, 0, rust],
    [19.05, 109.8, 9.5, 3, 3.05, blue], [29, 100.1, 3.2, 10.2, 0, 0x916948],
    [101.3, 5.85, 6.4, 3.2, 0, rust], [106.4, 15.3, 9.5, 3.2, 0, blue],
    [9.4, 46.1, 9.4, 3.4, 0, 0x607879], [9.4, 50.4, 9.4, 3.4, 0, 0x986348],
    [112, 79.8, 3.3, 10.8, 0, blue], [116, 79.8, 3.3, 10.8, 0, rust],
    [35, 11.8, 10, 3, 0, blue], [35, 15.6, 10, 3, 0, 0x617066],
  ]) container(kit, x, z, w, d, y, color);

  // Office block with an open top and a glazed upper facade.
  for (const x of [23, 33]) {
    wall(x, 40.3, x, 68.9, 7.8);
    for (let z = 41; z < 68; z += 3.2) {
      for (const y of [2, 5.5]) {
        box(x, z + 1.3, 0.54, 2.5, y, 1.66, 0x425962, 0, metal);
        detail(() => {
          box(x, z + 1.3, 0.62, 2.52, y + 1.12, 0.08, iron);
          for (const offset of [0.08, 2.52]) box(x, z + offset, 0.6, 0.08, y, 1.71, iron);
        });
        box(x, z + 1.3, 0.59, 2.59, y, 0.14, 0xc6c6ae);
        box(x, z + 1.3, 0.61, 0.1, y, 1.65, 0x758c90);
      }
    }
  }
  for (const z of [40.3, 47, 55, 63, 69]) wall(23, z, 33, z, 5.6);
  for (let i = 0; i < 5; i++) box(34.55, 43 + i * 5.8, 5.8, 3, 3.52, 0.35, 0xffffff, Math.PI / 2, tread);
  box(36.05, 54.6, 0.12, 29, 3.54, 0.25, iron);
  railing(36, 40, 36, 69, 3.85);
  for (const z of [41, 48, 55, 62, 68]) {
    box(35.75, z, 0.4, 0.5, 0, 3.6, iron, 0, metal);
    rod(35.75, 1.92, z, 34.08, 3.55, z, 0.13, steel);
  }
  // Overhead pipes, service bridges and railings.
  for (const x of [46, 69, 85]) {
    for (const z of [41, 54, 69, 82, 94]) {
      box(x, z, 1.15, 1.35, 0, 0.7, 0x394651);
      box(x, z, 0.56, 0.62, 0.7, 6, steel, 0, metal);
      box(x, z, 0.59, 0.65, 0.87, 0.54, 0xffffff, 0, stripe);
      detail(() => {
        for (const sign of [-1, 1]) {
          box(x + sign * 0.28, z, 0.09, 0.75, 0.7, 6, iron);
          rod(x, 5.55, z, x + sign * 0.87, 6.72, z, 0.11, iron);
        }
      });
      box(x, z, 1.94, 0.65, 6.7, 0.28, 0x46545d);
    }
    pipe(x - 0.44, 41, x - 0.44, 94, 7.37, 0.39, 0xb5673b);
    pipe(x + 0.45, 41, x + 0.45, 94, 7.21, 0.23, 0x849ea1);
  }
  for (const z of [34, 90]) {
    for (let x = 26; x < 95; x += 13.5) {
      box(x, z, 0.63, 0.63, 0, 8.2, 0x54636b, 0, metal);
      box(x, z, 0.67, 0.67, 0.91, 0.55, 0xffffff, 0, stripe);
      box(x, z + 0.38, 0.83, 2.75, 8.18, 0.38, steel);
      box(x, z + 1, 0.65, 0.7, 8.56, 0.23, iron);
    }
    pipe(26, z, 94, z, 9.11, 0.55, 0x798f90);
    pipe(26, z + 1, 94, z + 1, 9.12, 0.33, rust);
  }
  for (const [x, z, w, d] of [[80, 26.5, 6, 5.4], [112.4, 43.9, 5.5, 8], [17.5, 59, 5.4, 9], [40, 81, 5, 6]]) {
    condenser(kit, x, z, w, d);
  }
  medicalTent(kit, 95.2, 81.3);
}

import { surfaces } from "./factorySurfaces.js";

const { stripe, metal, vent, plate } = surfaces;
const dark = 0x28363a, rubber = 0x191f23, chrome = 0xb5bfba, ochre = 0xe39c36;

// The first edge on each lift outline follows its front axle. Preserve its
// orientation so the forks stay inside the angled footprint on the plan.
export function forklift({ box, rod, detail, contacts }, [start, next]) {
  const yaw = Math.atan2(start.y - next.y, next.x - start.x);
  const dx = Math.cos(yaw), dz = -Math.sin(yaw);
  const x = start.x + dx * 1.15 + dz * 1.08, z = start.y + dz * 1.15 - dx * 1.08;
  contacts.push({ x, z, w: 1.86, d: 2.88, yaw });
  function part(a, b, width, depth, base, height, paint, surface) {
    box(x + dx * a - dz * b, z + dz * a + dx * b, width, depth, base, height, paint, yaw, surface);
  }
  part(0, -0.33, 1.63, 2.77, 0.39, 0.52, ochre, metal);
  part(0, -1.17, 1.65, 1.22, 0.91, 0.56, ochre, metal);
  part(0, -1.79, 1.34, 0.06, 0.95, 0.41, 0xffffff, vent);
  part(0, 0.18, 1.63, 1.34, 0.94, 1.28, dark);
  part(0, 0.12, 1.8, 1.75, 2.22, 0.15, ochre, metal);
  part(0, 1.17, 1.66, 0.16, 0.27, 0.36, dark);
  part(0, 1.17, 1.66, 0.2, 2.75, 0.24, 0xffffff, stripe);
  for (const side of [-1, 1]) {
    part(side * 0.72, 1.15, 0.17, 0.26, 0.21, 2.55, dark);
    part(side * 0.46, 1.89, 0.17, 1.66, 0.09, 0.14, dark);
    for (const b of [-1.03, 0.74]) {
      const radius = b > 0 ? 0.49 : 0.39;
      function wheel(a, end, r, paint) {
        rod(x + dx * a * side - dz * b, radius, z + dz * a * side + dx * b,
          x + dx * end * side - dz * b, radius, z + dz * end * side + dx * b, r, paint);
      }
      wheel(0.61, 1.02, radius, rubber);
      detail(() => wheel(1.02, 1.06, radius * 0.57, chrome));
    }
    detail(() => {
      part(side * 0.61, 1.24, 0.079, 0.18, 0.35, 2.4, chrome);
      part(side * 0.82, 0.04, 0.06, 1.11, 1.3, 0.87, 0x57757a, metal);
      part(side * 0.61, 0.92, 0.26, 0.1, 2.14, 0.16, 0xffe2af);
      part(side * 0.61, -1.81, 0.22, 0.1, 0.69, 0.16, 0xc34623);
    });
  }
  detail(() => part(0, 0.07, 1.2, 1.42, 2.37, 0.04, chrome, vent));
}

export function crate({ box, detail }, points) {
  const [a, b] = points;
  const yaw = Math.atan2(a.y - b.y, b.x - a.x);
  const dx = Math.cos(yaw), dz = -Math.sin(yaw);
  const along = points.map(p => p.x * dx + p.y * dz);
  const across = points.map(p => p.y * dx - p.x * dz);
  const w = Math.max(...along) - Math.min(...along), d = Math.max(...across) - Math.min(...across);
  if (Math.min(w, d) < 0.15 || Math.max(w, d) > 12) return;
  const u = Math.min(...along) + w / 2, v = Math.min(...across) + d / 2;
  const x = u * dx - v * dz, z = u * dz + v * dx;
  const h = Math.min(3.45, Math.max(1.4, Math.min(w, d) * 0.92));
  box(x, z, w, d, 0, h, 0x687673, yaw, metal);
  box(x, z, w + 0.08, d + 0.08, h, 0.14, 0x9ba69e, yaw, metal);
  for (const sign of [-1, 1]) {
    box(x + dx * sign * w * 0.35, z + dz * sign * w * 0.35, 0.12, d + 0.15, 0, h + 0.18, dark, yaw);
  }
  detail(() => {
    box(x, z, w * 0.47, Math.min(0.53, d * 0.5), h + 0.14, 0.018, 0xffffff, yaw, plate);
    box(x, z, w + 0.12, d + 0.14, 0, 0.22, dark, yaw);
  });
}

export function lockers({ box, detail }, x, z, w, d) {
  const count = Math.ceil(w / 0.8), width = w / count;
  box(x, z, w, d, 0, 1.97, dark, 0, metal);
  box(x, z, w + 0.06, d + 0.1, 1.97, 0.1, 0x8e9f98, 0, metal);
  for (let i = 0; i < count; i++) {
    const center = x - w / 2 + (i + 0.5) * width;
    box(center, z, width - 0.048, d + 0.056, 0.13, 1.79, i % 4 ? 0x698682 : 0x7f8c88, 0, metal);
    detail(() => {
      box(center, z, width * 0.68, d + 0.08, 1.38, 0.31, chrome, 0, vent);
      box(center + width * 0.32, z, 0.089, d + 0.16, 0.82, 0.24, chrome);
    });
  }
}

export function condenser({ box, tube, detail }, x, z, w, d) {
  box(x, z, w, d, 0, 2.8, 0x72868a, 0, metal);
  box(x, z, w + 0.3, d + 0.3, 2.8, 0.22, 0x9daba7, 0, metal);
  for (const sign of [-1, 1]) {
    box(x + sign * w / 2, z, 0.13, d * 0.86, 0.58, 1.94, chrome, 0, vent);
    box(x, z + sign * d / 2, w * 0.88, 0.16, 0.58, 1.94, chrome, 0, vent);
  }
  tube(x, z, 2.12, 3.02, 0.2, dark);
  tube(x, z, 2.03, 3.22, 0.09, chrome, metal);
  tube(x, z, 1.87, 3.31, 0.05, rubber);
  for (let i = 0; i < 8; i++) {
    const angle = i * Math.PI / 4;
    box(x + Math.cos(angle) * 1.04, z - Math.sin(angle) * 1.04, 1.48, 0.4, 3.36, 0.08,
      0x809194, angle + 0.21, metal);
  }
  tube(x, z, 0.51, 3.42, 0.16, chrome, metal);
  detail(() => {
    for (let i = 0; i < 8; i++) {
      const angle = i * Math.PI / 4;
      box(x + Math.cos(angle) * 1.96, z - Math.sin(angle) * 1.96, 0.12, 0.12, 3.3, 0.36, dark);
    }
    for (let i = -4; i <= 4; i++) {
      const offset = i * 0.42;
      const width = 2 * Math.sqrt(2.08 ** 2 - offset ** 2);
      box(x + offset, z, 0.052, width, 3.59, 0.055, dark);
      box(x, z + offset, width, 0.052, 3.64, 0.055, dark);
    }
  });
}

export function medicalTent({ box, rod, roof }, x, z) {
  const olive = 0x8a9674, trim = 0x5b644e;
  box(x, z, 8, 10, 0, 3.2, olive, 0, metal);
  box(x, z, 8.15, 10.15, 0, 0.52, trim, 0, metal);
  roof(x, z, 8, 10, 3.2, 1.65, olive);
  for (const side of [-1, 1]) {
    const slope = -side * Math.atan(0.4);
    box(x + side * 2.1, z, 4.56, 10.36, 3.98, 0.2, 0xb2b99d, 0, metal, slope);
    box(x + side * 2.11, z, 3.29, 3.29, 4.19, 0.035, 0xffffff, 0, surfaces.cross, slope);
    box(x, z + side * 5, 2.35, 0.18, 0.04, 2.89, 0x38413b, 0, metal);
    for (const pos of [-4.94, -2.84, 2.84, 4.94]) {
      rod(x + side * 4.19, 3.34, z + pos, x, 5.02, z + pos, 0.078, trim);
      box(x + side * 4.01, z + pos, 0.14, 0.14, 0, 3.34, trim);
    }
  }
  box(x, z, 0.18, 10.42, 4.84, 0.22, trim);
}

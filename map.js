// Factory calibration and landmark data are credited in CREDITS.md.
export const bounds = Object.freeze({ minX: -65.5, maxX: 77, minZ: -64.5, maxZ: 67.4 });
export const width = bounds.maxZ - bounds.minZ;
export const height = bounds.maxX - bounds.minX;

export const floors = [
  { id: "Basement", code: "B1", name: "Tunnels" },
  { id: "Ground_Floor", code: "G", name: "Ground floor" },
  { id: "Second_Floor", code: "L2", name: "Second floor" },
  { id: "Third_Floor", code: "L3", name: "Third floor" }
];

export const landmarks = [
  { name: "Office Building", x: 21, z: 39, floor: 1 },
  { name: "Med Tent", x: -18, z: -29, floor: 1 },
  { name: "Silos", x: 4.5, z: 10.5, floor: 1 },
  { name: "Gate 2", x: 44.89, z: -53.48, floor: 1,
    description: "Forklift-side gate. Daytime data lists a PMC exit here, but the Wiki does not confirm it. Check your raid exits." },
  { name: "Forklifts", x: 66, z: -42, floor: 1 },
  { name: "Boilers", x: 56, z: 5, floor: 1 },
  { name: "Pit", x: -1, z: 16, floor: 0 },
  { name: "Underground Stash", x: -2, z: -24.5, floor: 0 },
  { name: "Locker Rooms", x: 29, z: 41, floor: 2 },
  { name: "Servers", x: -21, z: 27, floor: 2 },
  { name: "Main Office", x: 15.5, z: 39, floor: 3 },
  { name: "Rafters", x: 18, z: 4, floor: 3 }
];

const decimal = String.raw`[+-]?(?:\d+(?:\.\d+)?|\.\d+)`;
const vector = (length) => Array(length).fill(decimal).join(String.raw`\s*,\s*`);
const filenamePattern = new RegExp(
  String.raw`^(\d{4}-\d{2}-\d{2})\[(\d{2})-(\d{2})(?:-(\d{2}))?\]_(${vector(3)})_(?:${vector(4)})_(?:${decimal})(?:\s*\(\d+\))?\.png$`, "i"
);

export function readCapture(filename) {
  const match = filenamePattern.exec(filename.trim());
  if (!match) throw new Error("This filename has no recognized raid coordinates.");
  const [, date, hour, minute, second, xyz] = match;
  const iso = date + "T" + hour + ":" + minute + ":" + (second ?? "00");
  const parsed = new Date(iso + "Z");
  if (!Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 19) !== iso) {
    throw new Error("The capture date or time is invalid.");
  }
  const [x, y, z] = xyz.split(",").map(Number);
  if (![x, y, z].every(Number.isFinite)) throw new Error("The capture coordinates are invalid.");
  return { x, y, z, date, time: [hour, minute, second].filter(Boolean).join(":") };
}

export function containsPosition({ x, z }) {
  return x >= bounds.minX && x <= bounds.maxX && z >= bounds.minZ && z <= bounds.maxZ;
}

export function project({ x, z }) {
  // The Factory artwork is rotated 90 degrees. Its upper left is (maxX, maxZ).
  return { u: bounds.maxZ - z, v: bounds.maxX - x };
}

export function unproject({ u, v }) {
  return { x: bounds.maxX - v, z: bounds.maxZ - u };
}

export function floorAt(y) {
  if (y < -1) return 0;
  if (y < 3) return 1;
  if (y < 6) return 2;
  return 3;
}

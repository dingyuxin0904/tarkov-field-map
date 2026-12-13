import {
  ArrowRightLeft, Backpack, Box, BriefcaseMedical, Building2, DoorOpen, Gem, PackageOpen,
  Vault, Wrench,
} from "@lucide/vue";
import { floorAt, landmarks, project } from "../map.js";
import resources from "./resources.json" with { type: "json" };
import { inChinese } from "./language.js";

export const categories = {
  exit: { icon: DoorOpen, color: "#65e6a0", label: "Extractions" },
  transit: { icon: ArrowRightLeft, color: "#60d6e5", label: "Transits" },
  safe: { icon: Vault, color: "#d3a0ff", label: "Safes & drawers" },
  medical: { icon: BriefcaseMedical, color: "#ff7773", label: "Medical bags" },
  crate: { icon: Box, color: "#ffc260", label: "Supply crates" },
  tools: { icon: Wrench, color: "#70baff", label: "Toolboxes" },
  bags: { icon: Backpack, color: "#efaa7e", label: "Bags & jackets" },
  gear: { icon: PackageOpen, color: "#c3ce81", label: "Equipment containers" },
  loose: { icon: Gem, color: "#f0a7cf", label: "Loose loot" },
  landmark: { icon: Building2, color: "#c6d0d9", label: "Landmarks" },
};

const containers = {
  "duffle-bag": ["bags", "Duffle bag"],
  "jacket": ["bags", "Jacket"],
  "dead-scav": ["gear", "Scav body"],
  "pmc-body": ["gear", "PMC body"],
  "wooden-crate": ["crate", "Wooden crate"],
  "technical-supply-crate": ["crate", "Technical supply crate"],
  "toolbox": ["tools", "Toolbox"],
  "medbag": ["medical", "Medical bag"],
  "grenade-box": ["gear", "Grenade box"],
  "weapon-box": ["gear", "Weapon box"],
  "safe": ["safe", "Safe"],
  "bank-safe": ["safe", "Bank safe"],
  "drawer": ["safe", "Drawer"],
  "loose": ["loose", "Loose loot"],
};

// World X/Z and explicit floors for exits. Large extraction volumes can straddle
// level boundaries, so their center height alone is not a reliable floor.
const exits = [
  ["Gate 3", 58.71, 60.87, 1, "PMC / Scav", "Pass through the two doors marked 3 and enter the rear bay."],
  ["Gate 0", -63.67, 55.88, 1, "PMC", "Follow the outer wall past the containers. Check the door in raid, as key requirements vary across references."],
  ["Courtyard Gate", 23.76, 67.35, 1, "PMC", "Cross the courtyard beside the office block and continue to the perimeter gate."],
  ["Med Tent Gate", -17.53, -61.27, 1, "PMC", "Use the Factory emergency exit key at the gate beyond the medical tent."],
  ["Cellars", 73.89, -29.08, 0, "PMC", "Take the stairs near the forklift area. The locked door requires the Factory emergency exit key."],
  ["Camera Bunker Door", -15.72, 40.11, 0, "Scav", "Follow the underground passage to the bunker door with a camera."],
  ["Office Window", 17.83, 39.89, 3, "Scav", "Stand by the window inside the third-floor main office."],
  ["Smugglers' Passage", 48.03, -28.86, 0, "PMC / Scav", "Secret exit. Find the note with code word Ark and check your in-raid exit list."],
];
const transits = [
  ["Woods", 24.36, 60.22, 1, "PMC / Scav", "Near Courtyard Gate. Transfers to Woods after the first minute."],
  ["Customs", 17.34, -49.62, 1, "PMC / Scav", "Along the exterior near Med Tent Gate. Transfers to Customs after the first minute."],
  ["The Lab", -27.01, -42.75, 0, "PMC", "Underground transfer after the first minute. Requires a Labs access keycard."],
];

function routes(rows, kind) {
  return rows.map(([name, x, z, floor, faction, description], i) =>
    ({ name, x, z, floor, faction, description, kind, id: kind + "-" + i }));
}

const loot = Object.entries(resources).flatMap(([type, rows]) => {
  const [kind, label] = containers[type];
  // The source lists each drawer separately even when they share a cabinet.
  const grouped = new Map();
  for (const [x, y, z, ...items] of rows) {
    const position = [x, y, z].join(",");
    const previous = grouped.get(position);
    if (previous) {
      previous.count++;
      continue;
    }
    grouped.set(position, {
      id: type + "-" + grouped.size, kind, name: items[0] || label, items, x, z, floor: floorAt(y), count: 1,
    });
  }
  return [...grouped.values()];
});

const sites = landmarks.map((item, i) => ({ ...item, kind: "landmark", id: "landmark-" + i }));
export const points = [
  ...routes(exits, "exit"), ...routes(transits, "transit"), ...sites, ...loot,
].map(point => ({ ...point, ...project(point) }));

export function matches(point, query) {
  const normalize = value => value.replace(/\s+/g, "").toLowerCase();
  const needle = normalize(query);
  const terms = word => [normalize(word), normalize(inChinese(word))];
  // A partial name should match the actual point, not its siblings in a group.
  if (terms(categories[point.kind].label).includes(needle)) return true;
  return [point.name, ...(point.items || [])].some(word =>
    terms(word).some(term => term.includes(needle)));
}

export function nearestLandmark(point) {
  const distance = item => Math.hypot(item.x - point.x, item.z - point.z);
  return sites.filter(item => item.floor === point.floor).sort((a, b) => distance(a) - distance(b))[0];
}

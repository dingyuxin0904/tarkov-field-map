// Build from the public data snapshots documented in scripts/README.md.
// All files are read locally. Never read an Escape from Tarkov installation.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { makeProjection } from "../src/projection.js";
import { addLevels } from "./levels.mjs";
import { layouts } from "./layouts.mjs";

const directory = process.argv[2];
if (!directory) throw new Error("Provide the source snapshot directory");
const read = file => readFileSync(join(directory, file), "utf8");
const json = file => JSON.parse(read(file + ".json"));
const { maps, lootContainers } = json("maps").data;
const names = json("maps_en").data, localized = json("maps_zh").data;
const items = json("items_en").data, itemsZh = json("items_zh").data;
const round = value => Math.round(value * 100) / 100;
const coords = ({ x, y, z }) => [round(x), round(y), round(z)];
const aliases = { "the-lab-dark": "the-lab", "ground-zero-21": "ground-zero" };
const deckNames = ["Control room", "Engine room", "Upper engine room", "Lower pumps", "Fuel pumps",
  "Storage / security", "Infirmary", "Helipad", "Gym / canteen", "Lower cabins", "Middle cabins",
  "Upper cabins", "Officers' deck", "Blocked stairs", "Bridge", "Bridge roof"];
const layers = {
  "the-lab": ["Second_Level", "Technical_Level"],
};
// Tight world-space views keep isolated upper stories visible at fit scale.
// Values are center x, center z, width and height in metres.
const frames = {
  "ground-zero": { "3F": [113, 276, 90, 85] },
  "shoreline": { "2F": [-250, -115, 284, 144], "3F": [-250, -95, 284, 115], B1: [-205, -119, 203, 138] },
  "customs": { "3F": [155, 55, 354, 320], "4F": [262, -40, 125, 125] },
  "reserve": { "4F": [-92, 92, 245, 239], "5F": [-127, 66, 162, 122] },
  "streets-of-tarkov": { "5F": [148, 115, 136, 130] },
};
const tilePath = path => path.split("/maps/")[1].split("/{z}")[0];

function buildFloors(key, config) {
  if (key === "icebreaker") {
    const decks = config.layers.toSorted((a, b) => a.extents[0].height[0] - b.extents[0].height[0]);
    const levels = decks.map((deck, i) => ({
      id: "deck-" + i, code: "D" + String(i).padStart(2, "0"), name: deckNames[i],
      tiles: tilePath(deck.tilePath),
      extents: [{ height: [deck.extents[0].height[0], decks[i + 1]?.extents[0].height[0] ?? 10000] }],
    }));
    levels[7].extents.push({ height: [22.2, 25.3], bounds: [[[-15, -85], [15, -45], "Helipad"]] });
    return levels;
  }
  const base = {
    id: config.svgLayer || "First_Level", code: "1F",
    name: key === "interchange" ? "Parking level" : "Ground floor",
  };
  const floors = [base];
  for (const [i, layer] of (config.layers || []).entries()) {
    const id = layer.svgLayer || layers[key]?.[i];
    const lower = ["Bunkers", "Technical_Level", "Underground_Level"].includes(id);
    const info = {
      id: id || "level-" + (i + 2), code: lower ? "B1" : (i + 2) + "F",
      name: lower ? layer.name : ["Second floor", "Third floor", "Fourth floor", "Fifth floor"][i],
      extents: layer.extents,
    };
    if (!id || key === "the-lab" || (key === "customs" && id === "Third_Floor")) {
      info.tiles = tilePath(layer.tilePath);
      if (id) info.fallback = true;
    }
    if (lower) floors.unshift(info);
    else floors.push(info);
  }
  if (key === "the-labyrinth" || key === "the-lab") base.tiles = tilePath(config.tilePath);
  if (key === "the-lab") base.fallback = true;
  if (key === "streets-of-tarkov") {
    base.extents = [{ height: [-12, -6], bounds: [[[205, 76], [218, 89], "Scav Checkpoint"]] }];
  }
  if (key === "interchange") {
    base.code = "G";
    Object.assign(floors[1], { code: "1F", name: "Mall first floor" });
    Object.assign(floors[2], { code: "2F", name: "Mall second floor" });
  }
  if (key === "shoreline") {
    // The hills reach the same elevation as the upper floors of the resort.
    for (const level of floors.filter(f => ["Second_Floor", "Third_Floor"].includes(f.id))) {
      for (const extent of level.extents) extent.bounds = [[[-370, -175], [-135, -65], "Resort"]];
    }
  }
  for (const level of floors) level.frame = frames[key]?.[level.code];
  return floors;
}

for (const entry of json("pinned")) {
  const key = entry.normalizedName;
  const source = Object.values(maps).find(m => m.normalizedName === key);
  if (!source || key === "factory") continue;
  const config = entry.maps[0];
  const file = key === "the-lab" ? "Labs.svg" : config.svgPath?.split("/").pop();
  const [[x1, z1], [x2, z2]] = config.svgBounds || config.bounds;
  const bounds = [Math.min(x1, x2), Math.max(x1, x2), Math.min(z1, z2), Math.max(z1, z2)];
  const floors = buildFloors(key, config);
  addLevels(key, floors);
  const ground = key === "icebreaker" ? 7 : floors.findIndex(l => l.code === (key === "interchange" ? "G" : "1F"));
  const atlas = { key, bounds, floors, ground, rotation: config.coordinateRotation };
  atlas.details = layouts[key];
  for (const level of floors) {
    const tile = level === floors[ground] ? config.tilePath : config.layers?.find(l => l.svgLayer === level.id)?.tilePath;
    if (tile && !level.tiles && !level.schematic && ["ground-zero", "customs", "interchange", "reserve"].includes(key)) {
      level.detailTiles = tilePath(tile);
    }
  }
  if (file) {
    const svg = read(file);
    if (/<script|<foreignObject|\son\w+=|(?:href|src)="(?!#)|@import|url\((?!#)/i.test(svg)) {
      throw new Error("Unexpected external or interactive SVG content: " + file);
    }
    for (const level of floors) {
      if (!level.schematic && (!level.tiles || level.fallback) && !svg.includes('id="' + level.id + '"')) throw new Error(level.id);
    }
    writeFileSync("public/maps/" + key + ".svg", svg.replaceAll("\r\n", "\n").replace(/[ \t]+$/gm, "").trimEnd() + "\n");
    atlas.svg = "./maps/" + key + ".svg";
  }
  // The published Icebreaker bounds repeat Factory's dimensions. Its square
  // tiles instead span roughly 185 m, centred on the ship's origin.
  if (key === "icebreaker") atlas.bounds = [-92.5, 92.5, -92.5, 92.5];
  if (key === "the-lab") atlas.imageBounds = [-292.1, -95.1, -442.2, -222.7];
  const north = config.coordinateRotation - source.coordinateToCardinalRotation;
  if (north) atlas.north = north;
  if (floors.some(floor => floor.tiles || floor.detailTiles)) {
    atlas.tileTransform = key === "icebreaker" ? [256 / 185, 128, 256 / 185, 128] : config.transform;
    atlas.tileSize = config.tileSize || 256;
    atlas.minZoom = config.minZoom;
    atlas.maxZoom = config.maxZoom;
  }
  const { containsPosition, floorAt } = makeProjection(atlas);
  const translations = {};
  for (const area of atlas.details) translations[area.name] = area.zh;
  function name(en, zh) {
    if (zh && en !== zh) translations[en] = zh;
    return en;
  }
  function item(id) {
    return name(items[id + " Name"], itemsZh[id + " Name"]);
  }

  // Match side-specific triggers by name and proximity, retaining both centers.
  const exits = [];
  for (const e of source.extracts) {
    const p = e.position;
    // These Ground Zero rows belong to Streets, Woods and Lighthouse.
    if (key === "ground-zero" && !containsPosition(p)) continue;
    const [x, y, z] = coords(p);
    const label = name(names[e.name], localized[e.name]);
    const sides = key === "the-lab" || e.faction === "pmc" ? ["PMC"]
      : e.faction === "scav" ? ["Scav"] : ["PMC", "Scav"];
    let floor = floorAt(p);
    if (key === "the-lab" && ["lab_Hangar_Gate", "lab_Parking_Gate"].includes(e.name)) floor = ground;
    const previous = exits.find(r => r.name === label && Math.hypot(r.x - x, r.z - z) < 40);
    const row = previous || { name: label, x, y, z, floor, centers: {} };
    if (!previous) exits.push(row);
    for (const side of sides) row.centers[side] = { x, z, floor };
    if (e.transferItem) row.requires = [item(e.transferItem.item), e.transferItem.count];
    if (e.switches?.length) row.switched = true;
    if (!containsPosition(p)) row.edge = true;
  }
  // Terminal's story exit lacks a published trigger. Use the pier door as
  // an approach marker and explicitly label it as such, not as the boat.
  if (key === "terminal") {
    const door = source.locks.find(lock => items[lock.key + " Name"] === "Pier door key");
    const [x, y, z] = coords(door.position);
    exits.push({ name: name("Zubr Boat · pier door", "野牛气垫船 · 码头入口"), x, y, z, floor: ground,
      centers: { PMC: { x, z, floor: ground } }, description: "Story exit. This marks the pier door, not the boarding position." });
  }
  atlas.exits = exits;
  atlas.transits = source.transits.map(route => {
    const destination = maps[route.map].normalizedName;
    return { name: name(names[route.description], localized[route.description]),
      target: aliases[destination] || destination, position: coords(route.position), edge: !containsPosition(route.position) };
  });
  atlas.labels = config.labels.map(({ text, position: [x, z, y], top, bottom }) => {
    const level = y ?? (Number.isFinite(top + bottom) ? (top + bottom) / 2 : null);
    return [text, x, z, level === null ? ground : floorAt({ x, y: level, z })];
  });
  if (key === "terminal") atlas.labels.push(["Fuel tanks", 168, 114, 0], ["Rail yard", -95, 87, 0], ["Pier", -348, 229, 0]);
  const resources = {};
  function add(type, p, ...examples) {
    if (containsPosition(p)) (resources[type] ||= []).push([...coords(p), ...examples]);
  }
  for (const lock of source.locks) add("lock", lock.position, item(lock.key));
  for (const box of source.lootContainers) add(lootContainers[box.lootContainer].normalizedName, box.position);
  for (const loose of source.lootLoose) {
    const examples = loose.items.filter(id => items[id + " Name"] && !/poster/i.test(items[id + " Name"]));
    if (examples.length) add("loose", loose.position, ...examples.slice(0, 3).map(item));
  }
  Object.assign(atlas, { translations, resources });
  writeFileSync("src/atlas/" + key + ".json", JSON.stringify(atlas, null, 0) + "\n");
  console.log(key, floors.length, exits.length, Object.values(resources).flat().length);
}

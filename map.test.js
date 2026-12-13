import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { once } from "node:events";
import { readFileSync } from "node:fs";
import { build } from "vite";
import { readCapture, project, unproject, containsPosition, floorAt, width, height, floors, landmarks } from "./map.js";
import { categories, forFaction, matches, points } from "./src/points.js";
import { details, symbols } from "./src/factoryDetails.js";
import { t } from "./src/language.js";
import { planePoint, screenPoint } from "./src/useMapViewport.js";
import { createMapServer } from "./server.mjs";
import { visibleTiles } from "./src/tileGrid.js";
import { createTileLoader } from "./src/tileLoader.js";
import { catalog } from "./src/catalog.js";
import { folderSnapshot, reviewBatch } from "./src/reviewBatch.js";
import { createScreenshotCursor } from "./src/screenshotWatch.js";
import { buildMap, factoryMap } from "./src/atlas.js";

const frame = "2026-02-03[07-09]_12.25, -1.50, -28.75_0, 0, 0, 1_12.00 (0).png";

test("reads signed world coordinates and the capture's local time from a name", () => {
  assert.deepEqual(readCapture(frame), { x: 12.25, y: -1.5, z: -28.75, date: "2026-02-03", time: "07:09" });
  assert.equal(readCapture(frame.replace("07-09", "07-09-31").replace(" (0)", "")).time, "07:09:31");
});

test("rejects inventory screenshots, malformed vectors and invalid capture dates", () => {
  for (const name of ["2026-02-03[07-09] (0).png", frame.replace("12.25", "NaN"),
    frame.replace("02-03", "02-31"), frame.replace("07-09", "26-71"), frame.replace(".png", ".exe")]) {
    assert.throws(() => readCapture(name));
  }
});

test("aligns opposite Factory corners after the 90-degree rotation", () => {
  assert.deepEqual(project({ x: 77, z: 67.4 }), { u: 0, v: 0 });
  assert.deepEqual(project({ x: -65.5, z: -64.5 }), { u: width, v: height });
  const office = project({ x: 21, z: 39 });
  assert.ok(Math.abs(office.u - 28.4) < 1e-9);
  assert.equal(office.v, 56);
  assert.deepEqual(unproject(office), { x: 21, z: 39 });
  assert.ok(landmarks.every(containsPosition));
  assert.equal(containsPosition({ x: 78, z: 39 }), false);
});

test("assigns boundary heights to the higher floor", () => {
  assert.deepEqual([-2, -1, 0, 2.99, 3, 5.99, 6, 11].map(floorAt), [0, 1, 1, 1, 2, 2, 3, 3]);
});

test("keeps Factory routes and spawn references searchable, translated and within bounds", () => {
  const routes = points.filter(item => item.kind === "exit" || item.kind === "transit");
  assert.equal(routes.filter(item => item.kind === "exit").length, 8);
  assert.equal(routes.filter(item => item.kind === "transit").length, 3);
  assert.ok(routes.every(item => item.faction && item.description && t(item.description) !== item.description));
  const boxes = points.filter(item => item.items && item.kind !== "loose");
  assert.equal(boxes.length, 160);
  assert.equal(boxes.reduce((n, item) => n + item.count, 0), 166);
  assert.equal(points.filter(item => item.kind === "loose").length, 75);
  assert.equal(new Set(points.map(p => p.id)).size, points.length);
  for (const point of points) {
    assert.ok(containsPosition(point) && floors[point.floor] && categories[point.kind], point.name);
    for (const label of [point.name, ...(point.items || [])]) {
      assert.notEqual(label, t(label), label);
      assert.ok(matches(point, label) && matches(point, t(label)));
    }
  }
  assert.equal(points.find(item => matches(item, "3号门")).name, "Gate 3");
  assert.equal(points.find(item => matches(item, "office window")).floor, 3);
});

test("filters exits by side, preserves other layers and projects both Gate 3 centers", () => {
  const exits = side => forFaction(side).filter(point => point.kind === "exit");
  assert.equal(exits("All").length, 8);
  const shared = ["Gate 3", "Smugglers' Passage"];
  const others = points.filter(point => point.kind !== "exit");
  for (const [side, unique] of [
    ["PMC", ["Gate 0", "Courtyard Gate", "Med Tent Gate", "Cellars"]],
    ["Scav", ["Camera Bunker Door", "Office Window"]],
  ]) {
    assert.deepEqual(exits(side).map(point => point.name).sort(), [...unique, ...shared].sort());
    assert.deepEqual(forFaction(side).filter(point => point.kind !== "exit"), others);
    const gate = exits(side).find(point => point.name === "Gate 3");
    const center = side === "PMC" ? { x: 58.43, z: 63.3 } : { x: 58.71, z: 60.87 };
    assert.deepEqual({ x: gate.x, z: gate.z }, center);
    assert.deepEqual({ u: gate.u, v: gate.v }, project(center));
  }
  assert.equal(exits("All").find(point => point.uncertain).factionLabel, "PMC / Scav?");
  assert.equal(points.find(point => point.name === "Gate 2").kind, "landmark");
});

test("keeps the four floor overlays in SVG space with translated opening symbols", () => {
  for (const label of Object.values(symbols)) assert.notEqual(t(label), label);
  const locks = [];
  for (const { id } of floors) {
    const { walls, openings } = details[id];
    assert.ok(walls.length && openings.length);
    const seen = new Set();
    for (const [x, y, angle, span, type = "door", note] of openings) {
      assert.ok(x > 0 && y > 0 && x < 130.81831 && y < 141.23242);
      assert.ok([0, 90].includes(angle) && span > 0 && symbols[type]);
      assert.ok(!seen.has(x + "," + y));
      seen.add(x + "," + y);
      if (type === "locked") {
        assert.ok(note && t(note) !== note);
        locks.push(id);
      }
    }
  }
  assert.deepEqual(locks, ["Basement", "Basement", "Ground_Floor", "Third_Floor"]);
});

test("projects and recovers positions after panning and zooming the floor plan", () => {
  for (const [u, v, scale] of [[0, 0, 0.55], [48.5, 81, 6], [width, height, 12], [21, 17, 51]]) {
    const view = { u, v, w: 925, h: 670, scale };
    assert.deepEqual(screenPoint(view, { u, v }), { x: view.w / 2, y: view.h / 2 });
    for (const point of points) {
      const { x, y } = screenPoint(view, point);
      const restored = unproject(planePoint(view, x, y));
      assert.ok(Math.hypot(restored.x - point.x, restored.z - point.z) < 1e-9);
    }
  }
});

const atlas = new Map(catalog.map(({ key }) => [key, key === "factory" ? factoryMap :
  buildMap(JSON.parse(readFileSync(new URL("./src/atlas/" + key + ".json", import.meta.url), "utf8")))]));

test("selects only visible tiles in center-first order after the viewport is measured", () => {
  const map = {
    bounds: [-256, 0, 0, 256], rotation: 180, tileTransform: [1, 0, 1, 0],
    minZoom: 1, maxZoom: 5, tileSize: 256,
  };
  const view = { u: 96, v: 96, w: 768, h: 768, scale: 4 };
  const grid = view => visibleTiles(map, "test/main", view);
  assert.deepEqual(grid({ ...view, w: 1, h: 1 }), []);
  assert.deepEqual(grid({ ...view, u: -200 }), []);
  const tiles = grid(view);
  assert.equal(tiles.length, 9);
  assert.equal(tiles[0].href, "https://assets.tarkov.dev/maps/test/main/2/1/1.png");
  const distances = tiles.map(t => Math.hypot(t.x + t.width / 2 - view.u, t.y + t.height / 2 - view.v));
  assert.deepEqual(distances, [...distances].sort((a, b) => a - b));
  assert.equal(grid({ ...view, u: 256, v: 256 }).length, 4);
});

test("reuses overlapping and recent images and ignores late responses after cancellation", () => {
  const images = [];
  const doc = { createElement() {
    const image = { removeAttribute(name) { delete this[name]; } };
    images.push(image);
    return image;
  } };
  const loader = createTileLoader(doc, () => {});
  const tiles = Array.from({ length: 150 }, (_, i) => ({ href: String(i) }));
  loader.update(tiles);
  assert.ok(images.length > 1 && images.length < tiles.length);
  assert.equal(images[0].fetchPriority, "high");
  const stale = images[0].onload;
  const started = images.length;
  loader.pause();
  images[1].onload();
  assert.equal(images.length, started);
  loader.update(tiles.slice(1, 3));
  stale();
  assert.equal(images[0].src, undefined);
  assert.deepEqual([...loader.ready], ["1"]);
  images[2].onerror();
  assert.equal(loader.failed, 1);
  loader.update([]);
  loader.update(tiles.slice(1, 3));
  assert.equal(images.length, started + 1);
  assert.equal(images.at(-1).src, "2");
  assert.equal(loader.failed, 0);
  images.at(-1).onload();
  assert.deepEqual([...loader.ready], ["1", "2"]);
});

test("covers all locations with reversible coordinates, valid floors and navigable transfers", () => {
  assert.equal(atlas.size, 13);
  const levels = [...atlas.values()].flatMap(m => m.floors);
  assert.equal(levels.length, 60);
  assert.equal(levels.filter(f => f.tiles).length, 26);
  assert.equal(levels.filter(f => f.tiles && !f.fallback).length, 22);
  for (const { key, en, zh } of catalog) {
    const map = atlas.get(key);
    assert.equal(map.key, key);
    assert.ok(en && zh && map.floors[map.ground]);
    assert.equal(new Set(map.points.map(p => p.id)).size, map.points.length, key);
    assert.equal(new Set(map.floors.map(f => f.id)).size, map.floors.length, key);
    for (const p of map.points) {
      const label = key + " " + p.id;
      assert.ok(p.name && categories[p.kind] && map.floors[p.floor], label);
      assert.ok(p.edge || map.containsPosition(p), label);
      const { x, z } = map.unproject(p);
      assert.ok(Math.hypot(x - p.x, z - p.z) < 1e-8, label);
      if (p.kind === "transit") assert.ok(atlas.has(p.target), label);
    }
    if (map === factoryMap) continue;
    const sample = map.points.find(p => p.kind === "exit" && !p.edge);
    assert.equal(map.floorAt(sample), sample.floor, key);
  }
});

test("preserves side-specific exits and hides unavailable sides without losing resources", () => {
  for (const map of atlas.values()) {
    const exits = map.points.filter(p => p.kind === "exit");
    assert.ok(exits.length > 0, map.key);
    for (const side of ["PMC", "Scav"]) {
      const filtered = forFaction(side, map.points, map.project);
      const selected = filtered.filter(p => p.kind === "exit");
      assert.equal(filtered.length - selected.length, map.points.length - exits.length);
      assert.deepEqual(selected.map(p => p.id), exits.filter(p => p.sides.includes(side)).map(p => p.id));
      for (const p of selected) {
        const center = p.centers?.[side] || p;
        assert.equal(p.floor, center.floor ?? p.floor);
        assert.deepEqual({ u: p.u, v: p.v }, map.project(center));
      }
    }
    if (["the-lab", "the-labyrinth", "terminal", "icebreaker"].includes(map.key)) {
      assert.ok(exits.every(p => p.faction === "PMC"));
    }
  }
  assert.equal(atlas.get("ground-zero").exits.length, 6);
  assert.equal(atlas.get("customs").exits.length, 22);
  assert.match(atlas.get("terminal").exits[0].description, /pier door/);
});

test("distinguishes outdoor elevations from buildings and aligns the ship's landing pad", () => {
  const coast = atlas.get("shoreline");
  assert.equal(coast.floorAt({ x: -250, y: 3, z: -90 }), 3);
  assert.equal(coast.floorAt({ x: -650, y: 3, z: -90 }), coast.ground);
  assert.equal(coast.exits.find(e => e.name === "Climber's Trail").floor, coast.ground);
  const streets = atlas.get("streets-of-tarkov");
  assert.equal(streets.exits.find(e => e.name === "Scav Checkpoint").floor, streets.ground);
  const ship = atlas.get("icebreaker");
  assert.equal(ship.floors[ship.floorAt(ship.exits[0])].name, "Helipad");
  const mall = atlas.get("interchange");
  assert.deepEqual(mall.floors.map(f => f.code), ["G", "1F", "2F"]);
  assert.equal(mall.floorAt({ x: 0, y: 27, z: 0 }), 1);
});

let server;
let url;
before(async () => {
  await build({ logLevel: "silent" });
  server = createMapServer();
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  url = "http://127.0.0.1:" + server.address().port;
});
after(async () => {
  await new Promise((resolve) => server.close(resolve));
});

test("serves the interactive map, all floor layers and attribution", async () => {
  const page = await fetch(url);
  assert.equal(page.status, 200);
  const html = await page.text();
  assert.match(html, /lang="zh-CN"/);
  const assets = [...html.matchAll(/(?:href|src)="(\.\/[^"]+)"/g)].map((match) => match[1]);
  assert.ok(assets.some(file => file.startsWith("./assets/") && file.endsWith(".js")));
  assert.ok(assets.some(file => file.startsWith("./assets/") && file.endsWith(".css")));
  for (const file of [...assets, "./CREDITS.md", "./CREDITS.zh-CN.md", "./MAP-LICENSE.md"]) {
    assert.equal((await fetch(new URL(file, url))).status, 200, file);
  }
  const svgResponse = await fetch(url + "/factory.svg");
  assert.match(svgResponse.headers.get("content-type"), /image\/svg/);
  const artwork = await svgResponse.text();
  for (const floor of floors) assert.ok(artwork.includes('id="' + floor.id + '"'));
  assert.doesNotMatch(artwork, /<script\b|<foreignObject\b|\sonload\s*=|(?:href|src)="https?:/i);
});

test("exposes only the public map assets and read-only requests", async () => {
  for (const file of ["/.git/config", "/.env", "/server.mjs", "/src/App.vue", "/package-lock.json", "/screenshots/raid.png", "/missing"]) {
    assert.equal((await fetch(url + file)).status, 404);
  }
  assert.equal((await fetch(url, { method: "POST" })).status, 405);
  assert.equal(await (await fetch(url, { method: "HEAD" })).text(), "");
});

test("serves every vector layer and limits remote artwork to map tiles", async () => {
  const response = await fetch(url);
  const policy = response.headers.get("content-security-policy");
  assert.match(policy, /img-src 'self' data: https:\/\/assets\.tarkov\.dev\/maps\/;/);
  assert.match(policy, /connect-src 'self';/);
  assert.equal(response.headers.get("referrer-policy"), "no-referrer");
  assert.equal((await fetch(url + "/src/atlas/woods.json")).status, 404);
  for (const map of atlas.values()) {
    let svg;
    if (map.svg) {
      const plan = await fetch(new URL(map.svg, url));
      assert.match(plan.headers.get("content-type"), /image\/svg/);
      svg = await plan.text();
      assert.doesNotMatch(svg, /<script\b|<foreignObject\b|\son\w+\s*=|(?:href|src)="https?:/i);
    }
    for (const floor of map.floors) {
      if (floor.schematic) {
        assert.ok(map.details.some(site => site.code === floor.code && site.outline));
        continue;
      }
      if (floor.tiles) assert.match(floor.tiles, /^[\w.-]+\/[\w-]+$/);
      else assert.ok(svg.includes('id="' + floor.id + '"'), map.key + " " + floor.id);
    }
  }
});

test("orders valid captures by timestamp and resolves ties with modification time", () => {
  const batch = reviewBatch([
    { name: frame, lastModified: 80 },
    { name: frame.replace("12.25", "27.1"), lastModified: 100 },
    { name: frame.replace("07-09", "07-09-02"), lastModified: 3 },
    { name: frame.replace("12.25", "99999") }, { name: "invalid.png" },
  ], atlas.get("woods"));
  assert.deepEqual(batch.entries.map(p => [p.x, p.time]), [[12.25, "07:09:02"], [27.1, "07:09"], [12.25, "07:09"]]);
  assert.equal(batch.invalid, 1);
  assert.equal(batch.outside, 1);
});

test("limits directory scans to top-level PNG metadata and supports cancellation", async () => {
  const folder = {
    async *values() {
      yield { kind: "directory", name: "nested.png" };
      yield { kind: "file", name: "other.pdf" };
      yield { kind: "file", name: frame, getFile: async () => ({ lastModified: 20 }) };
      yield { kind: "file", name: frame, getFile: async () => { throw new DOMException("Gone", "NotFoundError"); } };
    },
  };
  const controller = new AbortController();
  assert.deepEqual(await folderSnapshot(folder, controller.signal), [{ name: frame, lastModified: 20 }]);
  controller.abort();
  await assert.rejects(() => folderSnapshot(folder, controller.signal), { name: "AbortError" });
});

test("matches schematic sites to projected coordinates, tile paths and local height bands", () => {
  let optional = 0;
  for (const [key, map] of atlas) {
    if (key === "factory") continue;
    assert.ok(map.details.length);
    for (const site of map.details) {
      assert.ok(site.zh && site.passage && map.floors[site.floor].code === site.code, site.name);
      assert.deepEqual(map.project(site), { u: site.u, v: site.v });
      for (const [dx, dy, , , type = "door"] of site.doors || []) {
        assert.ok(symbols[type]);
        if (type !== "locked") continue;
        const r = site.angle * Math.PI / 180;
        const u = site.u + dx * Math.cos(r) - dy * Math.sin(r);
        const v = site.v + dx * Math.sin(r) + dy * Math.cos(r);
        assert.ok(map.points.some(p => p.kind === "lock" && p.floor === site.floor &&
          Math.hypot(p.u - u, p.v - v) < .25), key + " " + site.code + " " + site.name);
      }
    }
    for (const f of map.floors.filter(f => f.detailTiles)) {
      assert.match(f.detailTiles, /^[\w.-]+\/[\w-]+$/);
      assert.ok(map.svg && !f.tiles);
      optional++;
    }
  }
  assert.equal(optional, 10);
  for (const [key,x,y,z,code] of [
    ["woods",448.62,-12,65.58,"B1"], ["woods",448.62,1,65.58,"1F"],
    ["lighthouse",-125,33,95,"B2"], ["lighthouse",-125,37,95,"B1"], ["lighthouse",-125,40,95,"1F"],
    ["lighthouse",41,9,-625,"2F"], ["lighthouse",41,14,-625,"3F"], ["lighthouse",0,14,0,"1F"],
    ["streets-of-tarkov",-67.01,6.02,59.32,"2F"], ["icebreaker",7.67,24.84,32.24,"D09"],
  ]) {
    const map = atlas.get(key);
    assert.equal(map.floors[map.floorAt({ x, y, z })].code, code, key);
  }
});

test("keeps older PNGs and looks up file metadata only for tied timestamps", async () => {
  let reads = 0;
  const file = (name, lastModified) => ({
    kind: "file", name,
    async getFile() { reads++; return { lastModified }; },
  });
  const files = [
    file(frame.replace("07-09", "07-08"), 300),
    file(frame.replace("12.25", "11.25"), 100),
    file(frame, 200),
  ];
  const snapshot = await folderSnapshot({ values: () => files.values() }, new AbortController().signal);
  const result = reviewBatch(snapshot, atlas.get("woods"));
  assert.equal(reads, 2);
  assert.deepEqual(result.entries.map(p => p.x), [12.25, 11.25, 12.25]);
  assert.equal(files.length, 3);
});

test("a screenshot watch skips history, picks the newest tie and ignores delayed or unrelated files", async () => {
  const metadata = [];
  const file = (name, lastModified) => ({
    name, kind: "file",
    async getFile() { metadata.push(name); return { lastModified }; },
  });
  const files = [file(frame, 90)];
  const folder = { values: () => files.values() };
  const check = await createScreenshotCursor(folder, atlas.get("woods"), new AbortController().signal);
  const first = frame.replace("12.25", "14.25");
  const second = frame.replace("12.25", "18.25");
  files.push(file(second, 120), file(first, 105), file("menu.png", 200), file("ignored.txt", 201),
    { name: "nested.png", kind: "directory" });
  assert.equal((await check()).position.x, 18.25);
  assert.equal((await check()).position, undefined);
  assert.deepEqual(metadata, [second, first]);
  files.push(file(frame.replace("07-09", "07-08"), 130), file(frame.replace("12.25", "9000"), 150));
  assert.deepEqual(await check(), { position: undefined, outside: true, retry: false });
  assert.equal((await check()).outside, false);
});

test("a transient file read can be retried but cancellation discards an in-flight position", async () => {
  const files = [];
  const controller = new AbortController();
  const check = await createScreenshotCursor({ values: () => files.values() }, atlas.get("woods"), controller.signal);
  let tries = 0;
  files.push({
    kind: "file", name: frame,
    async getFile() {
      if (++tries === 1) throw new DOMException("Busy", "NotReadableError");
      return { lastModified: 1 };
    },
  });
  assert.equal((await check()).retry, true);
  assert.equal((await check()).position.x, 12.25);
  files.push({
    kind: "file", name: frame.replace("07-09", "07-10"),
    async getFile() { controller.abort(); return { lastModified: 2 }; },
  });
  await assert.rejects(check, { name: "AbortError" });
});

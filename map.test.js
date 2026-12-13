import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { once } from "node:events";
import { build } from "vite";
import { readCapture, project, unproject, containsPosition, floorAt, width, height, floors, landmarks } from "./map.js";
import { categories, forFaction, matches, points } from "./src/points.js";
import { details, symbols } from "./src/factoryDetails.js";
import { t } from "./src/language.js";
import { planePoint, screenPoint } from "./src/useMapViewport.js";
import { createMapServer } from "./server.mjs";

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

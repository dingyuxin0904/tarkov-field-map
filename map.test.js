import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { once } from "node:events";
import { build } from "vite";
import { readCapture, project, unproject, containsPosition, floorAt, width, height, floors, landmarks } from "./map.js";
import { categories, matches, points } from "./src/points.js";
import { t } from "./src/language.js";
import { planePoint, screenPoint } from "./src/useMapViewport.js";
import { createKit, furnishFactory } from "./src/industrialKit.js";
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

test("projects and recovers positions after pan, zoom, rotation and tilt", () => {
  for (const [yaw, pitch, scale] of [[0, Math.PI / 2, 0.55], [0.54, 0.73, 6], [-1.06, 1.08, 8], [3.5, 0.36, 51]]) {
    const view = { u: 48.5, v: 81, w: 925, h: 670, yaw, pitch, scale };
    for (const point of points) {
      const { x, y } = screenPoint(view, point);
      const restored = unproject(planePoint(view, x, y));
      assert.ok(Math.hypot(restored.x - point.x, restored.z - point.z) < 1e-9);
    }
  }
});

test("builds a single finite indexed Factory mesh with optional close-up detail", () => {
  const kit = createKit();
  furnishFactory(kit);
  kit.stairs(1, 2, 3, 4);
  kit.railing(1, 2, 1, 2, 0);
  const mesh = kit.finish(null);
  const { geometry, material } = mesh;
  const { position, normal, color, uv } = geometry.attributes;
  assert.ok(mesh.isMesh && !Array.isArray(material));
  assert.equal(geometry.groups.length, 0);
  assert.ok(position.array.every(Number.isFinite));
  for (const attribute of [normal, color, uv]) assert.equal(attribute.count, position.count);
  assert.ok(uv.array.every(value => value >= 0 && value <= 1));
  assert.ok(geometry.index.array.every(index => index < position.count));
  assert.equal(geometry.index.count % 3, 0);
  assert.equal(geometry.userData.overviewCount % 3, 0);
  assert.ok(geometry.userData.overviewCount > 0 && geometry.userData.overviewCount < geometry.index.count);
  geometry.dispose();
  material.dispose();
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

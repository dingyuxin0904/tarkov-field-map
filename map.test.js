import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { once } from "node:events";
import { build } from "vite";
import { readCapture, project, unproject, containsPosition, floorAt, width, height, floors, landmarks } from "./map.js";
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

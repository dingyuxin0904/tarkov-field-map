import { expect, test } from "@playwright/test";

async function openMap(page) {
  await page.goto("/");
  await page.getByRole("combobox").selectOption("en");
  await expect(page.getByRole("status")).toHaveText("Drag to pan · Scroll to zoom", { timeout: 15000 });
  await expect(page.locator("#chart")).toHaveAttribute("data-mode", "3d");
}

test("switches languages on a small screen and retains floor, pins and selection", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("lang", "zh-CN");
  await expect(page).toHaveTitle("工厂 · 塔科夫战术地图");
  await expect(page.getByRole("combobox", { name: "界面语言" })).toHaveValue("zh-CN");
  await page.getByRole("button", { name: "添加标记" }).click();
  await page.locator("#chart").press("Enter");
  await page.getByRole("button", { name: "地图图层" }).click();
  await expect(page.getByRole("heading", { name: "工厂", exact: true })).toBeVisible();
  await page.getByRole("textbox").fill("3号门");
  await page.locator(".result-row").click();
  await expect(page.locator(".sidebar")).toBeHidden();
  await expect(page.getByRole("status")).toHaveText("3 号门 · 一层");
  await expect(page.locator("#pins button")).toHaveAccessibleName("标记 1");
  await page.getByRole("combobox").selectOption("en");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page).toHaveTitle("Factory · Tarkov Field Map");
  await expect(page.getByRole("status")).toHaveText("Gate 3 · Ground floor");
  await expect(page.locator("#pins button")).toHaveAccessibleName("Pin 1");
  await page.reload();
  await expect(page.getByRole("combobox", { name: "Language" })).toHaveValue("en");
  await page.getByRole("combobox").selectOption("zh-CN");
  await page.reload();
  await expect(page.getByRole("combobox", { name: "界面语言" })).toHaveValue("zh-CN");
});

test("reviews screenshots and explains invalid filenames in Chinese", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".markers")).toBeVisible();
  await page.getByRole("button", { name: "截图定位" }).click();
  const dialog = page.getByRole("dialog", { name: "查看截图位置" });
  const submit = dialog.getByRole("button", { name: "在工厂地图上显示" });
  await dialog.getByLabel("截图文件名").fill("inventory.png");
  await submit.click();
  await expect(dialog.getByRole("alert")).toContainText("未识别到对局坐标");
  await dialog.getByRole("button", { name: "使用示例" }).click();
  await submit.click();
  await expect(page.locator("#capture-time")).toContainText("示例");
  await expect(page.getByRole("status")).toHaveText("截图时间 14:28 · 一层");
  await page.getByRole("combobox").selectOption("en");
  await expect(page.getByRole("status")).toHaveText("Capture at 14:28 · Ground floor");
  await expect(page.locator("#fix")).toBeVisible();
});

test("renders 3D, rotates, changes floors and retains 2D pointer and keyboard controls", async ({ page }) => {
  await openMap(page);
  const chart = page.locator("#chart");
  await expect(page.locator("canvas.scene")).toBeVisible();
  const initialAngle = await chart.getAttribute("data-angle");
  const box = await chart.boundingBox();
  const x = box.x + 110, y = box.y + 125;
  await page.mouse.move(x, y);
  await page.mouse.down({ button: "right" });
  await page.mouse.move(x + 120, y + 40, { steps: 3 });
  await page.mouse.up({ button: "right" });
  await expect(chart).not.toHaveAttribute("data-angle", initialAngle);
  await chart.press("Home");
  await expect(chart).toHaveAttribute("data-angle", initialAngle);
  await page.keyboard.down("Alt");
  await page.mouse.wheel(0, -120);
  await page.keyboard.up("Alt");
  await expect(page.getByRole("button", { name: "Second floor", exact: true })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "2D view" }).click();
  await expect(page.locator("#art #Second_Floor")).toBeVisible();
  await expect(page.locator("#art #Basement")).toBeHidden();
  await page.getByRole("button", { name: "Tunnels", exact: true }).click();
  await expect(page.locator("#art #Basement")).toBeVisible();
  await expect(page.locator("#art #Ground_Floor")).toHaveCSS("opacity", "0.2");
  const plan = page.locator("svg.plan");
  const initialView = await plan.getAttribute("viewBox");
  // Zoom until the nearby bunker label no longer crowds the Pit landmark.
  await page.getByRole("button", { name: "Zoom in" }).click();
  await chart.getByRole("button", { name: "Pit", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Pit · Tunnels");
  await expect(plan).not.toHaveAttribute("viewBox", initialView);
  await chart.press("Home");
  await expect(plan).toHaveAttribute("viewBox", initialView);
  await chart.press("ArrowLeft");
  await expect(plan).not.toHaveAttribute("viewBox", initialView);
  await page.getByRole("button", { name: "Fit map" }).click();
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 40, y + 25, { steps: 3 });
  await page.mouse.up();
  await expect(plan).not.toHaveAttribute("viewBox", initialView);
  const beforeWheel = await plan.getAttribute("viewBox");
  await page.mouse.wheel(0, -120);
  await expect(plan).not.toHaveAttribute("viewBox", beforeWheel);
  await page.getByRole("button", { name: "3D view" }).click();
  await expect(chart).toHaveAttribute("data-mode", "3d");
  await expect(chart).toHaveAccessibleName("Factory floor plan · Tunnels");
});

test("renders each 3D level and switches hardware detail at inspection scale", async ({ page }) => {
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", message => {
    if (message.type() === "error") errors.push(message.text());
  });
  // Count triangles submitted by the real renderer, including the first frame
  // after a floor change. No production debug API or GPU pixel readback needed.
  await page.addInitScript(() => {
    const gl = WebGL2RenderingContext.prototype;
    const draw = gl.drawElements;
    window.indexCounts = [];
    gl.drawElements = function (mode, count, ...args) {
      if (mode === this.TRIANGLES) window.indexCounts.push(count);
      return draw.call(this, mode, count, ...args);
    };
  });
  await openMap(page);
  const chart = page.locator("#chart");
  const largestBatch = () => page.evaluate(() => Math.max(0, ...window.indexCounts));
  const reset = () => page.evaluate(() => { window.indexCounts.length = 0; });
  await expect.poll(largestBatch).toBeGreaterThan(0);
  const overview = await largestBatch();
  await reset();
  for (let i = 0; i < 9; i++) await chart.press("+");
  await expect(chart).toHaveAttribute("data-zoom", "12");
  await expect(page.getByRole("button", { name: "Zoom in" })).toBeDisabled();
  await expect.poll(largestBatch).toBeGreaterThan(overview);
  for (const name of ["Third floor", "Second floor", "Tunnels", "Ground floor"]) {
    await reset();
    await page.getByRole("button", { name, exact: true }).click();
    await expect(chart).toHaveAccessibleName("Factory floor plan · " + name);
    await expect.poll(largestBatch).toBeGreaterThan(0);
    await expect(chart).toHaveAttribute("data-mode", "3d");
  }
  await reset();
  await chart.press("Home");
  await expect.poll(largestBatch).toBe(overview);
  expect(errors).toEqual([]);
});

test("filters layers and navigates from search results to exits, transits and resources", async ({ page }) => {
  await openMap(page);
  const markers = page.locator(".marker");
  const search = page.getByRole("textbox");
  const results = page.locator(".result-row");
  const card = page.locator(".point-card");
  await expect(page.locator(".marker.exit")).toHaveCount(4);
  await page.getByRole("button", { name: "Hide Extractions" }).click();
  await expect(page.locator(".marker.exit")).toHaveCount(0);
  await page.getByRole("button", { name: "Show all" }).click();
  await page.getByRole("button", { name: "Hide all" }).click();
  await expect(markers).toHaveCount(0);
  await page.locator(".layer-row .row").filter({ hasText: "Extractions" }).click();
  await expect(results).toHaveCount(8);
  await results.filter({ hasText: "Office Window" }).click();
  await expect(card).toContainText("Scav");
  await expect(card).toContainText("Third floor");
  await expect(markers).toHaveCount(1);
  await page.getByRole("button", { name: "Back", exact: true }).click();
  await search.fill("The Lab");
  await results.click();
  await expect(card).toContainText("access keycard");
  await expect(card).toContainText("Tunnels");
  await search.fill("Medical bag");
  await results.first().click();
  await expect(card).toContainText("Possible container");
  await search.fill("Physical Bitcoin");
  await results.first().click();
  await expect(card).toContainText("Physical Bitcoin");
  await expect(card).toContainText("Possible spawn");
  await search.fill("保险箱");
  await expect(results).toHaveCount(4);
  await expect(page.locator(".result-row").filter({ hasText: "Drawer" })).toHaveCount(0);
  await search.fill("Drawer");
  await expect(results).toHaveCount(2);
  await results.filter({ hasText: "× 4" }).first().click();
  await expect(card).toContainText("Drawer × 4");
  await search.fill("missing-item");
  await expect(page.locator(".empty-state")).toHaveText("No results");
});

test("uses world coordinates for marker detail, search, and saved pins", async ({ page }) => {
  await openMap(page);
  const detail = page.locator(".coords-action");
  await page.getByRole("button", { name: "Gate 3", exact: true }).click();
  await expect(detail).toHaveText("X 58.7 · Z 60.9");
  await page.getByRole("button", { name: "Add pin here" }).click();
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("tarkov-field-map.factory.pins.v1")));
  expect(saved).toEqual([{ x: 58.71, z: 60.87, floor: 1 }]);
  await page.getByRole("textbox").fill("gate 3");
  await page.locator(".result-row").click();
  await expect(detail).toHaveText("X 58.7 · Z 60.9");
  await page.locator("#pins button").click();
  await page.getByRole("button", { name: "Remove pin" }).click();
  await expect(page.locator("#pins button")).toHaveCount(0);
});

test("falls back to the interactive plan without WebGL", async ({ page }) => {
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return type === "webgl2" ? null : getContext.call(this, type, ...args);
    };
  });
  await page.goto("/");
  await expect(page.locator("#art #Ground_Floor")).toBeVisible();
  await expect(page.locator("#chart")).toHaveAttribute("data-mode", "2d");
  await expect(page.getByRole("button", { name: "三维视图" })).toBeDisabled();
  await page.getByRole("button", { name: "3 号门", exact: true }).click();
  await expect(page.locator(".point-card")).toContainText("PMC / Scav");
});

test("reviews a filename locally and preserves the last valid capture on errors", async ({ page }) => {
  await openMap(page);
  const requested = [];
  page.on("request", request => requested.push(request.url()));
  const review = page.getByRole("button", { name: "Review capture" });
  const submit = page.getByRole("button", { name: "Show on Factory map" });
  await review.click();
  await page.getByRole("button", { name: "Use sample" }).click();
  await submit.click();
  await expect(page.locator("#capture-time")).toContainText("Sample · 2026-01-12");
  const filename = "2026-02-03[07-09]_12.25, -1.50, -28.75_0, 0, 0, 1_12.00 (0).png";
  await review.click();
  await page.locator("#file").setInputFiles({ name: filename, mimeType: "image/png", buffer: Buffer.alloc(0) });
  await submit.click();
  await expect(page.getByRole("button", { name: "Tunnels", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("#coord-z")).toHaveText("-28.75");
  await expect(page.locator("#fix")).toBeVisible();
  await review.click();
  for (const [invalid, message] of [["inventory.png", "no recognized raid coordinates"], [filename.replace("12.25", "999"), "outside the Factory map"]]) {
    await page.getByLabel("Screenshot filename", { exact: true }).fill(invalid);
    await submit.click();
    await expect(page.getByRole("alert")).toContainText(message);
    await expect(page.locator("#coord-x")).toHaveText("12.25");
  }
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Third floor", exact: true }).click();
  await expect(page.locator("#fix")).toHaveCount(0);
  await page.locator(".refocus").click();
  await expect(page.locator("#fix")).toBeVisible();
  expect(requested).toEqual([]);
});

test("restores existing personal pins and persists edits by floor", async ({ page }) => {
  const key = "tarkov-field-map.factory.pins.v1";
  await page.addInitScript(key => {
    if (localStorage.getItem(key) === null) {
      localStorage.setItem(key, JSON.stringify([{ x: 21, z: 39, floor: 1 }, { x: -1, z: 16, floor: 0 }]));
    }
  }, key);
  await openMap(page);
  const pins = page.locator("#pins button");
  await expect(pins).toHaveCount(1);
  const place = page.getByRole("button", { name: "Place pin" });
  await place.click();
  await page.locator("#chart").press("Enter");
  await expect(pins).toHaveCount(2);
  await page.reload();
  await expect(pins).toHaveCount(2);
  await page.getByRole("button", { name: "Undo pin" }).click();
  await expect(pins).toHaveCount(1);
  await page.getByRole("button", { name: "Tunnels", exact: true }).click();
  await page.getByRole("button", { name: "Undo pin" }).click();
  await expect(pins).toHaveCount(0);
  await place.click();
  await page.locator("#chart").click();
  await expect(pins).toHaveCount(1);
  await page.getByRole("button", { name: "Ground floor", exact: true }).click();
  await expect(pins).toHaveCount(1);
  await place.click();
  await page.keyboard.press("Escape");
  await expect(place).toHaveAttribute("aria-pressed", "false");
});

import { expect, test } from "@playwright/test";

async function openMap(page) {
  await page.goto("/");
  await page.getByRole("combobox").selectOption("en");
  await expect(page.getByRole("status")).toHaveText("Drag to pan · Scroll to zoom", { timeout: 15000 });
  await expect(page.locator("#art #Ground_Floor")).toBeVisible();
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

test("changes floors and supports pointer and keyboard navigation", async ({ page }) => {
  await openMap(page);
  const chart = page.locator("#chart");
  const box = await chart.boundingBox();
  const x = box.x + 110, y = box.y + 125;
  await page.mouse.move(x, y);
  await page.keyboard.down("Alt");
  await page.mouse.wheel(0, -120);
  await page.keyboard.up("Alt");
  await expect(page.getByRole("button", { name: "Second floor", exact: true })).toHaveAttribute("aria-pressed", "true");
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
  await expect(chart).toHaveAccessibleName("Factory floor plan · Tunnels");
});

test("renders the original SVG walls and obstacles on each floor with a single plan request", async ({ page }) => {
  const plans = [];
  page.on("request", request => {
    if (new URL(request.url()).pathname.endsWith("/factory.svg")) plans.push(request.url());
  });
  await openMap(page);
  await expect(page.locator("canvas, .switch")).toHaveCount(0);
  const chart = page.locator("#chart");
  const plan = chart.locator("svg.plan");
  const initial = await plan.getAttribute("viewBox");
  for (const [name, layer, walls] of [
    ["Ground floor", "Ground_Floor", "Wall"],
    ["Second floor", "Second_Floor", "Wall-2"],
    ["Third floor", "Third_Floor", "Wall-3"],
    ["Tunnels", "Basement", "Wall-b"],
  ]) {
    await page.getByRole("button", { name, exact: true }).click();
    const active = plan.locator("#" + layer);
    await expect(active).toHaveCSS("opacity", "1");
    // Horizontal and vertical paths can have a zero-area bounding box.
    // Check visibility on the group and inspect the actual painted paths.
    const group = active.locator("#" + walls);
    await expect(group).toBeVisible();
    const paint = await group.locator("path").evaluateAll(paths => paths
      .filter(path => path.getTotalLength() > 0)
      .map(path => {
        const style = getComputedStyle(path);
        return { filled: style.fill !== "none", stroked: style.stroke !== "none" && parseFloat(style.strokeWidth) > 0 };
      }));
    expect(paint.length).toBeGreaterThan(0);
    if (walls === "Wall-b") expect(paint.every(path => path.filled)).toBe(true);
    else expect(paint.every(path => !path.filled && path.stroked)).toBe(true);
    await expect(plan).toHaveAttribute("viewBox", initial);
  }
  expect(plans).toHaveLength(1);
  for (let i = 0; i < 9; i++) await chart.press("+");
  await expect(chart).toHaveAttribute("data-zoom", "12");
  await expect(page.getByRole("button", { name: "Zoom in" })).toBeDisabled();
  await chart.press("Home");
  await expect(plan).toHaveAttribute("viewBox", initial);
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

test("keeps extraction labels, counts, search and selection in sync across sides", async ({ page }) => {
  await openMap(page);
  const filters = page.getByRole("group", { name: "Exit faction" });
  const side = name => filters.locator('[data-faction="' + name + '"]');
  const results = page.locator(".result-row");
  const exits = page.locator(".marker.exit");
  await page.locator(".layer-row .row").filter({ hasText: "Extractions" }).click();
  await side("Scav").click();
  await expect(results).toHaveCount(4);
  await expect(exits).toHaveCount(1);
  await expect(exits).toHaveAccessibleDescription("PMC / Scav");
  await expect(exits.locator(".exit-badge")).toHaveText("PMC / Scav");
  await results.filter({ hasText: "Office Window" }).click();
  await expect(page.locator(".point-card .faction")).toHaveText("Scav");
  await side("PMC").click();
  await expect(page.locator(".point-card")).toHaveCount(0);
  await expect(exits).toHaveCount(0);
  await expect(results).toHaveCount(6);
  await page.getByRole("textbox").fill("office window");
  await expect(results).toHaveCount(0);
  await page.getByRole("textbox").fill("3号门");
  await results.click();
  await expect(page.locator(".coords-action")).toHaveText("X 58.4 · Z 63.3");
  await side("Scav").click();
  await expect(page.locator(".coords-action")).toHaveText("X 58.7 · Z 60.9");
  await side("All").click();
  await page.getByRole("textbox").fill("");
  await expect(results).toHaveCount(8);
  await results.filter({ hasText: "Smugglers" }).click();
  await expect(page.locator(".point-card")).toContainText("Scav?");
  await expect(page.locator(".point-card")).toContainText("Ark");
  await page.getByRole("combobox").selectOption("zh-CN");
  await expect(page.locator(".point-card")).toContainText("纸条");
  await expect(page.locator(".exit-filter")).toContainText("撤离阵营");
});

test("registers the detail overlay with each floor and keeps it visible without POIs", async ({ page }) => {
  await openMap(page);
  await page.getByRole("button", { name: "Hide all" }).click();
  await page.locator(".map-key summary").click();
  await expect(page.locator(".map-key")).toContainText("Vault opening");
  const overlay = page.locator(".factory-details");
  for (const [floor, id, locks, special] of [
    ["Ground floor", "Ground_Floor", 1, "breach"],
    ["Tunnels", "Basement", 2, "locked"],
    ["Second floor", "Second_Floor", 0, "drop"],
    ["Third floor", "Third_Floor", 1, "breach"],
  ]) {
    await page.getByRole("button", { name: floor, exact: true }).click();
    await expect(overlay).toHaveAttribute("data-layer", id);
    await expect(overlay.locator(".wall")).toBeVisible();
    await expect(overlay.locator(".locked")).toHaveCount(locks);
    await expect(overlay.locator("." + special).first()).toBeVisible();
    await page.locator("#chart").press("+");
    const aligned = await overlay.evaluate(el => {
      const base = document.querySelector("#art #svg176").getScreenCTM();
      const layer = el.getScreenCTM();
      return ["a", "b", "c", "d", "e", "f"].every(key => Math.abs(base[key] - layer[key]) < 0.001);
    });
    expect(aligned).toBe(true);
  }
});

test("keeps exit badges clear of controls on narrow screens", async ({ page }) => {
  for (const [width, height] of [[854, 700], [320, 580], [667, 375]]) {
    await page.setViewportSize({ width, height });
    await openMap(page);
    for (const [name, count] of [["Ground floor", 4], ["Tunnels", 3], ["Third floor", 1]]) {
      await page.getByRole("button", { name, exact: true }).click();
      const badges = page.locator(".marker.exit .exit-badge");
      await expect(badges).toHaveCount(count);
      const unobstructed = await badges.evaluateAll(elements => elements.every(element => {
        const box = element.getBoundingClientRect();
        return [box.left + 1, box.right - 1].every(x =>
          document.elementFromPoint(x, box.top + box.height / 2)?.closest(".exit-badge") === element);
      }));
      expect(unobstructed, name + " at width " + width).toBe(true);
    }
  }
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

test("shows the plan directly in Chinese without view mode controls", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#art #Ground_Floor")).toBeVisible();
  await expect(page.getByRole("button", { name: /三维视图|平面视图|方向复位/ })).toHaveCount(0);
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

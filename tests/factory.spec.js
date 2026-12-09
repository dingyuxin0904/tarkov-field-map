import { expect, test } from "@playwright/test";

async function openMap(page) {
  await page.goto("/");
  await page.getByRole("combobox").selectOption("en");
  await expect(page.getByRole("status")).toHaveText("Drag to pan · Scroll to zoom");
}

test("switches map labels in place and remembers the language after reload", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("lang", "zh-CN");
  await expect(page).toHaveTitle("工厂 · 塔科夫战术地图");
  await expect(page.getByRole("heading", { name: "工厂", exact: true })).toBeVisible();
  await expect(page.getByRole("combobox", { name: "界面语言" })).toHaveValue("zh-CN");
  await page.getByRole("button", { name: "地下隧道" }).click();
  await page.getByRole("button", { name: "添加标记" }).click();
  await page.locator("#chart").press("Enter");
  await page.getByRole("button", { name: "地坑" }).click();
  await expect(page.getByRole("status")).toHaveText("地坑 · 地下隧道");
  await expect(page.locator("#labels text")).toContainText(["地坑", "地下藏匿点"]);
  await expect(page.locator("#pins title")).toHaveText("标记 1");
  await page.getByRole("combobox").selectOption("en");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page).toHaveTitle("Factory · Tarkov Field Map");
  await expect(page.getByRole("status")).toHaveText("Pit · Tunnels");
  await expect(page.locator("#pins title")).toHaveText("Pin 1");
  await expect(page.getByRole("img", { name: "Factory floor plan · Tunnels" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("combobox", { name: "Language" })).toHaveValue("en");
  await page.getByRole("combobox").selectOption("zh-CN");
  await page.reload();
  await expect(page.getByRole("combobox", { name: "界面语言" })).toHaveValue("zh-CN");
});

test("reviews screenshots and explains invalid filenames in Chinese", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "查看截图位置" }).click();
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
  await expect(page.locator("#fix circle")).toHaveCount(2);
});

test("switches SVG floors and navigates with landmarks, pointer and keyboard", async ({ page }) => {
  await openMap(page);
  const chart = page.locator("#chart");
  await expect(page.locator("#art #Ground_Floor")).toBeVisible();
  await expect(page.locator("#art #Basement")).toBeHidden();
  await page.getByRole("button", { name: "Tunnels", exact: true }).click();
  await expect(page.locator("#art #Basement")).toBeVisible();
  await expect(page.locator("#art #Ground_Floor")).toHaveCSS("opacity", "0.2");
  // Floor-specific sidebar content can change the dimensions of the fitted view.
  await page.getByRole("button", { name: "Fit map" }).click();
  const initialView = await chart.getAttribute("viewBox");
  await page.getByRole("button", { name: "Pit", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Pit · Tunnels");
  await expect(chart).not.toHaveAttribute("viewBox", initialView);
  await chart.press("Home");
  await expect(chart).toHaveAttribute("viewBox", initialView);
  await chart.press("ArrowLeft");
  await expect(chart).not.toHaveAttribute("viewBox", initialView);
  await page.getByRole("button", { name: "Fit map" }).click();
  const box = await chart.boundingBox();
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 40, y + 25, { steps: 3 });
  await page.mouse.up();
  await expect(chart).not.toHaveAttribute("viewBox", initialView);
  const beforeWheel = await chart.getAttribute("viewBox");
  await page.mouse.wheel(0, -120);
  await expect(chart).not.toHaveAttribute("viewBox", beforeWheel);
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
  await expect(page.locator("#fix circle")).toHaveCount(2);
  await review.click();
  for (const [invalid, message] of [["inventory.png", "no recognized raid coordinates"], [filename.replace("12.25", "999"), "outside the Factory map"]]) {
    await page.getByLabel("Screenshot filename", { exact: true }).fill(invalid);
    await submit.click();
    await expect(page.getByRole("alert")).toContainText(message);
    await expect(page.locator("#coord-x")).toHaveText("12.25");
  }
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Third floor", exact: true }).click();
  await expect(page.locator("#fix circle")).toHaveCount(0);
  await page.getByRole("button", { name: "Locate capture" }).click();
  await expect(page.locator("#fix circle")).toHaveCount(2);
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
  const pins = page.locator("#pins circle");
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

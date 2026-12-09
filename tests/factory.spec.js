import { expect, test } from "@playwright/test";

async function openMap(page) {
  await page.goto("/");
  await expect(page.getByRole("status")).toHaveText("Drag to pan · Scroll to zoom");
}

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

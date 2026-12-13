import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import { catalog } from "../src/catalog.js";

const tileHost = "https://assets.tarkov.dev/maps/**";
const mockTile = route => route.fulfill({
  contentType: "image/svg+xml",
  body: '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256"/></svg>',
});

async function ready(page, key) {
  await expect(page.locator("#art")).toHaveAttribute("data-map", key);
  await expect(page.locator(".markers")).toBeAttached();
}

async function switchTo(page, key) {
  await page.locator(".map-switch").click();
  await expect(page.locator(".map-grid a")).toHaveCount(13);
  await page.locator('.map-grid a[href="#' + key + '"]').click();
  await ready(page, key);
}

for (const [group, entries] of [catalog.slice(1, 6), catalog.slice(6, 12), catalog.slice(12)].entries()) {
  test("opens every map, level and sample capture, group " + (group + 1), async ({ page }) => {
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    await page.route(tileHost, mockTile);
    await page.goto("/");
    await ready(page, "factory");
    for (const { key, zh } of entries) {
      const data = JSON.parse(readFileSync(new URL("../src/atlas/" + key + ".json", import.meta.url)));
      await switchTo(page, key);
      await expect(page.locator("h1")).toHaveText(zh);
      await expect(page.locator(".exit-filter small").first()).toHaveText(String(data.exits.length));
      for (const [index, floor] of data.floors.entries()) {
        if (data.floors.length > 6) {
          await page.locator(".deck-picker select").selectOption(String(index));
        } else if (data.floors.length > 1) {
          await page.locator("#floors button").nth(data.floors.length - 1 - index).click();
        }
        if (floor.schematic) {
          await expect(page.locator(".access-plan .site")).toHaveCount(data.details.filter(p => p.code === floor.code).length);
          await expect(page.locator(".plan-tag")).toBeVisible();
          await expect(page.locator(".tile-floor")).toHaveCount(0);
        } else if (floor.tiles) {
          const image = page.locator(".tile-floor image").first();
          await expect(image).toBeAttached();
          expect(await image.evaluate(el => el.href.baseVal)).toContain("/maps/" + floor.tiles + "/");
          await expect(page.locator(".tile-warning")).toHaveCount(0);
        } else {
          await expect(page.locator("#art > svg > g#" + floor.id)).toBeVisible();
          await expect(page.locator("#art > svg > g#" + floor.id)).toHaveCSS("opacity", "1");
          await expect(page.locator(".tile-floor")).toHaveCount(0);
        }
      }
      await page.locator("#review-button").click();
      await page.locator("#sample").click();
      await page.locator("#capture-form .accent").click();
      await expect(page.locator("#fix")).toBeVisible();
      await expect(page.locator("#coord-x")).toHaveText(data.exits[0].x.toFixed(2));
    }
    expect(errors).toEqual([]);
  });
}

test("keeps pins by location and capture history only for the current page session", async ({ page }) => {
  await page.goto("/#woods");
  await ready(page, "woods");
  await page.locator(".pin-tools button").first().click();
  await page.locator("#chart").press("Enter");
  await expect(page.locator("#pins button")).toHaveCount(1);
  await page.locator("#review-button").click();
  await page.locator("#sample").click();
  await page.locator("#capture-form .accent").click();
  await expect(page.locator("#fix")).toBeVisible();
  await switchTo(page, "factory");
  await expect(page.locator("#pins button, #fix")).toHaveCount(0);
  await page.goBack();
  await ready(page, "woods");
  await expect(page.locator("#fix")).toBeVisible();
  await page.reload();
  await ready(page, "woods");
  await expect(page.locator("#pins button")).toHaveCount(1);
  await expect(page.locator("#fix")).toHaveCount(0);
});

test("supports bilingual search, side filters and following a transit", async ({ page }) => {
  await page.goto("/#customs");
  await ready(page, "customs");
  const input = page.locator(".search-wrap input");
  await input.fill("大红仓");
  await expect(page.locator(".result-row").first()).toContainText("大红仓");
  await page.locator(".language select").selectOption("en");
  await expect(page.locator(".result-row").first()).toContainText("Big Red");
  await input.clear();
  await page.locator(".layer-row .row").first().click();
  for (const [side, count] of [["PMC", 12], ["Scav", 17]]) {
    await page.locator('.exit-filter [data-faction="' + side + '"]').click();
    await expect(page.locator(".result-row")).toHaveCount(count);
    await expect(page.locator('.result-row .faction[data-faction*="' + side + '"]')).toHaveCount(count);
  }
  await page.locator(".result-heading button").click();
  await page.locator(".layer-row .row").nth(1).click();
  await page.locator(".result-row").first().click();
  const link = page.locator(".destination");
  const target = await link.getAttribute("href");
  await link.click();
  await ready(page, target.slice(1));
  await switchTo(page, "the-lab");
  await page.locator('.exit-filter [data-faction="Scav"]').click();
  await expect(page.locator(".marker.exit")).toHaveCount(0);
  await expect(page.locator(".layer-row small").first()).toHaveText("0");
  await expect(page.locator("h1")).toHaveText("The Lab");
});

test("recovers from tile outages and exposes map selection on narrow screens", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 740 });
  await page.route(tileHost, route => route.abort());
  await page.goto("/#the-labyrinth");
  await ready(page, "the-labyrinth");
  await expect(page.locator(".tile-warning")).toContainText("仍可查询点位");
  await expect(page.locator(".marker.exit")).toHaveCount(2);
  await switchTo(page, "streets-of-tarkov");
  await expect(page.locator(".tile-warning")).toHaveCount(0);
  await expect(page.locator(".map-switch")).toContainText("塔科夫街区");
  await page.locator(".mobile-layers").click();
  await expect(page.locator("h1")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
});

test("shows a local fallback for Labs and frames compact floors without undoing manual zoom", async ({ page }) => {
  await page.route(tileHost, route => route.abort());
  await page.goto("/#the-lab");
  await ready(page, "the-lab");
  await expect(page.locator(".tile-warning")).toContainText("本地示意图");
  await expect(page.locator("#art #First_Level")).toBeVisible();
  await switchTo(page, "shoreline");
  const chart = page.locator("#chart");
  const level = code => page.locator("#floors button").filter({ hasText: code });
  await level("2F").click();
  expect(Number(await chart.getAttribute("data-zoom"))).toBeGreaterThan(2);
  await level("1F").click();
  await expect(chart).toHaveAttribute("data-zoom", "1");
  await chart.press("+");
  await level("3F").click();
  await expect(chart).toHaveAttribute("data-zoom", "1.35");
});

test("uses optional online details only by request and keeps the vector plan on failure", async ({ page }) => {
  let requests = 0;
  await page.route(tileHost, route => { requests++; return route.abort(); });
  await page.goto("/#ground-zero");
  await ready(page, "ground-zero");
  expect(requests).toBe(0);
  const detail = page.locator(".detail-toggle");
  await detail.click();
  await expect(page.locator(".tile-floor")).toHaveAttribute("visibility", "hidden");
  await expect(page.locator(".tile-warning")).toBeVisible();
  expect(requests).toBeGreaterThan(0);
  await expect(page.locator("#art > svg > g:visible").first()).toBeVisible();
  await detail.click();
  await expect(page.locator(".tile-floor, .tile-warning")).toHaveCount(0);
  await page.route(tileHost, mockTile);
  await detail.click();
  await expect(page.locator(".tile-floor")).toHaveAttribute("visibility", "visible");
});

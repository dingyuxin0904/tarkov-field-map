import { test, expect } from "@playwright/test";

const filename = (minute, x) => "2026-12-13[11-" + minute + "]_" + x + ", 1.50, 39.00_0, 0, 0, 1_15.00 (0).png";
const inputs = [filename(11, 12), filename(12, 17), "inventory.png", filename(13, 8000)];

test("reads only on request, orders by game time and releases the selected folder", async ({ page }) => {
  await page.addInitScript(names => {
    window.scans = 0;
    window.entries = names;
    window.showDirectoryPicker = async options => {
      window.pickerOptions = options;
      return {
        name: "Screenshots",
        async *values() {
          window.scans++;
          yield { name: "subfolder", kind: "directory" };
          for (const name of window.entries) {
            yield { name, kind: "file", getFile: async () => ({ lastModified: 1 }) };
          }
        },
      };
    };
  }, inputs);
  await page.goto("/");
  await page.locator("#review-button").click();
  await page.locator("#choose-folder").click();
  await expect(page.locator(".batch-bar")).toContainText("11:12");
  await expect(page.locator(".batch-bar")).toContainText("跳过 2");
  expect(await page.evaluate(() => window.pickerOptions.mode)).toBe("read");
  await page.locator(".batch-bar button").first().click();
  await expect(page.locator("#coord-x")).toHaveText("12.00");
  await page.clock.install();
  await page.evaluate(name => window.entries.push(name), filename(18, 23));
  await page.clock.fastForward(20000);
  expect(await page.evaluate(() => window.scans)).toBe(1);
  await expect(page.locator(".batch-bar")).toContainText("11:11");
  await page.locator("#review-button").click();
  await page.locator("#rescan").click();
  await expect(page.locator(".batch-bar")).toContainText("11:18");
  expect(await page.evaluate(() => window.scans)).toBe(2);
  await page.locator(".batch-bar button").last().click();
  await expect(page.locator("#fix, .capture-summary, .batch-bar")).toHaveCount(0);
  await page.locator("#review-button").click();
  await page.getByText("解除绑定").click();
  await expect(page.locator("#rescan")).toHaveCount(0);
});

test("multi-select works without folder access and a failed import preserves the last result", async ({ page }) => {
  await page.goto("/");
  const choose = async names => {
    await page.locator("#review-button").click();
    await page.locator("#file").setInputFiles(names.map(name => ({
      name, mimeType: "image/png", buffer: Buffer.alloc(0),
    })));
  };
  await choose(inputs);
  await expect(page.locator("#coord-x")).toHaveText("17.00");
  await choose(["inventory.png", "unknown.png"]);
  await expect(page.locator("#error")).not.toBeEmpty();
  await page.locator("#close").click();
  await expect(page.locator("#coord-x")).toHaveText("17.00");
  await page.reload();
  await expect(page.locator(".markers")).toBeAttached();
  await expect(page.locator("#fix, .batch-bar")).toHaveCount(0);
});

test("a separate reference document navigates independently without the review marker", async ({ page }) => {
  // Use a second document in CI, including headless browsers without a PiP window manager.
  await page.addInitScript(() => {
    Object.defineProperty(window, "documentPictureInPicture", { value: {
      async requestWindow() {
        const frame = document.createElement("iframe");
        frame.style = "position:fixed;bottom:0;right:0;z-index:1000;width:500px;height:510px";
        document.body.append(frame);
        const pip = frame.contentWindow;
        pip.close = () => {
          pip.dispatchEvent(new Event("pagehide"));
          frame.remove();
        };
        return pip;
      },
    } });
  });
  await page.goto("/#woods");
  await page.locator(".markers").waitFor();
  await page.locator(".reference-toggle").click();
  const pip = page.frameLocator("iframe");
  await expect(pip.locator(".reference-chart #art svg")).toBeVisible();
  await pip.locator("select").first().selectOption("0");
  await expect(pip.locator(".site")).toHaveCount(4);
  await expect(page.locator("#floors button[aria-pressed=true]")).toHaveText("1F");
  await page.locator("#review-button").click();
  await page.locator("#sample").click();
  await page.locator("#capture-form .accent").click();
  await expect(page.locator("#fix")).toBeVisible();
  await expect(pip.locator("#fix, #review")).toHaveCount(0);
  await page.locator(".reference-toggle").click();
  await expect(page.locator("iframe")).toHaveCount(0);
});

test("old pins remain on the surface after adding basement layers", async ({ page }) => {
  await page.addInitScript(() => {
    for (const key of ["woods", "lighthouse"]) {
      localStorage.setItem("tarkov-field-map." + key + ".pins.v1", JSON.stringify([{ floor: 0, x: 5, z: 5 }]));
    }
  });
  for (const key of ["woods", "lighthouse"]) {
    await page.goto("/#" + key);
    await expect(page.locator("#art")).toHaveAttribute("data-map", key);
    await expect(page.locator("#pins button")).toHaveCount(1);
    await page.locator(".layer-row .row").filter({ hasText: "门与通道" }).click();
    await page.locator(".result-row").filter({ hasText: key === "woods" ? "ZB-014" : "大别墅地下二层" }).click();
    await expect(page.locator(".site").first()).toBeAttached();
    await expect(page.locator("#pins button")).toHaveCount(0);
    await expect(page.locator(".point-card")).toContainText("局部示意图");
    await expect(page.locator("#chart")).not.toHaveAttribute("data-zoom", "1");
  }
});

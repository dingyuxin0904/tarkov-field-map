import { test, expect } from "@playwright/test";

const filename = (minute, x) => "2026-12-13[11-" + minute + "]_" + x + ", 1.50, 39.00_0, 0, 0, 1_15.00 (0).png";
const inputs = [filename(11, 12), filename(12, 17), "inventory.png", filename(13, 8000)];

async function provideDirectory(page) {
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
}

test("reads only on request, orders by game time and releases the selected folder", async ({ page }) => {
  await provideDirectory(page);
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

async function provideReferenceDocument(page) {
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
}

test("a separate reference document navigates independently without the review marker", async ({ page }) => {
  await provideReferenceDocument(page);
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

test("records one shortcut, ignores typing and repeats, and forgets the folder at reload", async ({ page }) => {
  await provideDirectory(page);
  await page.goto("/");
  const key = page.locator("#review-key");
  await page.locator("#review-button").click();
  await key.click();
  await page.keyboard.press("ArrowRight");
  await expect(key).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("Escape");
  await expect(key).toHaveAttribute("aria-pressed", "false");
  await key.click();
  await page.keyboard.press("Shift+r");
  await expect(key).toHaveText("Shift + R");
  await page.locator("#choose-folder").click();
  await expect(page.locator(".batch-bar")).toContainText("11:12");
  const scans = () => page.evaluate(() => window.scans);
  await page.evaluate(name => window.entries.push(name), filename(17, 29));
  await page.locator(".search-wrap input").press("Shift+r");
  await page.locator("#chart").press("r");
  expect(await scans()).toBe(1);
  await page.keyboard.down("Shift");
  await page.keyboard.down("r");
  await expect(page.locator(".batch-bar")).toContainText("11:17");
  await page.keyboard.down("r");
  await page.keyboard.up("r");
  await page.keyboard.up("Shift");
  expect(await scans()).toBe(2);
  await page.reload();
  await page.locator("#chart").press("Shift+r");
  await expect(key).toHaveText("Shift + R");
  expect(await scans()).toBe(0);
  await page.locator(".shortcut-row button").last().click();
  await page.locator("#close").click();
  await page.locator("#chart").press("Shift+r");
  await expect(page.locator("#review")).not.toBeVisible();
});

test("shared post-raid captures follow the selected floor and clear in both windows", async ({ page }) => {
  await provideDirectory(page);
  await provideReferenceDocument(page);
  await page.goto("/");
  await page.locator("#review-button").click();
  await page.locator("#review-key").click();
  await page.keyboard.press("F8");
  await page.locator("#share-review").check();
  await page.locator("#choose-folder").click();
  await expect(page.locator(".batch-bar")).toContainText("11:12");
  await page.locator(".reference-toggle").click();
  const pip = page.frameLocator("iframe");
  await expect(pip.locator("#fix")).toBeVisible();
  await expect(pip.locator(".review-focus")).toContainText("11:12");
  await pip.locator("select").first().selectOption("0");
  await expect(pip.locator("#fix")).toHaveCount(0);
  await pip.locator(".review-focus").click();
  await expect(pip.locator("#fix")).toBeVisible();
  await page.evaluate(name => window.entries.push(name), filename(24, 25).replace("1.50", "-4.00"));
  await pip.locator(".reference-chart").press("F8");
  await expect(page.locator("#coord-x")).toHaveText("25.00");
  await expect(pip.locator(".review-focus")).toContainText("11:24");
  await expect(pip.locator(".toast")).toContainText("已定位最新截图");
  await expect(pip.locator(".toast")).toContainText("11:24");
  await expect(pip.locator("select").first()).toHaveValue("0");
  await expect(pip.locator("#fix")).toBeVisible();
  await page.locator(".batch-bar button").first().click();
  await expect(pip.locator(".review-focus")).toContainText("11:12");
  await expect(pip.locator("select").first()).toHaveValue("1");
  await page.locator(".batch-bar button").last().press("Enter");
  await expect(pip.locator("#fix, .review-focus")).toHaveCount(0);
  await expect(page.locator("#fix")).toHaveCount(0);
});

test("shortcut restores the newest valid position even without a newer file", async ({ page }) => {
  await provideDirectory(page);
  await page.goto("/");
  await page.locator("#review-button").click();
  await page.locator("#review-key").click();
  await page.keyboard.press("F8");
  await page.locator("#choose-folder").click();
  const chart = page.locator("#chart");
  const feedback = page.locator(".workspace > .toast");
  await expect(page.locator("#fix")).toBeVisible();
  const initial = await page.locator(".plan").getAttribute("viewBox");
  await chart.press("ArrowLeft");
  await expect(page.locator(".plan")).not.toHaveAttribute("viewBox", initial);
  await chart.press("F8");
  await expect(feedback).toContainText("已是最新位置");
  await expect(feedback).toContainText("11:12");
  await expect(page.locator(".plan")).toHaveAttribute("viewBox", initial);

  // Two different positions within one minute must still move the marker.
  await page.evaluate(name => window.entries.push(name), filename(12, 32).replace("11-12", "11-12-32"));
  await chart.press("F8");
  await expect(page.locator("#coord-x")).toHaveText("32.00");
  await expect(feedback).toContainText("已定位最新截图");
  await expect(feedback).toContainText("一层");
  await page.evaluate(() => { window.entries = ["invalid.png"]; });
  await chart.press("F8");
  await expect(feedback).toContainText("没有找到带有效坐标的游戏截图");
  await expect(page.locator("#coord-x")).toHaveText("32.00");
});

test("folder updates follow new captures on both maps without a shortcut or image reads", async ({ page }) => {
  await provideReferenceDocument(page);
  await page.goto("/");
  // Use a real directory handle scoped to this isolated browser context.
  await page.evaluate(async oldName => {
    const root = await navigator.storage.getDirectory();
    window.folder = await root.getDirectoryHandle("Screenshots", { create: true });
    await window.folder.getFileHandle(oldName, { create: true });
    window.showDirectoryPicker = async options => {
      window.requested = options.mode;
      return window.folder;
    };
  }, filename(11, 11));
  await page.locator(".reference-toggle").click();
  const pip = page.frameLocator("iframe");
  await page.locator("#review-button").click();
  await page.locator("#start-folder-watch").click();
  await expect(page.locator(".watch-bar")).toContainText("等待新截图");
  await expect(page.locator("#fix")).toHaveCount(0);
  await expect(pip.locator(".waiting-for-capture")).toBeVisible();
  expect(await page.evaluate(() => window.requested)).toBe("read");
  const create = name => page.evaluate(async name => {
    await window.folder.getFileHandle(name, { create: true });
  }, name);
  await create("menu.png");
  await create(filename(12, 16));
  await expect(page.locator("#coord-x")).toHaveText("16.00");
  await expect(pip.locator(".review-focus")).toContainText("11:12");
  await create(filename(13, 23).replace("1.50", "-4.00"));
  await expect(page.locator(".watch-bar")).toContainText("11:13");
  await expect(page.locator("#coord-x")).toHaveText("23.00");
  await expect(pip.locator("select").first()).toHaveValue("0");
  await expect(pip.locator("#fix")).toBeVisible();
  await page.locator("#stop-watching").press("Enter");
  await expect(page.locator("#fix, .watch-bar")).toHaveCount(0);
  await expect(pip.locator("#fix")).toHaveCount(0);
  expect(await page.evaluate(async () => {
    const names = [];
    for await (const file of window.folder.values()) names.push(file.name);
    return names.sort();
  })).toEqual(["menu.png", filename(11, 11), filename(12, 16), filename(13, 23).replace("1.50", "-4.00")].sort());
});

test("polling handles empty folders and bursts, then stops on map change", async ({ page }) => {
  await provideDirectory(page);
  await page.goto("/");
  await page.evaluate(() => {
    window.entries = [];
    Object.defineProperty(window, "FileSystemObserver", { value: undefined });
  });
  await page.clock.install();
  await page.locator("#review-button").click();
  await page.locator("#start-folder-watch").click();
  await expect(page.locator(".watch-bar")).toBeVisible();
  await page.evaluate(names => window.entries.push(...names),
    [filename(21, 45), filename(19, 37), "inventory.png", filename(22, 5000)]);
  await page.clock.fastForward(2500);
  await expect(page.locator("#coord-x")).toHaveText("45.00");
  await page.locator("#chart").press("ArrowLeft");
  const view = await page.locator(".plan").getAttribute("viewBox");
  await page.evaluate(name => window.entries.push(name), filename(18, 16));
  await page.clock.fastForward(2500);
  await expect(page.locator(".plan")).toHaveAttribute("viewBox", view);
  await page.evaluate(() => { location.hash = "#woods"; });
  await expect(page.locator("#art")).toHaveAttribute("data-map", "woods");
  await expect(page.locator(".watch-bar")).toHaveCount(0);
  const stoppedAt = await page.evaluate(() => window.scans);
  await page.clock.fastForward(12000);
  expect(await page.evaluate(() => window.scans)).toBe(stoppedAt);
  await page.goBack();
  await expect(page.locator("#art")).toHaveAttribute("data-map", "factory");
  await expect(page.locator("#fix")).toHaveCount(0);
});

test("losing folder access stops automatic updates and drops the handle", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => {
    Object.defineProperty(window, "FileSystemObserver", { value: undefined });
    window.showDirectoryPicker = async () => ({
      name: "Screenshots",
      async *values() {
        if (window.revoked) throw new DOMException("Revoked", "NotAllowedError");
      },
    });
  });
  await page.clock.install();
  await page.locator("#review-button").click();
  await page.locator("#start-folder-watch").click();
  await expect(page.locator(".watch-bar")).toBeVisible();
  await page.evaluate(() => { window.revoked = true; });
  await page.clock.fastForward(2100);
  await expect(page.locator(".watch-bar")).toHaveCount(0);
  await expect(page.locator(".workspace > .toast")).toContainText("目录不可用");
  await page.locator("#review-button").click();
  await expect(page.locator("#rescan")).toHaveCount(0);
});

test("stopping cancels a pending scan and disconnecting releases the folder", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(name => {
    window.FileSystemObserver = class {
      constructor(callback) { window.change = () => callback([{ type: "appeared" }]); }
      observe() {}
      disconnect() { window.disconnected = true; }
    };
    window.showDirectoryPicker = async () => ({
      name: "Screenshots",
      async *values() {
        if (window.added) yield {
          kind: "file", name,
          getFile: () => new Promise(resolve => { window.finish = () => resolve({ lastModified: 1 }); }),
        };
      },
    });
  }, filename(17, 33));
  await page.locator("#review-button").click();
  await page.locator("#start-folder-watch").click();
  await expect(page.locator(".watch-bar")).toBeVisible();
  await page.evaluate(() => { window.added = true; window.change(); });
  await page.waitForFunction(() => Boolean(window.finish));
  await page.locator("#review-button").click();
  await page.getByText("解除绑定").click();
  expect(await page.evaluate(() => window.disconnected)).toBe(true);
  await page.evaluate(() => window.finish());
  await expect(page.locator("#rescan")).toHaveCount(0);
  await page.locator("#close").click();
  await expect(page.locator("#fix, .watch-bar")).toHaveCount(0);
});

test("a floating tile plan keeps its own zoom preview and discards late images from another floor", async ({ page }) => {
  await provideReferenceDocument(page);
  const slow = Promise.withResolvers();
  let delay = false;
  await page.route("https://assets.tarkov.dev/maps/**", async route => {
    if (delay && route.request().url().includes("/1st/")) await slow.promise;
    await route.fulfill({
      contentType: "image/svg+xml",
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256"/></svg>',
    });
  });
  await page.goto("/#the-lab");
  await expect(page.locator(".tile-floor image").first()).toBeVisible();
  await expect(page.locator(".tile-warning")).toHaveCount(0);
  const openerRequests = [];
  page.on("request", request => {
    if (request.url().startsWith("https://assets.tarkov.dev/maps/") && request.frame() === page.mainFrame()) {
      openerRequests.push(request.url());
    }
  });
  await page.locator(".reference-toggle").click();
  const pip = page.frameLocator("iframe");
  await expect(pip.locator(".tile-floor image").first()).toBeVisible();
  await expect(pip.locator(".tile-warning")).toHaveCount(0);
  delay = true;
  try {
    await pip.locator(".reference-chart").evaluate(chart => {
      const bounds = chart.getBoundingClientRect();
      for (let i = 0; i < 11; i++) chart.dispatchEvent(new WheelEvent("wheel", {
        clientX: bounds.width / 2, clientY: bounds.y + bounds.height / 2, deltaY: -100, cancelable: true,
      }));
    });
    await expect(pip.locator(".tile-preview image").first()).toBeAttached();
    await expect(pip.locator(".tile-warning")).toBeVisible();
    await pip.locator("select").first().selectOption("0");
    await expect(pip.locator(".tile-floor image").first()).toHaveAttribute("href", /\/technical\//);
  } finally {
    slow.resolve();
  }
  await expect(pip.locator(".tile-warning, .tile-preview, image[href*='/1st/']")).toHaveCount(0);
  await expect(page.locator(".tile-floor image").first()).toHaveAttribute("href", /\/1st\//);
  await expect(page.locator("#chart")).toHaveAttribute("data-zoom", "1");
  expect(openerRequests).toEqual([]);
});

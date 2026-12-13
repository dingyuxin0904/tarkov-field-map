// Retain a small working set of image resources per document. The browser
// manages disk persistence and expiry under the provider's HTTP cache policy.
const recentImages = new WeakMap();
const capacity = 96;
const concurrency = 48;

export function createTileLoader(doc, changed) {
  if (!recentImages.has(doc)) recentImages.set(doc, new Map());
  const recent = recentImages.get(doc);
  const active = new Map();
  let queue = [];
  let ready = new Set();
  let failed = 0;

  function remember(href, image) {
    recent.delete(href);
    recent.set(href, image);
    if (recent.size > capacity) recent.delete(recent.keys().next().value);
  }

  function finish(href, image, success) {
    if (active.get(href) !== image) return;
    active.delete(href);
    image.onload = image.onerror = null;
    if (success) {
      remember(href, image);
      ready.add(href);
    } else failed++;
    changed();
    pump();
  }

  function pump() {
    while (queue.length && active.size < concurrency) {
      const href = queue.shift();
      const image = doc.createElement("img");
      active.set(href, image);
      image.fetchPriority = active.size <= 6 ? "high" : "auto";
      image.onload = () => finish(href, image, true);
      image.onerror = () => finish(href, image, false);
      image.src = href;
    }
  }

  // Keep overlapping requests when panning. Detached loads must never
  // publish an image or a failure into a later floor or viewport.
  function update(tiles) {
    const wanted = new Set(tiles.map(tile => tile.href));
    for (const [href, image] of active) {
      if (wanted.has(href)) continue;
      active.delete(href);
      image.onload = image.onerror = null;
      image.removeAttribute("src");
    }
    queue = [];
    failed = 0;
    const previous = ready;
    ready = new Set();
    for (const href of wanted) {
      const cached = recent.get(href);
      if (cached) remember(href, cached);
      if (cached || previous.has(href)) ready.add(href);
      else if (!active.has(href)) queue.push(href);
    }
    pump();
  }

  return {
    update,
    pause() { queue = []; },
    get ready() { return ready; },
    get failed() { return failed; },
  };
}

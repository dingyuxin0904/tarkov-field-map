import { readCapture } from "../map.js";

// Only the direct children of the explicitly chosen folder are considered.
// Keep filenames for deduplication, never file contents or persistent handles.
export async function createScreenshotCursor(folder, map, signal) {
  const isPng = entry => entry.kind === "file" && /\.png$/i.test(entry.name);
  let known = new Set();
  for await (const entry of folder.values()) {
    signal.throwIfAborted();
    if (isPng(entry)) known.add(entry.name);
  }
  let last;
  return async function check() {
    const names = new Set();
    let latest, outside = false, retry = false;
    for await (const entry of folder.values()) {
      signal.throwIfAborted();
      if (!isPng(entry)) continue;
      names.add(entry.name);
      if (known.has(entry.name)) continue;
      let position;
      try {
        position = readCapture(entry.name);
      } catch {
        continue;
      }
      if (!map.containsPosition(position)) {
        outside = true;
        continue;
      }
      let modified;
      try {
        // Read metadata only, including for multiple shots within one minute.
        modified = (await entry.getFile()).lastModified;
      } catch (error) {
        if (error.name !== "NotFoundError" && error.name !== "NotReadableError") throw error;
        names.delete(entry.name);
        retry = true;
        continue;
      }
      const stamp = Date.parse(position.date + "T" + position.time + "Z");
      const previous = latest || last;
      if (previous && (stamp < previous.stamp || (stamp === previous.stamp && modified < previous.modified))) continue;
      latest = { position, stamp, modified };
    }
    signal.throwIfAborted();
    known = names;
    if (latest) last = latest;
    return { position: latest?.position, outside, retry };
  };
}

// The directory is the only input. One scan at a time, with a trailing scan
// if more changes arrive before the directory enumeration finishes.
export async function watchScreenshots(folder, map, { signal, onPosition, onOutside, onError }) {
  const check = await createScreenshotCursor(folder, map, signal);
  signal.throwIfAborted();
  let observer, timer, pending;
  let running = false, queued = false;

  function startTimer() {
    clearInterval(timer);
    if (!signal.aborted) timer = setInterval(scan, observer ? 30000 : 2000);
  }
  function stop() {
    clearTimeout(pending);
    clearInterval(timer);
    observer?.disconnect();
    window.removeEventListener("focus", wake);
    document.removeEventListener("visibilitychange", wake);
  }

  async function scan() {
    if (signal.aborted) return;
    if (running) {
      queued = true;
      return;
    }
    running = true;
    try {
      const { position, outside, retry } = await check();
      if (signal.aborted) return;
      if (position) onPosition(position);
      else if (outside) onOutside();
      if (retry) schedule(1000);
    } catch (error) {
      if (!signal.aborted) {
        stop();
        onError(error);
      }
    } finally {
      running = false;
      if (queued && !signal.aborted) schedule(0);
      queued = false;
    }
  }

  function schedule(delay) {
    if (signal.aborted) return;
    clearTimeout(pending);
    pending = setTimeout(scan, delay);
  }
  function wake() {
    if (!document.hidden) schedule(0);
  }

  signal.addEventListener("abort", stop, { once: true });
  if (typeof window.FileSystemObserver === "function") {
    try {
      observer = new window.FileSystemObserver(records => {
        if (records.some(record => record.type === "errored")) {
          observer?.disconnect();
          observer = null;
          startTimer();
        }
        schedule(120);
      });
      await observer.observe(folder, { recursive: false });
    } catch {
      // Some browsers expose the observer only for private browser storage.
      observer?.disconnect();
      observer = null;
    }
  }
  if (signal.aborted) {
    stop();
    signal.throwIfAborted();
  }
  window.addEventListener("focus", wake);
  document.addEventListener("visibilitychange", wake);
  // Recover from missed notifications, or poll on browsers without observers.
  startTimer();
  schedule(0);
}

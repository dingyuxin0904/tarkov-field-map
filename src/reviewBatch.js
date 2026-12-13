import { readCapture } from "../map.js";

// Only metadata from a single user-requested selection. Never keep file handles
// in history or use file contents to determine a location.
export function reviewBatch(entries, map) {
  const captures = [];
  let invalid = 0, outside = 0;
  for (const { name, lastModified } of entries) {
    let position;
    try {
      position = readCapture(name);
    } catch {
      invalid++;
      continue;
    }
    if (!map.containsPosition(position)) {
      outside++;
      continue;
    }
    const { date, time } = position;
    const stamp = Date.parse(date + "T" + time + "Z");
    captures.push({ position, stamp, modified: lastModified || 0 });
  }
  // Prefer the in-game clock. Copying a file can change its filesystem time.
  captures.sort((a, b) => b.stamp - a.stamp || b.modified - a.modified);
  return { entries: captures.map(c => c.position), invalid, outside };
}

export async function folderSnapshot(folder, signal) {
  const entries = [];
  for await (const entry of folder.values()) {
    signal.throwIfAborted();
    if (entry.kind !== "file" || !/\.png$/i.test(entry.name)) continue;
    try {
      readCapture(entry.name);
    } catch {
      entries.push({ name: entry.name });
      continue;
    }
    try {
      const { lastModified } = await entry.getFile();
      entries.push({ name: entry.name, lastModified });
    } catch (error) {
      if (error.name !== "NotFoundError") throw error;
    }
  }
  return entries;
}

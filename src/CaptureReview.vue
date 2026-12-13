<script setup>
import { inject, onUnmounted, ref, shallowRef } from "vue";
import { FolderOpen, Keyboard, RefreshCw, Radio, Square, X } from "@lucide/vue";
import { readCapture } from "../map.js";
import { folderSnapshot, reviewBatch } from "./reviewBatch.js";
import { watchScreenshots } from "./screenshotWatch.js";
import { mapName } from "./catalog.js";
import { t } from "./language.js";
import { isReviewRequest, loadShortcut, saveShortcut, shortcutCode, shortcutLabel } from "./reviewShortcut.js";

const emit = defineEmits(["capture", "latest", "notice", "position"]);
const share = defineModel("share", { type: Boolean, default: false });
const watching = defineModel("watching", { type: Boolean, default: false });
const canWatch = typeof window.showDirectoryPicker === "function";
const accessError = "Folder unavailable. Choose it again or select PNG files.";
const shortcut = ref(loadShortcut());
const recording = ref(false);
const keyMessage = ref("");
const map = inject("map");
const isFactory = map.key === "factory";
const example = map.points.find(point => point.kind === "exit" && !point.edge) || map.points[0];
const sample = isFactory ? "2026-01-12[14-28]_21.00, 1.50, 39.00_0, 0, 0, 1_15.00 (0).png"
  : "2026-01-12[14-28]_" + [example.x, example.y, example.z].join(", ") + "_0, 0, 0, 1_15.00 (0).png";
const dialog = ref(null);
const input = ref(null);
const filename = ref("");
const error = ref("");
const folder = shallowRef(null);
const directoryInput = ref(null);
const busy = ref(false);
let controller, monitor;

function stopWatching() {
  monitor?.abort();
  monitor = null;
  watching.value = false;
}

function disconnect() {
  stopWatching();
  folder.value = null;
}

function release() {
  cancelScan();
  disconnect();
}
window.addEventListener("pagehide", release);
onUnmounted(() => {
  window.removeEventListener("pagehide", release);
  controller?.abort();
  monitor?.abort();
});

function changeKey(code) {
  recording.value = false;
  shortcut.value = code;
  keyMessage.value = saveShortcut(code) ? "" : "Shortcut saved for this page only.";
}

function record(event) {
  if (!recording.value || event.key === "Tab") return;
  event.preventDefault();
  event.stopPropagation();
  if (event.key === "Escape") {
    recording.value = false;
    keyMessage.value = "";
    return;
  }
  if (event.repeat || event.isComposing || event.key === "Shift") return;
  const code = shortcutCode(event);
  if (code) changeKey(code);
  else keyMessage.value = "Choose F2, F4, F7–F9, Insert, Pause, Scroll Lock, a letter or a digit. Shift is optional.";
}

async function handleShortcut(event) {
  if (watching.value || busy.value || dialog.value.open || !isReviewRequest(event, shortcut.value)) return;
  event.preventDefault();
  if (!folder.value) {
    if (event.target.ownerDocument === document) open();
    else emit("notice", "Select a screenshot folder in the main map first.");
    return;
  }
  emit("notice", "Checking filenames…");
  await scan(false);
}

function cancelScan() {
  recording.value = false;
  controller?.abort();
  busy.value = false;
}

function showBatch(files, fromShortcut = false) {
  const batch = reviewBatch(files, map);
  if (!batch.entries.length) {
    error.value = batch.outside ? "No captures within this map." : "No valid raid screenshots found.";
    return;
  }
  if (fromShortcut) emit("latest", batch);
  else emit("capture", batch.entries[0], batch);
  filename.value = "";
  if (dialog.value.open) dialog.value.close();
}

async function scan(choose, automatic = false) {
  if (busy.value || watching.value) return;
  if (choose && !window.showDirectoryPicker) return directoryInput.value.click();
  error.value = "";
  controller = new AbortController();
  const { signal } = controller;
  const fromShortcut = !dialog.value.open;
  busy.value = true;
  try {
    const selected = choose ? await window.showDirectoryPicker({
      id: "post-raid-review", mode: "read", startIn: "documents",
    }) : folder.value;
    if (signal.aborted) return;
    folder.value = selected;
    if (automatic) {
      await watchScreenshots(selected, map, {
        signal,
        onPosition: point => emit("position", point),
        onOutside: () => emit("notice", "New screenshot outside this map. Check your selected location."),
        onError: () => {
          disconnect();
          error.value = accessError;
          emit("notice", accessError);
        },
      });
      if (signal.aborted) return;
      // Closing the dialog cancels one-off imports but leaves this session active.
      monitor = controller;
      controller = null;
      watching.value = true;
      filename.value = "";
      dialog.value.close();
      return;
    }
    const files = await folderSnapshot(selected, signal);
    if (!signal.aborted) showBatch(files, fromShortcut);
  } catch (cause) {
    if (!signal.aborted && cause.name !== "AbortError") {
      folder.value = null;
      error.value = accessError;
    }
  } finally {
    if (!signal.aborted) {
      busy.value = false;
      if (fromShortcut && error.value) emit("notice", error.value);
    }
  }
}

function open() {
  keyMessage.value = "";
  error.value = "";
  dialog.value.showModal();
  dialog.value.scrollTop = 0;
  if (dialog.value.scrollHeight <= dialog.value.clientHeight) input.value?.focus({ preventScroll: true });
}

function setFilename(value) {
  filename.value = value;
  error.value = "";
}

function chooseFile(event) {
  const files = Array.from(event.target.files);
  event.target.value = "";
  if (event.target === directoryInput.value) {
    showBatch(files.filter(f => f.webkitRelativePath.split("/").length === 2 && /\.png$/i.test(f.name)));
  } else if (files.length > 1) showBatch(files);
  else if (files.length) setFilename(files[0].name);
}

function submit() {
  if (watching.value || busy.value) return;
  try {
    const capture = readCapture(filename.value);
    if (!map.containsPosition(capture)) throw new Error(!isFactory ? "Outside this map." : "These coordinates fall outside the Factory map.");
    emit("capture", { ...capture, sample: filename.value.trim() === sample });
    dialog.value.close();
  } catch (cause) {
    error.value = cause.message;
  }
}

defineExpose({ open, handleShortcut, stopWatching });
</script>

<template>
  <dialog id="review" ref="dialog" aria-labelledby="review-title" @close="cancelScan">
    <form id="capture-form" @submit.prevent="submit">
      <div class="dialog-title">
        <h2 id="review-title">{{ t("Review a capture") }}</h2>
        <button id="close" type="button" :aria-label="t('Close dialog')" @click="dialog.close()">×</button>
      </div>
      <section class="folder-watch" :class="{ active: watching }">
        <strong><Radio :size="16" />{{ t("Automatic screenshot updates") }}</strong>
        <p>{{ t("New in-game PNG names update this map and the floating map. Choose the correct map first.") }}</p>
        <div class="review-actions">
          <button v-if="watching" id="stop-folder-watch" type="button" class="primary" @click="stopWatching">
            <Square :size="14" />{{ t("Stop watching") }}
          </button>
          <button v-else id="start-folder-watch" type="button" class="primary" :disabled="busy || !canWatch"
            @click="scan(!folder, true)"><FolderOpen :size="16" />{{ t(folder ? "Start watching" : "Choose folder and start") }}</button>
          <span v-if="folder">{{ folder.name }}</span>
          <button v-if="watching" type="button" @click="disconnect"><X :size="14" />{{ t("Disconnect") }}</button>
        </div>
        <small v-if="busy">{{ t("Checking filenames…") }}</small>
        <small v-else-if="!canWatch">{{ t("Use desktop Edge or Chrome on HTTPS or localhost to watch a folder.") }}</small>
        <small v-else>{{ t("Read only. Older files are skipped. Switching maps or reloading stops updates.") }}</small>
        <small>{{ t("BSG permission for use during raids is unconfirmed.") }}</small>
        <p v-if="error === accessError" class="folder-error" role="alert">{{ t(error) }}</p>
      </section>
      <template v-if="!watching">
        <div class="review-import">
          <strong>{{ mapName(map.entry) }} · {{ t("Post-raid review") }}</strong>
          <p>{{ t("Choose a folder or several PNGs. Check the map first. Coordinates can overlap between locations.") }}</p>
          <div class="review-actions">
            <button type="button" class="primary" id="choose-folder" :disabled="busy" @click="scan(true)">
              <FolderOpen :size="16" />{{ t(folder ? "Change folder" : "Choose folder") }}
            </button>
            <button v-if="folder" type="button" class="primary" id="rescan" :disabled="busy" @click="scan(false)">
              <RefreshCw :size="15" />{{ t("Review latest") }}
            </button>
            <input ref="directoryInput" type="file" webkitdirectory multiple hidden @change="chooseFile">
          </div>
          <div v-if="folder" class="review-actions">
            <span>{{ folder.name }}</span>
            <button type="button" :disabled="busy" @click="disconnect"><X :size="14" />{{ t("Disconnect") }}</button>
          </div>
          <small v-if="folder">{{ t("Folder access ends when you change maps or reload.") }}</small>
          <small>{{ t(busy ? "Checking filenames…" : "Only filenames and modification times are used. No files are changed or uploaded.") }}</small>
        </div>
        <div class="review-settings">
          <div class="shortcut-row">
            <label for="review-key"><Keyboard :size="16" />{{ t("Review shortcut") }}</label>
            <button type="button" id="review-key" :aria-pressed="recording" :disabled="busy"
              @click="recording = !recording; keyMessage = ''" @keydown="record" @blur="recording = false">
              {{ recording ? t("Press a key…") : shortcut ? shortcutLabel(shortcut) : t("Set shortcut") }}
            </button>
            <button type="button" v-if="shortcut" :aria-label="t('Remove shortcut')" @click="changeKey('')"><X :size="15" /></button>
          </div>
          <small role="status">{{ t(keyMessage || (recording ? "Try F8 or Shift + R. Esc cancels."
            : "After the raid, focus either map and press once to review the latest capture.")) }}</small>
          <label class="share-toggle"><input type="checkbox" id="share-review" v-model="share">
            {{ t("Show the review point on the floating map") }}
          </label>
        </div>
        <label for="filename">{{ t("Screenshot filename") }}</label>
        <input id="filename" ref="input" v-model="filename" type="text" placeholder="YYYY-MM-DD[HH-MM]_…" autocomplete="off" spellcheck="false">
        <div class="input-actions">
          <label for="file" class="file-label">{{ t("Choose PNG…") }}</label>
          <input id="file" type="file" accept=".png,image/png" multiple :disabled="busy" @change="chooseFile">
          <button id="sample" type="button" class="link-button" @click="setFilename(sample)">{{ t("Use sample") }}</button>
        </div>
      </template>
      <p v-show="error !== accessError" id="error" role="alert">{{ t(error) }}</p>
      <button v-if="!watching" type="submit" :disabled="busy" class="accent">{{ t(isFactory ? "Show on Factory map" : "Show on map") }}</button>
      <button v-else type="button" class="accent" @click="dialog.close()">{{ t("Back to map") }}</button>
    </form>
  </dialog>
</template>

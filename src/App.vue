<script setup>
import { computed, onMounted, onUnmounted, ref, watchEffect } from "vue";
import {
  Box, ChevronDown, ChevronLeft, ChevronRight, Expand, Globe2,
  Layers, LocateFixed, Map as Plan, MapPinPlus, Maximize, Minimize, Minus, Mouse, Plus,
  ScanLine, Undo2,
} from "@lucide/vue";
import { containsPosition, floorAt, floors } from "../map.js";
import CaptureReview from "./CaptureReview.vue";
import FactoryArtwork from "./FactoryArtwork.vue";
import FactoryScene from "./FactoryScene.vue";
import MapMarkers from "./MapMarkers.vue";
import LayerPanel from "./LayerPanel.vue";
import PointCard from "./PointCard.vue";
import { language, setLanguage, t } from "./language.js";
import { categories, points } from "./points.js";
import { maxZoom, useMapViewport } from "./useMapViewport.js";

const pinKey = "tarkov-field-map.factory.pins.v1";
const chart = ref(null);
const review = ref(null);
const selectedFloor = ref(1);
const selected = ref(null);
const capture = ref(null);
const placingPin = ref(false);
const saved = ref(loadPins());
const hidden = ref(new Set());
const panel = ref(!matchMedia("(max-width: 760px)").matches);
const fullscreen = ref(false);
const documentFullscreen = document.fullscreenEnabled;
const ready = ref(false);
const flatOnly = ref(false);
const notice = ref("");
let timer;
const {
  view, mode, zoom, fit, focusPoint, zoomBy, wheel, start, move, end, keydown, angle,
} = useMapViewport(chart, selectedFloor, placingPin, addPin);
const floor = computed(() => floors[selectedFloor.value]);
const pins = computed(() => saved.value.map((pin, index) =>
  ({ ...pin, id: "pin-" + index, kind: "pin", name: "Pin", number: index + 1 })));
const floorPins = computed(() => pins.value.filter(pin => pin.floor === selectedFloor.value));
const filtered = computed(() => points.filter(item =>
  item.floor === selectedFloor.value && !hidden.value.has(item.kind)));
const planBox = computed(() => {
  const { w, h, scale, u, v } = view.value;
  return [u - w / (2 * scale), v - h / (2 * scale), w / scale, h / scale].join(" ");
});
const scaleDistance = computed(() => [1, 2, 5, 10, 20, 50].find(n => n * view.value.scale >= 44) || 50);
const status = computed(() => {
  if (notice.value) return t(notice.value);
  if (!ready.value) return t("Loading floor plan…");
  if (placingPin.value) return t("Click the plan to place a pin. Esc cancels.");
  if (selected.value?.kind === "capture") return t("Capture at") + " " + capture.value.time + " · " + t(floor.value.name);
  if (selected.value) return t(selected.value.name) + " · " + t(floor.value.name);
  return t("Drag to pan · Scroll to zoom");
});

watchEffect(() => {
  document.documentElement.lang = language.value;
  document.title = t("Factory") + " · " + t("Tarkov Field Map");
});

function loadPins() {
  try {
    const data = JSON.parse(localStorage.getItem(pinKey) || "[]");
    if (Array.isArray(data)) return data.filter(pin =>
      pin && Number.isFinite(pin.x) && Number.isFinite(pin.z) && containsPosition(pin) &&
      Number.isInteger(pin.floor) && floors[pin.floor]);
  } catch { /* Local storage may be unavailable. */ }
  return [];
}

function notify(message) {
  clearTimeout(timer);
  notice.value = message;
  timer = setTimeout(() => { notice.value = ""; }, 3500);
}

function savePins() {
  try {
    localStorage.setItem(pinKey, JSON.stringify(saved.value));
  } catch {
    notify("Pins will last for this session only.");
  }
}

function closeMobilePanel() {
  if (matchMedia("(max-width: 760px)").matches) panel.value = false;
}

function togglePlacement() {
  placingPin.value = !placingPin.value;
  selected.value = null;
  closeMobilePanel();
  chart.value.focus();
}

function addPin(position) {
  if (!containsPosition(position)) {
    notify("Choose a point within the Factory plan.");
    return;
  }
  saved.value.push({ x: position.x, z: position.z, floor: selectedFloor.value });
  placingPin.value = false;
  selected.value = null;
  savePins();
}

function removePin(pin) {
  if (!pin) return;
  saved.value.splice(pin.number - 1, 1);
  selected.value = null;
  savePins();
}

function chooseFloor(index) {
  selectedFloor.value = index;
  placingPin.value = false;
  selected.value = null;
  closeMobilePanel();
}

function selectPoint(item) {
  chooseFloor(item.floor);
  selected.value = item;
  hidden.value.delete(item.kind);
  focusPoint(item);
}

function reviewCapture(value) {
  capture.value = { ...value, floor: floorAt(value.y), id: "capture", name: "Last capture", kind: "capture" };
  selectPoint(capture.value);
}

function toggleLayer(kind) {
  if (hidden.value.has(kind)) hidden.value.delete(kind);
  else hidden.value.add(kind);
  if (selected.value?.kind === kind) selected.value = null;
}

function toggleAll() {
  hidden.value = new Set(hidden.value.size ? [] : Object.keys(categories));
  selected.value = null;
}

function changeMode(next) {
  if (mode.value === next) return;
  mode.value = next;
  if (!selected.value && zoom.value === 1) fit();
}

function fallback() {
  flatOnly.value = true;
  changeMode("2d");
  notify("3D unavailable · Showing the floor plan");
}

function handleWheel(event) {
  if (!event.altKey) return wheel(event);
  const index = selectedFloor.value + (event.deltaY < 0 ? 1 : -1);
  if (floors[index]) chooseFloor(index);
}

function onEscape(event) {
  if (event.key !== "Escape") return;
  placingPin.value = false;
  selected.value = null;
  closeMobilePanel();
}

function syncFullscreen() {
  fullscreen.value = Boolean(document.fullscreenElement);
}
async function toggleFullscreen() {
  if (document.fullscreenElement) await document.exitFullscreen();
  else await document.documentElement.requestFullscreen();
}
onMounted(() => {
  document.addEventListener("keydown", onEscape);
  document.addEventListener("fullscreenchange", syncFullscreen);
});
onUnmounted(() => {
  document.removeEventListener("keydown", onEscape);
  document.removeEventListener("fullscreenchange", syncFullscreen);
  clearTimeout(timer);
});
</script>

<template>
  <header class="masthead">
    <div class="brand" :aria-label="t('Tarkov Field Map')">
      <svg viewBox="0 0 38 38" aria-hidden="true" width="36" height="36">
        <path fill="currentColor" d="M2 12 19 3l17 9-17 9zm0 5 17 9 17-9v5l-17 9L2 22zm0 10 17 9 17-9v-2l-17 9-17-9z" />
        <path fill="#161b20" d="m19 8 8 4-8 4-8-4z"/>
      </svg>
      <span>TARKOV <b>FIELD MAP</b></span>
    </div>
    <div class="header-actions">
      <button id="review-button" class="primary" @click="review.open()"><ScanLine :size="17" />{{ t("Review capture") }}</button>
      <span class="divider"></span>
      <label class="language">
        <Globe2 :size="16" /><span>{{ language === "en" ? "English" : "简体中文" }}</span><ChevronDown :size="14" />
        <select :aria-label="t('Language')" :value="language" @change="setLanguage($event.target.value)">
          <option value="zh-CN" lang="zh-CN">简体中文</option><option value="en" lang="en">English</option>
        </select>
      </label>
      <button v-if="documentFullscreen" class="expand" :aria-label="t(fullscreen ? 'Exit fullscreen' : 'Fullscreen')" @click="toggleFullscreen">
        <Minimize v-if="fullscreen" :size="18" /><Maximize v-else :size="18" />
      </button>
    </div>
  </header>
  <main>
    <div v-if="panel" class="scrim" @click="panel = false"></div>
    <LayerPanel v-show="panel" :hidden="hidden" :pins="pins" :capture="capture" :placing="placingPin"
      :floor="selectedFloor" :selected="selected" @toggle="toggleLayer" @all="toggleAll" @select="selectPoint"
      @place="togglePlacement" @undo="removePin(floorPins.at(-1))" @close="panel = false" />
    <section class="workspace" :aria-label="t('Interactive Factory floor plan')">
      <button class="panel-toggle" :aria-label="t('Map layers')" :aria-expanded="panel" @click="panel = !panel">
        <ChevronLeft v-if="panel" :size="16" /><ChevronRight v-else :size="16" />
      </button>
      <div id="chart" ref="chart" role="group" :class="{ placing: placingPin }" tabindex="0"
        :aria-label="t('Factory floor plan') + ' · ' + t(floor.name)" :data-mode="mode" :data-zoom="zoom" :data-angle="view.yaw"
        @wheel.prevent="handleWheel" @keydown="keydown" @contextmenu.prevent
        @pointerdown="start" @pointermove="move" @pointerup="end" @pointercancel="end" @lostpointercapture="end">
        <FactoryScene v-if="!flatOnly" :visible="mode === '3d'" :view="view" @ready="ready = true" @error="fallback" />
        <svg v-if="mode === '2d'" class="plan" :viewBox="planBox" :width="view.w" :height="view.h">
          <FactoryArtwork :floor="selectedFloor" @ready="ready = true" @error="notice = 'Floor plan could not load. Reload to try again.'" />
        </svg>
        <MapMarkers v-if="ready" :view="view" :points="filtered" :pins="floorPins" :selected="selected"
          :capture="capture?.floor === selectedFloor ? capture : null" :placing="placingPin" @select="selectPoint" />
      </div>
      <div class="top-tools">
        <button class="mobile-layers surface" :aria-label="t('Map layers')" @click="panel = true"><Layers :size="18" />{{ t("Factory") }}</button>
        <div class="switch surface">
          <button :disabled="flatOnly" :aria-label="t('3D view')" :aria-pressed="mode === '3d'" @click="changeMode('3d')"><Box :size="16" />3D</button>
          <button :aria-label="t('2D view')" :aria-pressed="mode === '2d'" @click="changeMode('2d')"><Plan :size="16" />2D</button>
        </div>
        <div class="pin-tools surface">
          <button :aria-pressed="placingPin" @click="togglePlacement"><MapPinPlus :size="16" />{{ placingPin ? t("Cancel") : t("Place pin") }}</button>
          <button v-if="floorPins.length" :aria-label="t('Undo pin')" @click="removePin(floorPins.at(-1))"><Undo2 :size="16" /></button>
        </div>
        <button v-if="capture" class="surface refocus" :aria-label="t('Locate capture')" @click="selectPoint(capture)"><LocateFixed :size="17" /></button>
      </div>
      <button class="compass" :aria-label="t('Reset bearing')" @click="angle = 0">
        <svg viewBox="0 0 80 80" :style="{ transform: 'rotate(' + view.yaw + 'rad)' }">
          <circle cx="40" cy="40" r="29" stroke="#78838d" stroke-dasharray="1 5.074" fill="none" stroke-width="3"/>
          <circle cx="40" cy="40" r="24" stroke="#65707e" fill="#161e25" stroke-width=".75"/>
          <path fill="#ffc45c" d="M40 20 47 46 40 41 33 46Z"/>
          <path fill="#aab5bc" d="M40 60 33 45 40 42 47 45Z"/>
          <text x="40" y="9" text-anchor="middle" fill="#f9c369" font-size="11" font-weight="bold">N</text>
        </svg>
      </button>
      <div id="floors" class="floor-tools surface" role="group" :aria-label="t('Select floor')">
        <Layers :size="17" />
        <button v-for="i in [3, 2, 1, 0]" :key="i" :aria-label="t(floors[i].name)" :title="t(floors[i].name)"
          :aria-pressed="i === selectedFloor" @click="chooseFloor(i)">{{ ["B1", "1F", "2F", "3F"][i] }}</button>
      </div>
      <div class="zoom-tools surface">
        <button :title="t('Zoom in')" :aria-label="t('Zoom in')" :disabled="zoom >= maxZoom" @click="zoomBy(1.35)"><Plus :size="19" /></button>
        <button :title="t('Zoom out')" :aria-label="t('Zoom out')" :disabled="zoom <= 0.55" @click="zoomBy(1 / 1.35)"><Minus :size="19" /></button>
        <button :title="t('Fit map')" :aria-label="t('Fit map')" @click="fit"><Expand :size="17" /></button>
      </div>
      <PointCard v-if="selected" :point="selected" @close="selected = null" @add="addPin(selected)"
        @remove="removePin(selected)" @focus="focusPoint(selected)" />
      <div class="scale"><span :style="{ width: scaleDistance * view.scale + 'px' }"></span>{{ scaleDistance }} m</div>
      <div class="hint" v-if="!placingPin && !notice && ready">
        <span><Mouse :size="14" />{{ t("Drag") }}{{ language === 'en' ? ' · ' : '' }}{{ t("Pan") }}</span>
        <span v-if="mode === '3d'"><Mouse :size="14" />{{ t("Right drag") }}{{ language === 'en' ? ' · ' : '' }}{{ t("Rotate") }}</span>
        <span><Mouse :size="14" />{{ t("Wheel") }}{{ language === 'en' ? ' · ' : '' }}{{ t("Zoom") }}</span>
      </div>
      <div role="status" :class="placingPin || notice || !ready ? 'toast' : 'sr-only'">{{ status }}</div>
    </section>
  </main>
  <CaptureReview ref="review" @capture="reviewCapture" />
</template>

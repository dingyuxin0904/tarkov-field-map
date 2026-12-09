<script setup>
import { computed, onMounted, onUnmounted, ref, watchEffect } from "vue";
import { containsPosition, floorAt, floors, landmarks, project, unproject } from "../map.js";
import CaptureReview from "./CaptureReview.vue";
import FactoryArtwork from "./FactoryArtwork.vue";
import { useMapViewport } from "./useMapViewport.js";
import { language, setLanguage, t } from "./language.js";

const pinKey = "tarkov-field-map.factory.pins.v1";
const idleStatus = "Drag to pan · Scroll to zoom";
const chart = ref(null);
const review = ref(null);
const selectedFloor = ref(1);
const focusedLandmark = ref("");
const capture = ref(null);
const placingPin = ref(false);
const pins = ref(loadPins());
const status = ref(idleStatus);
const artworkState = ref("loading");

watchEffect(() => {
  document.documentElement.lang = language.value;
  document.title = t("Factory") + " · " + t("Tarkov Field Map");
});

const floor = computed(() => floors[selectedFloor.value]);
const visibleLandmarks = computed(() => landmarks
  .filter(item => item.floor === selectedFloor.value)
  .map(item => ({ ...item, ...project(item) })));
const visiblePins = computed(() => pins.value
  .map((pin, index) => ({ ...pin, index, ...project(pin) }))
  .filter(pin => pin.floor === selectedFloor.value));
const capturePoint = computed(() => capture.value && floorAt(capture.value.y) === selectedFloor.value
  ? project(capture.value) : null);
const mapStatus = computed(() => {
  if (artworkState.value === "loading") return t("Loading floor plan…");
  if (artworkState.value === "error") return t("Floor plan could not load. Reload to try again.");
  if (status.value === "landmark") return t(focusedLandmark.value) + " · " + t(floor.value.name);
  if (status.value === "capture") return t("Capture at") + " " + capture.value.time + " · " + t(floor.value.name);
  return t(status.value);
});

const {
  zoom, zoomBy, fit, focusPoint, onWheel, onKeydown,
  onPointerDown, onPointerMove, onPointerUp, onLostPointerCapture,
} = useMapViewport(chart, placingPin, addPin);

function loadPins() {
  try {
    const saved = JSON.parse(localStorage.getItem(pinKey) || "[]");
    if (Array.isArray(saved)) return saved.filter(pin =>
      pin && Number.isFinite(pin.x) && Number.isFinite(pin.z) && containsPosition(pin) &&
      Number.isInteger(pin.floor) && floors[pin.floor]);
  } catch { /* Pins can still be used when browser storage is unavailable. */ }
  return [];
}

function savePins() {
  try {
    localStorage.setItem(pinKey, JSON.stringify(pins.value));
  } catch {
    status.value = "Pins will last for this session only.";
  }
}

function setPinMode(enabled) {
  placingPin.value = enabled;
  status.value = enabled ? "Click the plan to place a pin. Esc cancels." : idleStatus;
}

function togglePinMode() {
  setPinMode(!placingPin.value);
  chart.value.focus();
}

function addPin(point) {
  const position = unproject(point);
  if (!containsPosition(position)) {
    status.value = "Choose a point within the Factory plan.";
    return;
  }
  pins.value.push({ ...position, floor: selectedFloor.value });
  setPinMode(false);
  savePins();
}

function undoPin() {
  const last = visiblePins.value.at(-1);
  if (!last) return;
  pins.value.splice(last.index, 1);
  savePins();
}

function selectFloor(index) {
  setPinMode(false);
  selectedFloor.value = index;
}

function selectLandmark(item) {
  focusedLandmark.value = item.name;
  focusPoint(item);
  status.value = "landmark";
}

function locateCapture() {
  selectFloor(floorAt(capture.value.y));
  focusPoint(capture.value);
  status.value = "capture";
}

function reviewCapture(value) {
  capture.value = value;
  locateCapture();
}

function onEscape(event) {
  if (event.key === "Escape" && placingPin.value) setPinMode(false);
}
onMounted(() => document.addEventListener("keydown", onEscape));
onUnmounted(() => document.removeEventListener("keydown", onEscape));
</script>

<template>
  <header class="masthead">
    <div class="brand"><span class="brand-symbol" aria-hidden="true">⌖</span> {{ t("Tarkov Field Map") }}</div>
    <div class="header-actions">
      <select :aria-label="t('Language')" :value="language" @change="setLanguage($event.target.value)">
        <option value="zh-CN" lang="zh-CN">简体中文</option>
        <option value="en" lang="en">English</option>
      </select>
      <button id="review-button" class="accent" type="button" @click="review.open()">{{ t("Review capture") }} <span aria-hidden="true">↗</span></button>
    </div>
  </header>
  <main>
    <aside class="panel" :aria-label="t('Map details')">
      <section class="intro">
        <p class="kicker">{{ t("Escape from Tarkov") }}</p>
        <h1>{{ t("Factory") }}</h1>
        <p class="subtle">{{ t("Industrial complex · 4 levels") }}</p>
      </section>
      <section>
        <h2>{{ t("Floor plan") }}</h2>
        <div id="floors" class="floor-picker" role="group" :aria-label="t('Select floor')">
          <button v-for="(item, index) in floors" :key="item.id" type="button"
            :aria-label="t(item.name)" :title="t(item.name)" :aria-pressed="selectedFloor === index"
            @click="selectFloor(index)">{{ t(item.code) }}</button>
        </div>
        <p id="floor-name" class="floor-caption">{{ t(floor.name) }}</p>
      </section>
      <section>
        <h2>{{ t("Landmarks") }} <span id="landmark-count" class="count">{{ visibleLandmarks.length }}</span></h2>
        <ul id="landmarks" class="landmarks">
          <li v-for="item in visibleLandmarks" :key="item.name">
            <button type="button" @click="selectLandmark(item)">{{ t(item.name) }}</button>
          </li>
        </ul>
      </section>
      <section class="capture">
        <h2>{{ t("Last capture") }}</h2>
        <p id="capture-time">{{ capture ? (capture.sample ? t("Sample") + " · " : "") + capture.date + " · " + capture.time : t("No capture selected") }}</p>
        <dl class="coords">
          <div v-for="axis in ['x', 'y', 'z']" :key="axis">
            <dt>{{ axis.toUpperCase() }}</dt><dd :id="'coord-' + axis">{{ capture ? capture[axis].toFixed(2) : "—" }}</dd>
          </div>
        </dl>
        <button id="locate" type="button" class="link-button" :disabled="!capture" @click="locateCapture">{{ t("Locate capture") }} ↗</button>
      </section>
    </aside>
    <section class="map-frame" :aria-label="t('Interactive Factory floor plan')">
      <div class="map-heading"><span class="live-dot"></span><span id="map-floor">{{ t(floor.name) }}</span></div>
      <svg id="chart" ref="chart" role="img" :aria-label="t('Factory floor plan') + ' · ' + t(floor.name)" tabindex="0"
        :class="{ placing: placingPin }" @wheel.prevent="onWheel" @keydown="onKeydown"
        @pointerdown="onPointerDown" @pointermove="onPointerMove" @pointerup="onPointerUp"
        @lostpointercapture="onLostPointerCapture">
        <FactoryArtwork :floor="selectedFloor" @ready="artworkState = 'ready'" @error="artworkState = 'error'" />
        <g id="labels">
          <g v-for="item in visibleLandmarks" :key="item.name">
            <text :x="item.u" :y="item.v - 1.8" class="map-label" text-anchor="middle">{{ t(item.name) }}</text>
            <circle :cx="item.u" :cy="item.v" :r="focusedLandmark === item.name ? 1.2 : 0.65" class="map-point" />
          </g>
        </g>
        <g id="pins">
          <circle v-for="pin in visiblePins" :key="pin.index" :cx="pin.u" :cy="pin.v" r="1.3" fill="#ffb079" stroke="#39251e" stroke-width="0.4">
            <title>{{ t("Pin") }} {{ pin.index + 1 }}</title>
          </circle>
        </g>
        <g id="fix">
          <template v-if="capturePoint">
            <circle :cx="capturePoint.u" :cy="capturePoint.v" r="3.2" fill="#d9ff75" fill-opacity="0.26" stroke="#eaff97" stroke-width="0.32" />
            <circle :cx="capturePoint.u" :cy="capturePoint.v" r="1.15" fill="#eaff97" stroke="#263321" stroke-width="0.4" />
          </template>
        </g>
      </svg>
      <div class="tools" role="group" :aria-label="t('Map controls')">
        <button id="zoom-in" :aria-label="t('Zoom in')" :title="t('Zoom in')" :disabled="zoom >= 7" @click="zoomBy(1.35)">+</button>
        <button id="zoom-out" :aria-label="t('Zoom out')" :title="t('Zoom out')" :disabled="zoom <= 0.75" @click="zoomBy(1 / 1.35)">−</button>
        <button id="fit" :aria-label="t('Fit map')" :title="t('Fit map')" @click="fit">⌗</button>
      </div>
      <div class="map-actions">
        <button id="pin-mode" type="button" :aria-pressed="placingPin" @click="togglePinMode">＋ {{ t("Place pin") }}</button>
        <button id="undo-pin" type="button" :disabled="!visiblePins.length" @click="undoPin">{{ t("Undo pin") }}</button>
      </div>
      <div class="map-footer">
        <span id="map-status" role="status">{{ mapStatus }}</span>
        <a :href="language === 'zh-CN' ? './CREDITS.zh-CN.md' : './CREDITS.md'" target="_blank" rel="noopener">{{ t("Map credits") }} ↗</a>
      </div>
    </section>
  </main>
  <CaptureReview ref="review" @capture="reviewCapture" />
</template>

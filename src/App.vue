<script setup>
import { computed, onMounted, onUnmounted, ref } from "vue";
import { containsPosition, floorAt, floors, landmarks, project, unproject } from "../map.js";
import CaptureReview from "./CaptureReview.vue";
import FactoryArtwork from "./FactoryArtwork.vue";
import { useMapViewport } from "./useMapViewport.js";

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
  if (artworkState.value === "loading") return "Loading floor plan…";
  if (artworkState.value === "error") return "Floor plan could not load. Reload to try again.";
  return status.value;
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
  status.value = item.name + " · " + floor.value.name;
}

function locateCapture() {
  selectFloor(floorAt(capture.value.y));
  focusPoint(capture.value);
  status.value = "Capture at " + capture.value.time + " · " + floor.value.name;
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
    <div class="brand"><span class="brand-symbol" aria-hidden="true">⌖</span> Tarkov Field Map</div>
    <button id="review-button" class="accent" type="button" @click="review.open()">Review capture <span aria-hidden="true">↗</span></button>
  </header>
  <main>
    <aside class="panel" aria-label="Map details">
      <section class="intro">
        <p class="kicker">Escape from Tarkov</p>
        <h1>Factory</h1>
        <p class="subtle">Industrial complex · 4 levels</p>
      </section>
      <section>
        <h2>Floor plan</h2>
        <div id="floors" class="floor-picker" role="group" aria-label="Select floor">
          <button v-for="(item, index) in floors" :key="item.id" type="button"
            :aria-label="item.name" :title="item.name" :aria-pressed="selectedFloor === index"
            @click="selectFloor(index)">{{ item.code }}</button>
        </div>
        <p id="floor-name" class="floor-caption">{{ floor.name }}</p>
      </section>
      <section>
        <h2>Landmarks <span id="landmark-count" class="count">{{ visibleLandmarks.length }}</span></h2>
        <ul id="landmarks" class="landmarks">
          <li v-for="item in visibleLandmarks" :key="item.name">
            <button type="button" @click="selectLandmark(item)">{{ item.name }}</button>
          </li>
        </ul>
      </section>
      <section class="capture">
        <h2>Last capture</h2>
        <p id="capture-time">{{ capture ? (capture.sample ? "Sample · " : "") + capture.date + " · " + capture.time : "No capture selected" }}</p>
        <dl class="coords">
          <div v-for="axis in ['x', 'y', 'z']" :key="axis">
            <dt>{{ axis.toUpperCase() }}</dt><dd :id="'coord-' + axis">{{ capture ? capture[axis].toFixed(2) : "—" }}</dd>
          </div>
        </dl>
        <button id="locate" type="button" class="link-button" :disabled="!capture" @click="locateCapture">Locate capture ↗</button>
      </section>
    </aside>
    <section class="map-frame" aria-label="Interactive Factory floor plan">
      <div class="map-heading"><span class="live-dot"></span><span id="map-floor">{{ floor.name }}</span></div>
      <svg id="chart" ref="chart" role="img" :aria-label="'Factory floor plan · ' + floor.name" tabindex="0"
        :class="{ placing: placingPin }" @wheel.prevent="onWheel" @keydown="onKeydown"
        @pointerdown="onPointerDown" @pointermove="onPointerMove" @pointerup="onPointerUp"
        @lostpointercapture="onLostPointerCapture">
        <FactoryArtwork :floor="selectedFloor" @ready="artworkState = 'ready'" @error="artworkState = 'error'" />
        <g id="labels">
          <g v-for="item in visibleLandmarks" :key="item.name">
            <text :x="item.u" :y="item.v - 1.8" class="map-label" text-anchor="middle">{{ item.name }}</text>
            <circle :cx="item.u" :cy="item.v" :r="focusedLandmark === item.name ? 1.2 : 0.65" class="map-point" />
          </g>
        </g>
        <g id="pins">
          <circle v-for="pin in visiblePins" :key="pin.index" :cx="pin.u" :cy="pin.v" r="1.3" fill="#ffb079" stroke="#39251e" stroke-width="0.4">
            <title>Pin {{ pin.index + 1 }}</title>
          </circle>
        </g>
        <g id="fix">
          <template v-if="capturePoint">
            <circle :cx="capturePoint.u" :cy="capturePoint.v" r="3.2" fill="#d9ff75" fill-opacity="0.26" stroke="#eaff97" stroke-width="0.32" />
            <circle :cx="capturePoint.u" :cy="capturePoint.v" r="1.15" fill="#eaff97" stroke="#263321" stroke-width="0.4" />
          </template>
        </g>
      </svg>
      <div class="tools" role="group" aria-label="Map controls">
        <button id="zoom-in" aria-label="Zoom in" title="Zoom in" :disabled="zoom >= 7" @click="zoomBy(1.35)">+</button>
        <button id="zoom-out" aria-label="Zoom out" title="Zoom out" :disabled="zoom <= 0.75" @click="zoomBy(1 / 1.35)">−</button>
        <button id="fit" aria-label="Fit map" title="Fit map" @click="fit">⌗</button>
      </div>
      <div class="map-actions">
        <button id="pin-mode" type="button" :aria-pressed="placingPin" @click="togglePinMode">＋ Place pin</button>
        <button id="undo-pin" type="button" :disabled="!visiblePins.length" @click="undoPin">Undo pin</button>
      </div>
      <div class="map-footer">
        <span id="map-status" role="status">{{ mapStatus }}</span>
        <a href="./CREDITS.md" target="_blank" rel="noopener">Map credits ↗</a>
      </div>
    </section>
  </main>
  <CaptureReview ref="review" @capture="reviewCapture" />
</template>

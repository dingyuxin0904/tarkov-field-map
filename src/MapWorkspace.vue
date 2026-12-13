<script setup>
import { computed, provide, onMounted, onUnmounted, ref, shallowRef, watchEffect } from "vue";
import {
  ChevronDown, ChevronLeft, ChevronRight, Expand, Globe2,
  Layers, LocateFixed, MapPinPlus, Maximize, Minimize, Minus, Mouse, Plus,
  ScanLine, Square, Undo2, X, Map as MapIcon,
} from "@lucide/vue";
import { catalog, mapName } from "./catalog.js";
import MapPicker from "./MapPicker.vue";
import CaptureReview from "./CaptureReview.vue";
import ReferenceButton from "./ReferenceButton.vue";
import MapArtwork from "./MapArtwork.vue";
import TileFloor from "./TileFloor.vue";
import AccessPlan from "./AccessPlan.vue";
import FactoryDetails from "./FactoryDetails.vue";
import MapMarkers from "./MapMarkers.vue";
import LayerPanel from "./LayerPanel.vue";
import PointCard from "./PointCard.vue";
import { language, setLanguage, t } from "./language.js";
import { categories, forFaction } from "./points.js";
import { useMapViewport } from "./useMapViewport.js";

const props = defineProps({ map: { type: Object, required: true }, lastCapture: Object });
const emit = defineEmits(["capture"]);
const map = { ...props.map, entry: catalog.find(entry => entry.key === props.map.key) };
provide("map", map);
const { containsPosition, floors, floorAt, ground } = map;
const isFactory = map.key === "factory";
const pinKey = "tarkov-field-map." + map.key + ".pins.v1";
const chart = ref(null);
const review = ref(null);
const shareReview = ref(false);
const watching = ref(false);
const syncPosition = computed(() => watching.value || shareReview.value);
const selectedFloor = ref(props.lastCapture?.floor ?? ground);
const selected = ref(null);
const capture = ref(props.lastCapture || null);
const batch = shallowRef(null);
const batchIndex = ref(0);
const placingPin = ref(false);
const saved = ref(loadPins());
const faction = ref("All");
const locations = computed(() => forFaction(faction.value, map.points, map.project));
const hidden = ref(new Set());
const panel = ref(!matchMedia("(max-width: 760px)").matches);
const fullscreen = ref(false);
const documentFullscreen = document.fullscreenEnabled;
const ready = ref(false);
const tileStatus = ref("");
const notice = ref("");
const located = "Located latest capture";
const unchangedPosition = "Already at latest position";
const showingReviewNotice = computed(() => notice.value === located || notice.value === unchangedPosition);
let timer;
const {
  view, maxZoom, zoom, fit, frameLevel, focusPoint, zoomBy, wheel, start, move, end, keydown,
} = useMapViewport(chart, placingPin, addPin, map);
const floor = computed(() => floors[selectedFloor.value]);
const detailed = ref(false);
const displayed = computed(() => detailed.value && floor.value.detailTiles
  ? { ...floor.value, tiles: floor.value.detailTiles, fallback: true } : floor.value);
const pins = computed(() => saved.value.map((pin, index) =>
  ({ ...pin, id: "pin-" + index, kind: "pin", name: "Pin", number: index + 1 })));
const floorPins = computed(() => pins.value.filter(pin => pin.floor === selectedFloor.value));
const filtered = computed(() => locations.value.filter(item =>
  item.floor === selectedFloor.value && !hidden.value.has(item.kind)));
const planBox = computed(() => {
  const { w, h, scale, u, v } = view.value;
  return [u - w / (2 * scale), v - h / (2 * scale), w / scale, h / scale].join(" ");
});
// Limit the on-screen line weight so narrow doors stay legible at either zoom limit.
const wallWidth = computed(() => Math.min(0.6, 0.2 + 1 / view.value.scale));
const scaleDistance = computed(() => [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000].find(n => n * view.value.scale >= 44) || 1000);
const status = computed(() => {
  if (showingReviewNotice.value && capture.value) {
    const { date, time, floor } = capture.value;
    return [t(notice.value), date, time, t(floors[floor].name)].join(" · ");
  }
  if (notice.value) return t(notice.value);
  if (!ready.value) return t("Loading floor plan…");
  if (placingPin.value) return t("Click the plan to place a pin. Esc cancels.");
  if (selected.value?.kind === "capture") return t("Capture at") + " " + capture.value.time + " · " + t(floor.value.name);
  if (selected.value) return t(selected.value.name) + " · " + t(floor.value.name);
  return t("Drag to pan · Scroll to zoom");
});

watchEffect(() => {
  document.documentElement.lang = language.value;
  document.title = mapName(map.entry) + " · " + t("Tarkov Field Map");
});

function loadPins() {
  try {
    const data = JSON.parse(localStorage.getItem(pinKey) || "[]");
    if (Array.isArray(data)) return data.filter(pin =>
      pin && Number.isFinite(pin.x) && Number.isFinite(pin.z) && containsPosition(pin) &&
      Number.isInteger(pin.floor) && floors[pin.floor]).map(pin => {
        // The original Woods and Lighthouse each had a single ground layer.
        if (["woods", "lighthouse"].includes(map.key) && pin.floor === 0 && !pin.floorId) {
          return { ...pin, floor: ground, floorId: floors[ground].id };
        }
        return pin;
      });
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
    notify(isFactory ? "Choose a point within the Factory plan." : "Choose a point inside this map.");
    return;
  }
  const pin = { x: position.x, z: position.z, floor: selectedFloor.value };
  if (["woods", "lighthouse"].includes(map.key)) pin.floorId = floor.value.id;
  saved.value.push(pin);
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

function chooseFloor(index, adjustView = true) {
  if (adjustView && index !== selectedFloor.value) frameLevel(floors[index].frame);
  selectedFloor.value = index;
  placingPin.value = false;
  selected.value = null;
  closeMobilePanel();
}

function selectPoint(item) {
  chooseFloor(item.floor, false);
  selected.value = item;
  hidden.value.delete(item.kind);
  focusPoint(item);
}

function setWatching(enabled) {
  if (watching.value === enabled) return;
  watching.value = enabled;
  clearBatch();
  if (enabled) {
    selected.value = null;
    placingPin.value = false;
    closeMobilePanel();
  }
}

function updatePosition(position) {
  if (!watching.value) return;
  notice.value = "";
  reviewCapture(position);
}

function reviewLatest(series) {
  const latest = series.entries[0];
  const previous = capture.value;
  const unchanged = previous && !previous.sample &&
    ["date", "time", "x", "y", "z"].every(key => previous[key] === latest[key]);
  // Recenter even if the same capture is already selected. The user may
  // have moved either camera or switched floors since the previous scan.
  reviewCapture(latest, series);
  notify(unchanged ? unchangedPosition : located);
}

function reviewCapture(value, series = null, index = 0) {
  if (showingReviewNotice.value) notice.value = "";
  batch.value = series;
  batchIndex.value = index;
  capture.value = { ...value, floor: floorAt(value), id: "capture", name: "Last capture", kind: "capture" };
  // Automatic markers belong to the current watch session, never map history.
  if (!watching.value) emit("capture", capture.value);
  selectPoint(capture.value);
  if (series || watching.value) selected.value = null;
}

function clearBatch() {
  if (showingReviewNotice.value) notice.value = "";
  if (selected.value?.kind === "capture") selected.value = null;
  batch.value = capture.value = null;
  emit("capture", null);
}

function changeFaction(value) {
  faction.value = value;
  if (selected.value?.kind === "exit") {
    selected.value = locations.value.find(item => item.id === selected.value.id) || null;
    if (selected.value) {
      selectedFloor.value = selected.value.floor;
      focusPoint(selected.value);
    }
  }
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

function handleWheel(event) {
  if (!event.altKey) return wheel(event);
  const index = selectedFloor.value + (event.deltaY < 0 ? 1 : -1);
  if (floors[index]) chooseFloor(index);
}

function onMapKey(event) {
  review.value?.handleShortcut(event);
  if (event.key !== "Escape" || document.querySelector("dialog[open]")) return;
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
  document.addEventListener("keydown", onMapKey);
  document.addEventListener("fullscreenchange", syncFullscreen);
});
onUnmounted(() => {
  document.removeEventListener("keydown", onMapKey);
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
    <MapPicker />
    <div class="header-actions">
      <ReferenceButton :initial-floor="selectedFloor" :initial-faction="faction" @notice="notify"
        :capture="syncPosition ? capture : null" :watching="watching" :notice="syncPosition && notice ? status : notice"
        @shortcut="review?.handleShortcut($event)" />
      <button id="review-button" class="primary" :title="t(watching ? 'Watching screenshots' : 'Review capture')" @click="review.open()"><ScanLine :size="17" />{{ t("Review capture") }}</button>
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
    <LayerPanel v-show="panel" :faction="faction" :locations="locations" @filter="changeFaction"
      :hidden="hidden" :pins="pins" :capture="capture" :placing="placingPin"
      :floor="selectedFloor" :selected="selected" @toggle="toggleLayer" @all="toggleAll" @select="selectPoint"
      @place="togglePlacement" @undo="removePin(floorPins.at(-1))" @close="panel = false" />
    <section class="workspace" :aria-label="isFactory ? t('Interactive Factory floor plan') : mapName(map.entry)">
      <button class="panel-toggle" :aria-label="t('Map layers')" :aria-expanded="panel" @click="panel = !panel">
        <ChevronLeft v-if="panel" :size="16" /><ChevronRight v-else :size="16" />
      </button>
      <div id="chart" ref="chart" role="group" :class="{ placing: placingPin }" tabindex="0"
        :aria-label="(isFactory ? t('Factory floor plan') : mapName(map.entry)) + ' · ' + t(floor.name)" :data-zoom="zoom"
        @wheel.prevent="handleWheel" @keydown="keydown"
        @pointerdown="start" @pointermove="move" @pointerup="end" @pointercancel="end" @lostpointercapture="end">
        <svg class="plan" :style="{ '--wall-width': wallWidth, '--outline-weight': Math.min(2.5, .68 + .12 * view.scale) + 'px' }" :viewBox="planBox" :width="view.w" :height="view.h">
          <MapArtwork :floor="selectedFloor" :use-tiles="Boolean(displayed.tiles && !tileStatus)"
            @ready="ready = true" @error="notice = 'Floor plan could not load. Reload to try again.'" />
          <TileFloor v-if="displayed.tiles" :key="selectedFloor" :level="displayed" :view="view" @status="tileStatus = $event" />
          <FactoryDetails v-if="ready && isFactory" :floor="selectedFloor" />
          <AccessPlan v-if="ready && !isFactory" :floor="selectedFloor" :show="!hidden.has('passage')" />
        </svg>
        <MapMarkers v-if="ready" :view="view" :points="filtered" :pins="floorPins" :selected="selected"
          :capture="capture?.floor === selectedFloor ? capture : null" :placing="placingPin" @select="selectPoint" />
      </div>
      <div class="top-tools">
        <button class="mobile-layers surface" :aria-label="t('Map layers')" @click="panel = true"><Layers :size="18" />{{ isFactory ? t("Factory") : t("Layers") }}</button>
        <div class="pin-tools surface">
          <button :aria-pressed="placingPin" @click="togglePlacement"><MapPinPlus :size="16" />{{ placingPin ? t("Cancel") : t("Place pin") }}</button>
          <button v-if="floorPins.length" :aria-label="t('Undo pin')" @click="removePin(floorPins.at(-1))"><Undo2 :size="16" /></button>
        </div>
        <button v-if="floor.detailTiles" class="surface detail-toggle" :aria-pressed="detailed" :title="t('Online detail')"
          :aria-label="t('Online detail')" @click="detailed = !detailed"><MapIcon :size="16" /><span>{{ t("Online detail") }}</span></button>
        <button v-if="capture" class="surface refocus" :aria-label="t('Locate capture')" @click="selectPoint(capture)"><LocateFixed :size="17" /></button>
      </div>
      <div class="compass" aria-hidden="true">
        <svg viewBox="0 0 80 80" :style="{ transform: 'rotate(' + (map.north || 0) + 'deg)' }">
          <circle cx="40" cy="40" r="29" stroke="#78838d" stroke-dasharray="1 5.074" fill="none" stroke-width="3"/>
          <circle cx="40" cy="40" r="24" stroke="#65707e" fill="#161e25" stroke-width=".75"/>
          <path fill="#ffc45c" d="M40 20 47 46 40 41 33 46Z"/>
          <path fill="#aab5bc" d="M40 60 33 45 40 42 47 45Z"/>
          <text x="40" y="9" text-anchor="middle" fill="#f9c369" font-size="11" font-weight="bold">N</text>
        </svg>
      </div>
      <label v-if="floors.length > 6" class="deck-picker surface">
        <Layers :size="16" />
        <select :value="selectedFloor" :aria-label="t('Choose level')" @change="chooseFloor(Number($event.target.value))">
          <option v-for="(level, i) in floors" :key="level.id" :value="i">{{ level.code }} · {{ t(level.name) }}</option>
        </select>
      </label>
      <div v-else-if="floors.length > 1" id="floors" class="floor-tools surface" role="group" :aria-label="t('Select floor')">
        <Layers :size="17" />
        <button v-for="i in floors.map((_, i) => i).reverse()" :key="i" :aria-label="t(floors[i].name)" :title="t(floors[i].name)"
          :aria-pressed="i === selectedFloor" @click="chooseFloor(i)">{{ isFactory ? ["B1", "1F", "2F", "3F"][i] : floors[i].code }}</button>
      </div>
      <div class="zoom-tools surface">
        <button :title="t('Zoom in')" :aria-label="t('Zoom in')" :disabled="zoom >= maxZoom" @click="zoomBy(1.35)"><Plus :size="19" /></button>
        <button :title="t('Zoom out')" :aria-label="t('Zoom out')" :disabled="zoom <= 0.55" @click="zoomBy(1 / 1.35)"><Minus :size="19" /></button>
        <button :title="t('Fit map')" :aria-label="t('Fit map')" @click="fit"><Expand :size="17" /></button>
      </div>
      <PointCard v-if="selected" :point="selected" @close="selected = null" @add="addPin(selected)"
        @remove="removePin(selected)" @focus="focusPoint(selected)" />
      <div v-if="watching" class="watch-bar surface" :class="{ raised: selected }">
        <i aria-hidden="true"></i>
        <div role="status" aria-live="polite">
          <strong>{{ t("Watching screenshots") }}</strong>
          <small v-if="capture">{{ capture.time }} · {{ t(floors[capture.floor].code) }}
            · X {{ capture.x.toFixed(1) }} · Z {{ capture.z.toFixed(1) }}</small>
          <small v-else>{{ t("Waiting for a new screenshot") }}</small>
        </div>
        <button id="stop-watching" type="button" :aria-label="t('Stop watching')" @click="review.stopWatching()">
          <Square :size="13" />{{ t("Stop") }}
        </button>
      </div>
      <div v-if="batch && !selected" class="batch-bar surface">
        <button :aria-label="t('Older capture')" :disabled="batchIndex === batch.entries.length - 1"
          @click="reviewCapture(batch.entries[batchIndex+1], batch, batchIndex+1)"><ChevronLeft :size="20" /></button>
        <div>
          <strong>{{ capture.date }} · {{ capture.time }}</strong>
          <small>{{ batch.entries.length - batchIndex }} / {{ batch.entries.length }} · {{ t(floors[capture.floor].name) }}
            · {{ t("Skipped") }} {{ batch.invalid + batch.outside }}</small>
        </div>
        <button :aria-label="t('Newer capture')" :disabled="batchIndex === 0"
          @click="reviewCapture(batch.entries[batchIndex-1], batch, batchIndex-1)"><ChevronRight :size="20" /></button>
        <button :aria-label="t('Clear review')" @click="clearBatch"><X :size="17" /></button>
      </div>
      <div class="scale"><span :style="{ width: scaleDistance * view.scale + 'px' }"></span>{{ scaleDistance }} m</div>
      <div class="hint" v-if="!placingPin && !notice && ready">
        <span><Mouse :size="14" />{{ t("Drag") }}{{ language === 'en' ? ' · ' : '' }}{{ t("Pan") }}</span>
        <span><Mouse :size="14" />{{ t("Wheel") }}{{ language === 'en' ? ' · ' : '' }}{{ t("Zoom") }}</span>
      </div>
      <div role="status" :class="placingPin || notice || !ready ? 'toast' : 'sr-only'">{{ status }}</div>
      <div v-if="floor.schematic" class="plan-tag surface">{{ t("Schematic") }}</div>
      <div v-if="displayed.tiles && tileStatus" class="tile-warning" role="status">{{ t(tileStatus) }}</div>
    </section>
  </main>
  <CaptureReview ref="review" v-model:share="shareReview" :watching="watching" @update:watching="setWatching"
    @position="updatePosition" @capture="reviewCapture" @latest="reviewLatest" @notice="notify" />
</template>

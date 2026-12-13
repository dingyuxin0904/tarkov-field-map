<script setup>
import { computed, inject, onMounted, ref } from "vue";
import { Plus, Minus, Expand, Layers } from "@lucide/vue";
import { mapName } from "./catalog.js";
import { t } from "./language.js";
import { exitFilters, forFaction } from "./points.js";
import { useMapViewport } from "./useMapViewport.js";
import MapArtwork from "./MapArtwork.vue";
import MapMarkers from "./MapMarkers.vue";
import TileFloor from "./TileFloor.vue";
import AccessPlan from "./AccessPlan.vue";
import FactoryDetails from "./FactoryDetails.vue";

// The reference view owns its navigation. No capture, camera or pin state is
// shared with the main window, even when the user reviews a batch of images.
const props = defineProps({ initialFloor: Number, initialFaction: String });
const map = inject("map");
const chart = ref(null);
const selected = ref(null);
const floor = ref(props.initialFloor);
const faction = ref(props.initialFaction);
const showLabels = ref(true);
const tileStatus = ref("");
const error = ref(false);
const level = computed(() => map.floors[floor.value]);
const { view, fit, focusPoint, frameLevel, zoomBy, wheel, start, move, end, keydown } =
  useMapViewport(chart, ref(false), () => {}, map);
onMounted(() => frameLevel(level.value.frame));
const box = computed(() => {
  const { w, h, u, v, scale } = view.value;
  return [u - w / scale / 2, v - h / scale / 2, w / scale, h / scale].join(" ");
});
const points = computed(() => showLabels.value ? forFaction(faction.value, map.points, map.project)
  .filter(p => p.floor === floor.value && ["exit", "transit", "passage", "landmark"].includes(p.kind)) : []);
function choose(index) {
  selected.value = null;
  floor.value = index;
  frameLevel(level.value.frame);
}
function select(point) {
  selected.value = point;
  focusPoint(point);
}
</script>

<template>
  <div class="reference-plan">
    <div class="reference-controls">
      <strong>{{ mapName(map.entry) }}</strong>
      <select :aria-label="t('Choose level')" :value="floor" @change="choose(Number($event.target.value))">
        <option v-for="(item, index) of map.floors" :key="item.id" :value="index">
          {{ item.code }} · {{ t(item.name) }}
        </option>
      </select>
      <select v-model="faction" :aria-label="t('Exit faction')" @change="selected = null">
        <option v-for="side in exitFilters" :key="side" :value="side">{{ t(side) }}</option>
      </select>
      <button :aria-pressed="showLabels" :aria-label="t('Layers')" @click="showLabels = !showLabels; selected = null">
        <Layers :size="17" />
      </button>
    </div>
    <div ref="chart" class="workspace reference-chart" tabindex="0" :aria-label="t('Reference map')"
      @wheel.prevent="wheel" @keydown="keydown" @pointerdown="start" @pointermove="move"
      @pointerup="end" @pointercancel="end" @lostpointercapture="end">
      <svg class="plan" :width="view.w" :height="view.h" :viewBox="box" :style="{ '--wall-width': Math.min(.6, .2 + 1 / view.scale) }">
        <MapArtwork :floor="floor" :use-tiles="Boolean(level.tiles && !tileStatus)" @error="error = true" />
        <TileFloor v-if="level.tiles" :key="floor" :level="level" :view="view" @status="tileStatus = $event" />
        <FactoryDetails v-if="map.key === 'factory'" :floor="floor" />
        <AccessPlan v-else :floor="floor" :show="showLabels" />
      </svg>
      <MapMarkers :view="view" :points="points" :pins="[]" :selected="selected" @select="select" />
      <div v-if="error || (level.tiles && tileStatus)" class="tile-warning">
        {{ t(error ? "Map unavailable" : tileStatus) }}
      </div>
    </div>
    <div class="reference-controls">
      <span>{{ selected ? t(selected.name) : level.schematic ? t("Schematic") : t("Reference only · No tracking") }}</span>
      <button :aria-label="t('Zoom out')" @click="zoomBy(1/1.35)"><Minus :size="16" /></button>
      <button :aria-label="t('Fit map')" @click="fit(); selected = null"><Expand :size="16" /></button>
      <button :aria-label="t('Zoom in')" @click="zoomBy(1.35)"><Plus :size="16" /></button>
    </div>
  </div>
</template>

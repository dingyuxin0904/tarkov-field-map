<script setup>
import { computed, inject, reactive, watchEffect } from "vue";

const props = defineProps({ level: Object, view: Object });
const emit = defineEmits(["status"]);
const map = inject("map");
const states = reactive(new Map());

// Convert the visible rectangle to the provider's tile grid. The URLs contain
// only public map, level and tile indices. Never send filenames or pin data.
const tiles = computed(() => {
  const { u, v, w, h, scale } = props.view;
  const [sx, tx, sy, ty] = map.tileTransform;
  const [minX, maxX, minZ] = map.bounds;
  const left = tx + sx * (map.rotation === 270 ? minZ : -maxX);
  const top = ty + sy * (map.rotation === 270 ? minX : minZ);
  const zoom = Math.max(map.minZoom, Math.min(map.maxZoom, Math.round(Math.log2(scale / sx))));
  const span = map.tileSize / 2 ** zoom;
  const width = span / sx, height = span / sy;
  const from = (pos, margin, factor) => Math.max(0, Math.floor((pos * factor + margin) / span));
  const startX = from(u - w / (2 * scale), left, sx);
  const startY = from(v - h / (2 * scale), top, sy);
  const endX = Math.min(2 ** zoom - 1, from(u + w / (2 * scale), left, sx));
  const endY = Math.min(2 ** zoom - 1, from(v + h / (2 * scale), top, sy));
  const result = [];
  for (let x = startX; x <= endX; x++) {
    for (let y = startY; y <= endY; y++) {
      result.push({
        href: "https://assets.tarkov.dev/maps/" + props.level.tiles + "/" + zoom + "/" + x + "/" + y + ".png",
        x: x * width - left / sx, y: y * height - top / sy, width, height,
      });
    }
  }
  return result;
});
const failed = computed(() => tiles.value.some(tile => states.get(tile.href) === "error"));
const loading = computed(() => tiles.value.some(tile => !states.has(tile.href)));
watchEffect(() => {
  const message = props.level.fallback ? "Offline plan · Approximate coverage"
    : "Some tiles are unavailable. Points remain accessible.";
  emit("status", failed.value ? message : loading.value ? "Loading floor plan…" : "");
});
</script>

<template>
  <g class="tile-floor" :visibility="level.fallback && (failed || loading) ? 'hidden' : 'visible'">
    <image v-for="tile in tiles" :key="tile.href" v-bind="tile" preserveAspectRatio="none"
      @load="states.set(tile.href, 'loaded')" @error="states.set(tile.href, 'error')" />
  </g>
</template>

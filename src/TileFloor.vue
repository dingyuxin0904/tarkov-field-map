<script setup>
import { computed, inject, onBeforeUnmount, onMounted, ref, shallowRef, useId, watch } from "vue";
import { visibleTiles } from "./tileGrid.js";
import { createTileLoader } from "./tileLoader.js";

const props = defineProps({ level: Object, view: Object });
const emit = defineEmits(["status"]);
const map = inject("map");
const base = ref(null);
const id = useId();
const shown = shallowRef([]);
const missing = shallowRef([]);
const preview = shallowRef([]);
let tiles = [];
let loader, host;
let frame, settle, deadline;

function paint() {
  frame = undefined;
  const { ready, failed } = loader;
  shown.value = tiles.filter(tile => ready.has(tile.href));
  missing.value = tiles.filter(tile => !ready.has(tile.href));
  if (!missing.value.length) preview.value = [];
  const loading = missing.value.length > failed;
  const fallback = props.level.fallback && !shown.value.length && !preview.value.length;
  const error = fallback ? "Offline plan · Approximate coverage"
    : "Some tiles are unavailable. Points remain accessible.";
  emit("status", loading ? "Loading floor plan…" : failed ? error : "");
}

function clearTimers() {
  clearTimeout(settle);
  clearTimeout(deadline);
  deadline = undefined;
}

function refresh() {
  clearTimers();
  const next = props.level.tiles ? visibleTiles(map, props.level.tiles, props.view) : [];
  // Only keep one earlier resolution, in the same map coordinates as the
  // new grid. An interrupted zoom can still use the last complete preview.
  if (next.length && tiles.length && next[0].width !== tiles[0].width) {
    if (!preview.value.length || shown.value.length > tiles.length / 2) preview.value = shown.value;
    if (preview.value[0]?.width === next[0].width) preview.value = [];
  }
  tiles = next;
  loader.update(tiles);
  host.cancelAnimationFrame(frame);
  paint();
}

onMounted(() => {
  const doc = base.value.ownerDocument;
  host = doc.defaultView;
  loader = createTileLoader(doc, () => {
    frame ??= host.requestAnimationFrame(paint);
  });
  refresh();
});

watch([() => props.level.tiles, () => props.view], ([layer, view], [lastLayer, lastView]) => {
  if (!loader) return;
  if (layer !== lastLayer) {
    tiles = [];
    preview.value = [];
    refresh();
  } else if (layer) {
    if (!tiles.length) return refresh();
    if (view.w === lastView.w && view.h === lastView.h && view.scale === lastView.scale
      && view.u === lastView.u && view.v === lastView.v) return;
    // The SVG viewBox moves immediately. Wait briefly for the camera to
    // settle before downloading, with a deadline for long drags.
    loader.pause();
    clearTimeout(settle);
    settle = setTimeout(refresh, 85);
    deadline ??= setTimeout(refresh, 450);
  }
});
onBeforeUnmount(() => {
  clearTimers();
  loader?.update([]);
  host?.cancelAnimationFrame(frame);
});

// Vue creates SVG nodes in the opener before moving them into a floating
// document. Set each keyed image's URL only after it reaches its owner.
const vTileSrc = {
  mounted(image, { value }) {
    image.setAttribute("href", value);
  },
};

// Tile images can contain transparency. Cut out the loaded regions so old
// streets or floor outlines never show through the incoming artwork.
function rectangle({ x, y, width, height }) {
  return `M${x} ${y}h${width}v${height}h${-width}Z`;
}
const gaps = computed(() => missing.value.map(rectangle).join(""));
const outsidePreview = computed(() => rectangle({
  x: -map.width, y: -map.height, width: map.width * 3, height: map.height * 3,
}) + preview.value.map(rectangle).join(""));
</script>

<template>
  <g ref="base" :clip-path="missing.length && shown.length ? 'url(#' + id + '-gaps)' : null">
    <g :clip-path="preview.length && level.fallback ? 'url(#' + id + '-base)' : null">
      <slot :use-tiles="!!shown.length && !missing.length" />
    </g>
    <g v-if="preview.length" class="tile-preview">
      <image v-for="{ href, ...area } in preview" :key="href" v-bind="area" v-tile-src="href" preserveAspectRatio="none" />
    </g>
  </g>
  <g v-if="level.tiles" class="tile-floor" :visibility="shown.length || preview.length ? 'visible' : 'hidden'">
    <defs>
      <clipPath :id="id + '-gaps'"><path :d="gaps" /></clipPath>
      <clipPath v-if="preview.length && level.fallback" :id="id + '-base'">
        <path :d="outsidePreview" clip-rule="evenodd" />
      </clipPath>
    </defs>
    <image v-for="{ href, ...area } in shown" :key="href" v-bind="area" v-tile-src="href" preserveAspectRatio="none" />
  </g>
</template>

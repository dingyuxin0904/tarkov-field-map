<script setup>
import { inject, onMounted, onUnmounted, ref, watch } from "vue";

const props = defineProps({ floor: { type: Number, required: true }, useTiles: Boolean });
const emit = defineEmits(["ready", "error"]);
const map = inject("map");
const container = ref(null);
const controller = new AbortController();
let artwork;

function showFloor() {
  if (!artwork) return;
  const base = map.floors[map.ground].id;
  const active = map.floors[props.floor].id;
  for (const layer of artwork.children) {
    if (layer.localName !== "g") continue;
    const id = layer.dataset.keepWithGroup || layer.id;
    const background = id === base && active !== base;
    const foreground = id === active && !props.useTiles;
    layer.style.display = foreground || (background && !map.imageBounds) ? "" : "none";
    layer.style.opacity = background ? "0.2" : "1";
  }
  // Some SVGs put their basement before the ground floor in paint order.
  const foreground = artwork.getElementById(active);
  if (foreground && active !== base) artwork.append(foreground);
}

watch(() => [props.floor, props.useTiles], showFloor);
onMounted(async () => {
  if (!map.svg) return emit("ready");
  try {
    const response = await fetch(map.svg, { signal: controller.signal });
    if (!response.ok) throw new Error("Map unavailable");
    const source = new DOMParser().parseFromString(await response.text(), "image/svg+xml").documentElement;
    if (source.localName !== "svg" || map.floors.some(level => !level.schematic && (!level.tiles || level.fallback) && !source.getElementById(level.id))) {
      throw new Error("Invalid artwork");
    }
    if (controller.signal.aborted) return;
    artwork = document.importNode(source, true);
    const [x1, x2, z1, z2] = map.imageBounds || map.bounds || [];
    const origin = map.imageBounds ? map.project({ x: x1, z: z1 }) : { u: 0, v: 0 };
    artwork.setAttribute("x", origin.u);
    artwork.setAttribute("y", origin.v);
    artwork.setAttribute("width", map.imageBounds ? z2 - z1 : map.width);
    artwork.setAttribute("height", map.imageBounds ? x2 - x1 : map.height);
    artwork.setAttribute("preserveAspectRatio", "none");
    container.value.append(artwork);
    showFloor();
    emit("ready");
  } catch {
    if (!controller.signal.aborted) emit("error");
  }
});
onUnmounted(() => controller.abort());
</script>

<template>
  <g id="art" ref="container" :data-map="map.key"></g>
</template>

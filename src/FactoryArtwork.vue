<script setup>
import { onMounted, onUnmounted, ref, watch } from "vue";
import { floors, height, width } from "../map.js";

const props = defineProps({ floor: { type: Number, required: true } });
const emit = defineEmits(["ready", "error"]);
const container = ref(null);
const controller = new AbortController();
let artwork;

function showFloor() {
  if (!artwork) return;
  for (const [index, floor] of floors.entries()) {
    const layer = artwork.getElementById(floor.id);
    const background = index === 1 && props.floor !== 1;
    layer.style.display = index === props.floor || background ? "" : "none";
    layer.style.opacity = background ? "0.2" : "1";
    if (background) artwork.prepend(layer);
  }
}

watch(() => props.floor, showFloor);
onMounted(async () => {
  try {
    const response = await fetch("./factory.svg", { signal: controller.signal });
    if (!response.ok) throw new Error("Map unavailable");
    const source = new DOMParser().parseFromString(await response.text(), "image/svg+xml").documentElement;
    if (source.localName !== "svg" || !floors.every(({ id }) => source.getElementById(id))) {
      throw new Error("Invalid Factory artwork");
    }
    if (controller.signal.aborted) return;
    artwork = document.importNode(source, true);
    artwork.setAttribute("width", width);
    artwork.setAttribute("height", height);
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
  <g id="art" ref="container"></g>
</template>

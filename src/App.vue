<script setup>
import { onUnmounted, ref, shallowRef } from "vue";
import { buildMap, factoryMap } from "./atlas.js";
import { t, useMapTerms } from "./language.js";
import { catalog } from "./catalog.js";
import MapWorkspace from "./MapWorkspace.vue";

const sources = import.meta.glob("./atlas/*.json", { import: "default" });
const current = shallowRef(factoryMap);
const failed = ref(false);
const loading = ref(false);
const captures = new Map();
let generation = 0;

async function navigate() {
  const key = catalog.find(entry => entry.key === location.hash.slice(1))?.key || "factory";
  const version = ++generation;
  failed.value = false;
  loading.value = true;
  try {
    const data = key === "factory" ? null : await sources["./atlas/" + key + ".json"]();
    if (version !== generation) return;
    const map = data ? buildMap(data) : factoryMap;
    useMapTerms(map.translations);
    current.value = map;
  } catch {
    if (version === generation) failed.value = true;
  } finally {
    if (version === generation) loading.value = false;
  }
}

navigate();
window.addEventListener("hashchange", navigate);
onUnmounted(() => window.removeEventListener("hashchange", navigate));
</script>

<template>
  <MapWorkspace v-if="!failed && !loading" :key="current.key" :map="current"
    :last-capture="captures.get(current.key)" @capture="captures.set(current.key, $event)" />
  <div v-else class="map-loading">
    <template v-if="failed">
      {{ t("Map unavailable") }}
      <button class="primary" @click="navigate">{{ t("Retry") }}</button>
      <a href="#factory">{{ t("Factory") }}</a>
    </template>
    <span v-else>{{ t("Loading floor plan…") }}</span>
  </div>
</template>

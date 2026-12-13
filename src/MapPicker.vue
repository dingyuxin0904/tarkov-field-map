<script setup>
import { inject, ref } from "vue";
import {
  Map as MapIcon, ChevronDown, Check, X, Factory, Landmark, Warehouse, Trees,
  ShoppingCart, Waves, RadioTower, TowerControl, Building2, FlaskConical, Waypoints, Ship, Snowflake,
} from "@lucide/vue";
import { catalog, mapName } from "./catalog.js";
import { language, t } from "./language.js";

const icons = { Factory, Landmark, Warehouse, Trees, ShoppingCart, Waves, RadioTower,
  TowerControl, Building2, FlaskConical, Waypoints, Ship, Snowflake };
const map = inject("map");
const picker = ref(null);
</script>

<template>
  <button class="map-switch" :aria-label="t('Switch map')" aria-haspopup="dialog" @click="picker.showModal()">
    <MapIcon :size="17" /><span>{{ mapName(map.entry) }}</span><ChevronDown :size="14" />
  </button>
  <dialog ref="picker" id="map-picker" aria-labelledby="picker-title" @click.self="picker.close()">
    <div>
      <div class="dialog-title">
        <h2 id="picker-title">{{ t("Choose a map") }} <small>{{ catalog.length }}</small></h2>
        <button :aria-label="t('Close dialog')" @click="picker.close()"><X :size="19" /></button>
      </div>
      <nav class="map-grid">
        <a v-for="entry in catalog" :key="entry.key" :href="'#' + entry.key" :aria-label="mapName(entry)"
          :aria-current="map.key === entry.key ? 'page' : null" @click="picker.close()">
          <component :is="icons[entry.icon]" :size="23" />
          <span>{{ mapName(entry) }}<small>{{ language === "en" ? entry.zh : entry.en }}</small></span>
          <Check v-if="map.key === entry.key" :size="15" />
        </a>
      </nav>
    </div>
  </dialog>
</template>

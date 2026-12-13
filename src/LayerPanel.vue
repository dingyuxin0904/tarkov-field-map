<script setup>
import { computed, inject, ref, watch } from "vue";
import { ArrowLeft, Eye, EyeOff, Layers, MapPin, MapPinPlus, Search, Undo2, X, ExternalLink } from "@lucide/vue";
import { categories, exitFilters, forFaction, matches } from "./points.js";
import { symbols } from "./factoryDetails.js";
import OpeningSymbol from "./OpeningSymbol.vue";
import { language, t } from "./language.js";
import MapBanner from "./MapBanner.vue";

const map = inject("map");
const { floors } = map;
const symbolKey = map.details ? { door: symbols.door, locked: symbols.locked } : symbols;
const props = defineProps({
  hidden: Set, pins: Array, capture: Object, placing: Boolean, selected: Object, floor: Number,
  locations: Array, faction: String,
});
defineEmits(["select", "toggle", "all", "place", "undo", "close", "filter"]);
const tab = ref("layers");
const category = ref("");
const query = ref("");
const limit = ref(100);
watch([category, query], () => { limit.value = 100; });
const groups = [
  { title: "Exits & travel", kinds: ["exit", "transit", "lock", "passage"] },
  { title: "Resources", kinds: ["crate", "medical", "tools", "computer", "safe", "register", "cache", "bags", "gear", "loose"] },
  { title: "Orientation", kinds: ["landmark"] },
];
const filters = exitFilters.map(name => ({
  name, count: forFaction(name, map.points, map.project).filter(point => point.kind === "exit").length,
}));
const totals = computed(() => Object.fromEntries(Object.keys(categories).map(key =>
  [key, props.locations.filter(point => point.kind === key).length])));
const results = computed(() => {
  const list = category.value ? props.locations.filter(item => item.kind === category.value) : props.locations;
  return list.filter(item => matches(item, query.value)).sort((a, b) =>
    Number(b.floor === props.floor) - Number(a.floor === props.floor) || a.floor - b.floor);
});

function switchTab(name) {
  tab.value = name;
  category.value = "";
  query.value = "";
}
</script>

<template>
  <aside class="sidebar" :aria-label="t('Map details')">
    <MapBanner :floor="floor" />
    <button class="close-side icon-btn" :aria-label="t('Close')" @click="$emit('close')"><X /></button>
    <div class="search-wrap">
      <Search :size="17" />
      <input v-model="query" :placeholder="t('Search locations or loot')" :aria-label="t('Search locations or loot')"
        @input="tab = 'layers'" @keydown.esc="query = ''">
      <button v-if="query" :aria-label="t('Clear search')" @click="query = ''"><X :size="16" /></button>
    </div>
    <nav class="sidebar-tabs">
      <button :aria-pressed="tab === 'layers'" @click="switchTab('layers')"><Layers :size="16" />{{ t("Layers") }}</button>
      <button :aria-pressed="tab === 'pins'" @click="switchTab('pins')"><MapPin :size="16" />{{ t("My pins") }}</button>
    </nav>
    <div class="sidebar-scroll">
      <div v-if="tab === 'layers' && (!category || category === 'exit')" class="exit-filter">
        <span>{{ t("Exit faction") }}</span>
        <div role="group" :aria-label="t('Exit faction')">
          <button v-for="option in filters" :key="option.name" :data-faction="option.name"
            :aria-pressed="faction === option.name" @click="$emit('filter', option.name)">
            {{ t(option.name) }} <small>{{ option.count }}</small>
          </button>
        </div>
      </div>
      <template v-if="tab === 'pins'">
        <div class="pin-actions">
          <button class="primary" :aria-pressed="placing" @click="$emit('place')"><MapPinPlus :size="16" />{{ placing ? t("Cancel") : t("Place pin") }}</button>
          <button class="flat" :disabled="!pins.some(pin => pin.floor === floor)" @click="$emit('undo')"><Undo2 :size="15" />{{ t("Undo pin") }}</button>
        </div>
        <div v-if="!pins.length" class="empty-state">
          <MapPin :size="26" /><strong>{{ t("No pins yet") }}</strong><p>{{ t("Choose Place pin, then click on the map.") }}</p>
        </div>
        <button v-for="pin in pins" :key="pin.id" class="row" @click="$emit('select', pin)">
          <MapPin :size="17" class="gold" />{{ t("Pin") }} {{ pin.number }}<small>{{ t(floors[pin.floor].name) }}</small>
        </button>
      </template>
      <template v-else-if="category || query.trim()">
        <div class="group-title result-heading">
          <button @click="switchTab('layers')"><ArrowLeft :size="15" />{{ t("Back") }}</button>
          <span>{{ category ? t(categories[category].label) : t("Results") }} · {{ results.length }}</span>
        </div>
        <p v-if="!results.length" class="empty-state">{{ t("No results") }}</p>
        <button v-for="item in results.slice(0, limit)" :key="item.id" class="row result-row"
          :aria-pressed="selected?.id === item.id" @click="$emit('select', item)">
          <component :is="categories[item.kind].icon" :size="17" :color="categories[item.kind].color" />
          <span>{{ t(item.name) }}<template v-if="item.count > 1"> × {{ item.count }}</template><em v-if="item.items && item.kind !== 'lock'">{{ item.x.toFixed(1) }} / {{ item.z.toFixed(1) }}</em></span>
          <span v-if="item.kind === 'exit'" class="faction" :data-faction="item.faction">{{ item.factionLabel }}</span>
          <small>{{ t(floors[item.floor].code) }}</small>
        </button>
        <button v-if="results.length > limit" class="row gold" @click="limit += 100">{{ t("Show more") }}</button>
      </template>
      <template v-else>
        <section v-for="(group, index) in groups" :key="group.title" class="layer-section"
          v-show="index === 0 || group.kinds.some(key => totals[key])">
          <div class="group-title">
            <h2>{{ t(group.title) }}</h2>
            <button v-if="index === 0" @click="$emit('all')">{{ hidden.size ? t("Show all") : t("Hide all") }}</button>
          </div>
          <div v-for="kind in group.kinds.filter(key => totals[key] || key === 'exit')" :key="kind" class="layer-row" :class="{ muted: hidden.has(kind) }">
            <button class="row" @click="category = kind">
              <component :is="categories[kind].icon" :size="18" :color="categories[kind].color" />
              <span>{{ t(categories[kind].label) }}</span>
              <small>{{ totals[kind] }}</small>
            </button>
            <button class="eye" :aria-pressed="!hidden.has(kind)" @click="$emit('toggle', kind)"
              :aria-label="t(hidden.has(kind) ? 'Show' : 'Hide') + ' ' + t(categories[kind].label)">
              <EyeOff v-if="hidden.has(kind)" :size="16" /><Eye v-else :size="16" />
            </button>
          </div>
        </section>
      </template>
    </div>
    <button v-if="capture" class="capture-summary" @click="$emit('select', capture)">
      <span id="capture-time">{{ capture.sample ? t("Sample") + " · " : "" }}{{ capture.date }} · {{ capture.time }}</span>
      <span class="coordinates">
        <span v-for="axis in ['x', 'y', 'z']" :key="axis">{{ axis.toUpperCase() }} <b :id="'coord-' + axis">{{ capture[axis].toFixed(2) }}</b></span>
      </span>
      <span class="gold">{{ t("Locate capture") }} ↗</span>
    </button>
    <details class="map-key">
      <summary>{{ t("Map key") }}</summary>
      <div>
        <span v-for="(text, type) in symbolKey" :key="type">
          <svg viewBox="-1.2 -1.2 2.4 2.4" width="22" height="22" aria-hidden="true">
            <OpeningSymbol :type="type" :width="1.95" />
          </svg>
          {{ t(text) }}
        </span>
        <span><i></i>{{ t("Stairs") }}</span>
        <span v-if="map.details"><svg width="22" height="22"><path d="M0 11h22" stroke="#91ffe8" stroke-width="2" stroke-dasharray="4 3" /></svg>{{ t("Passage sketch") }}</span>
      </div>
    </details>
    <a class="credits" :href="language === 'zh-CN' ? './CREDITS.zh-CN.md' : './CREDITS.md'" target="_blank" rel="noopener">
      {{ t("Map credits") }} <ExternalLink :size="13" />
    </a>
  </aside>
</template>

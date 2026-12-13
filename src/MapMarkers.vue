<script setup>
import { computed, inject } from "vue";
import { MapPin, LocateFixed } from "@lucide/vue";
import { categories } from "./points.js";
import { screenPoint } from "./useMapViewport.js";
import { t } from "./language.js";

const props = defineProps({
  view: Object, points: Array, pins: Array, selected: Object, capture: Object, placing: Boolean,
});
defineEmits(["select"]);
const map = inject("map");
const order = ["exit", "landmark", "transit", "passage", "lock", "safe", "medical", "cache", "computer",
  "tools", "crate", "bags", "register", "gear", "loose"];
const sorted = computed(() => {
  const current = props.selected?.id;
  const priority = point => current === point.id ? -1 : order.indexOf(point.kind);
  return props.points.slice().sort((a, b) => priority(a) - priority(b));
});
const exits = computed(() => props.points.filter(p => p.kind === "exit"));
const visible = computed(() => {
  const view = props.view;
  const results = [];
  const obstacles = [];
  const anchors = exits.value.map(point => screenPoint(view, point));
  for (const point of sorted.value) {
    const { x, y } = screenPoint(view, point);
    const active = props.selected?.id === point.id;
    if (x < -40 || x > view.w + 40 || y < -25 || y > view.h + 48) continue;
    const landmark = point.kind === "landmark", exit = point.kind === "exit";
    const labelWidth = exit || landmark ? Array.from(t(point.name)).reduce(
      (sum, c) => sum + (c.charCodeAt(0) > 255 ? 13 : 7.6), 0) : 0;
    const halfWidth = exit ? labelWidth / 2 + (point.faction.includes("/") ? 63 : 45) : landmark ? labelWidth / 2 + 6
      : Math.max(16, Math.min(29, 128 / view.scale));
    const inset = halfWidth + 5;
    const rail = !view.compact && Math.abs(y - view.h / 2) < 145 ? 64 : 0;
    const offset = exit && x >= 0 && x <= view.w ? Math.max(inset, Math.min(x, view.w - inset - rail)) - x : 0;
    const halfHeight = exit ? 24 : landmark ? 14 : halfWidth;
    // On phones the floor controls move above the plan, next to the pin tools.
    const nearTools = (x < 235 + halfWidth && y < 108) ||
      (view.compact && x > view.w - 170 - halfWidth && y < 150);
    const coversIcon = cy => anchors.some(a => Math.abs(a.x - x - offset) < halfWidth + 12 && Math.abs(a.y - cy) < 26);
    const below = exit && (y < 49 || nearTools || (map.key !== "factory" && coversIcon(y - 30)) || obstacles.some(box => box.exit &&
      Math.abs(box.x - (x + offset)) < box.w + halfWidth && Math.abs(box.y - (y - 30)) < 34));
    const centerY = exit ? y + (below ? 30 : -30) : y - (landmark ? 10 : 19);
    const collision = obstacles.some(box =>
      Math.abs(box.x - (x + offset)) < box.w + halfWidth && Math.abs(box.y - centerY) < box.h + halfHeight);
    if (!active && collision && !exit) continue;
    if (exit && !active && map.key !== "factory" &&
      (collision || coversIcon(centerY) || halfWidth * 2 > view.w - 10 || (view.w < 550 && anchors.length > 4))) {
      // Keep the actual exit position visible in dense groups. The list always
      // carries the full name, and selecting the compact icon expands it.
      results.push({ point, exit, compact: true, x, y, offset: 0, meta: categories.exit });
      obstacles.push({ x, y, w: 15, h: 15, exit });
      continue;
    }
    results.push({ point, active, landmark, exit, below, x: x + offset, offset, y, meta: categories[point.kind] });
    obstacles.push({ x: x + offset, y: centerY, w: halfWidth, h: halfHeight, exit });
  }
  return results;
});

function position(point) {
  const { x, y } = screenPoint(props.view, map.project(point));
  return { left: x + "px", top: y + "px" };
}
</script>

<template>
  <div class="markers" :class="{ placing }">
    <button v-for="marker in visible" :key="marker.point.id" type="button" class="marker"
      :class="{ active: marker.active, landmark: marker.landmark, exit: marker.exit, below: marker.below, compact: marker.compact }"
      :title="marker.compact ? t(marker.point.name) + ' · ' + marker.point.factionLabel : null"
      :data-faction="marker.exit ? marker.point.faction : null" :aria-description="marker.point.factionLabel"
      :style="{ left: marker.x + 'px', top: marker.y + 'px', '--color': marker.meta.color, '--shift': -marker.offset + 'px' }"
      :aria-label="t(marker.point.name)" :aria-pressed="marker.active"
      @pointerdown.stop @click.stop="$emit('select', marker.point)">
      <component :is="marker.meta.icon" v-if="!marker.landmark" :size="marker.exit ? 17 : 15" :stroke-width="2.4" />
      <span v-if="marker.exit || marker.landmark">{{ t(marker.point.name) }}</span>
      <span v-else class="marker-label" aria-hidden="true">{{ t(marker.point.name) }}</span>
      <span v-if="marker.exit" class="exit-badge">{{ marker.point.factionLabel }}</span>
    </button>
    <div id="pins">
      <button v-for="pin in pins" :key="pin.id" class="user-pin" :style="position(pin)"
        :aria-label="t('Pin') + ' ' + pin.number" @pointerdown.stop @click.stop="$emit('select', pin)">
        <MapPin :size="27" fill="#efb753" color="#241a0c" :stroke-width="1.6" />
      </button>
    </div>
    <button v-if="capture" id="fix" class="user-pin capture-pin" :style="position(capture)"
      :aria-label="t('Locate capture')" @pointerdown.stop @click.stop="$emit('select', capture)">
      <LocateFixed :size="27" />
    </button>
  </div>
</template>

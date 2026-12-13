<script setup>
import { computed } from "vue";
import { Crosshair, MapPinPlus, X, Trash2, MapPin } from "@lucide/vue";
import { floors } from "../map.js";
import { categories, nearestLandmark } from "./points.js";
import { t } from "./language.js";

const props = defineProps({ point: { type: Object, required: true } });
defineEmits(["add", "remove", "close", "focus"]);
const category = computed(() => categories[props.point.kind] || {
  color: "#f5b952", icon: props.point.kind === "pin" ? MapPin : Crosshair,
  label: props.point.kind === "pin" ? "My pins" : "Last capture",
});
const nearby = computed(() => nearestLandmark(props.point));
</script>

<template>
  <section class="point-card" :style="{ '--color': category.color }" :aria-label="t(category.label)">
    <div class="point-kicker">
      <component :is="category.icon" :size="17" />{{ t(category.label) }}
      <span> / </span>{{ t(floors[point.floor].name) }}
      <button :aria-label="t('Close')" @click="$emit('close')"><X :size="18" /></button>
    </div>
    <h2>
      {{ t(point.name) }}<span v-if="point.count > 1"> × {{ point.count }}</span><span v-if="point.number"> {{ point.number }}</span>
      <span v-if="point.faction" class="faction" :data-faction="point.faction">{{ point.factionLabel }}</span>
    </h2>
    <p v-if="point.description">{{ t(point.description) }}</p>
    <p v-if="point.kind === 'exit'">{{ t("Check the available exits in your raid.") }}</p>
    <p v-if="point.items">{{ t(point.kind === "loose" ? "Possible spawn. Items vary by raid." : "Possible container location. Availability and contents vary by raid.") }}</p>
    <p v-if="point.items?.length">{{ t("Possible contents") }} · {{ point.items.map(t).join(" / ") }}</p>
    <p v-if="nearby && point.kind !== 'landmark'">{{ t("Nearby landmark") }} · {{ t(nearby.name) }}</p>
    <footer>
      <button class="coords-action" :title="t('Center on point')" @click="$emit('focus')"><Crosshair :size="15" /> X {{ point.x.toFixed(1) }} · Z {{ point.z.toFixed(1) }}</button>
      <button v-if="point.kind === 'pin'" @click="$emit('remove')"><Trash2 :size="15" />{{ t("Remove pin") }}</button>
      <button v-else @click="$emit('add')"><MapPinPlus :size="15" />{{ t("Add pin here") }}</button>
    </footer>
  </section>
</template>

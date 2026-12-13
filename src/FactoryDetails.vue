<script setup>
import { computed } from "vue";
import { floors, height, width } from "../map.js";
import { details } from "./factoryDetails.js";
import OpeningSymbol from "./OpeningSymbol.vue";

const props = defineProps({ floor: { type: Number, required: true } });
const layer = computed(() => details[floors[props.floor].id]);
</script>

<template>
  <svg class="factory-details" :data-layer="floors[floor].id" :width="width" :height="height"
    viewBox="0 0 130.81831 141.23242" preserveAspectRatio="none">
    <path v-if="layer.floor" :d="layer.floor" fill="#819098" />
    <path class="wall" :d="layer.walls.join(' ')" />
    <g fill="#111c26">
      <rect v-for="[x, y] in layer.pillars" :key="x + ',' + y" :x="x - .38" :y="y - .46" width=".76" height=".92" />
    </g>
    <OpeningSymbol v-for="[x, y, angle, span, type, note] in layer.openings" :key="x + ',' + y"
      :transform="'translate(' + x + ' ' + y + ')'" :angle="angle" :width="span" :type="type" :note="note" />
  </svg>
</template>

<script setup>
import { computed, inject } from "vue";
import { t } from "./language.js";
import OpeningSymbol from "./OpeningSymbol.vue";

const props = defineProps({ floor: Number, show: Boolean });
const map = inject("map");
const sites = computed(() => map.details.filter(p => p.floor === props.floor));
</script>

<template>
  <g v-if="show || map.floors[floor].schematic" class="access-plan" stroke-linecap="round" stroke-linejoin="round" fill="none">
    <g v-for="p in sites" :key="p.id" class="site" :transform="'translate('+ p.u +' '+ p.v +') rotate('+ p.angle +')'">
      <title>{{ t(p.name) }} · {{ t("Schematic") }}</title>
      <path v-if="p.outline" :d="p.outline" fill="#77838b" stroke="#15222b" stroke-width=".52" />
      <path v-if="p.walls" :d="p.walls" stroke="#10202b" stroke-width=".44" />
      <template v-if="show">
        <path :d="p.passage" stroke="#182832" stroke-width=".6" />
        <path :d="p.passage" stroke="#91ffe8" stroke-width=".26" stroke-dasharray=".75 .7" />
        <g v-for="([x,y,angle],i) of p.stairs" :key="'s'+i" :transform="'translate('+x+' '+y+') rotate('+angle+')'">
          <rect x="-1.6" y="-1" width="3.2" height="2" rx=".15" stroke="#17232d" stroke-width=".16" fill="#343f48" />
          <path d="M-1.25-.85V.85M-.75-.85V.85M-.25-.85V.85M.25-.85V.85M.75-.85V.85M1.25-.85V.85"
            stroke="#ffd483" stroke-width=".29" />
        </g>
        <g v-for="([x,y,angle,width,type],i) in p.doors" :key="'d'+i" :transform="'translate('+x+' '+y+')'">
          <OpeningSymbol :angle="angle" :width="width" :type="type" />
        </g>
      </template>
    </g>
  </g>
</template>

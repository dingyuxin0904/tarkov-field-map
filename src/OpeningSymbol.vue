<script setup>
import { symbols } from "./factoryDetails.js";
import { t } from "./language.js";

defineProps({
  type: { type: String, default: "door" },
  width: { type: Number, default: 1.6 },
  angle: { type: Number, default: 0 },
  note: String,
});
</script>

<template>
  <g :class="['opening', type]" fill="none" stroke="#10202b" stroke-linejoin="round">
    <title>{{ t(note || symbols[type]) }}</title>
    <g v-if="type === 'drop'" :transform="'scale(' + width / 2 + ')'">
      <circle r="1" fill="#10202b" stroke="#ccf2fc" stroke-dasharray=".32 .2" stroke-width=".14" />
      <path d="M0 -.61V.5M-.47 .04 0 .51 .47 .04" stroke="#ccf2fc" stroke-width=".22" />
    </g>
    <g v-else :transform="'rotate(' + angle + ')'">
      <!-- Clear just the threshold, including outlines on compound floor paths. -->
      <rect :x="-width/2" y="-.49" :width="width" height=".98" fill="#819098" stroke="none" />
      <path :d="'M' + -width/2 + ' 0h' + width" stroke-width=".56" />
      <path :d="'M' + -width/2 + ' 0h' + width" stroke-width=".3" :stroke-dasharray="type === 'vault' ? '.33 .16' : null"
        :stroke="type === 'vault' ? '#86ccff' : '#86ffea'" />
      <path :d="'M' + -width/2 + ' -.42v.84M' + width/2 + ' -.42v.84'" stroke-width=".14" />
    </g>
    <g v-if="type === 'locked'" stroke-width=".15" fill="#ffcc61">
      <path d="M-.42 -.24V-.5a.42 .42 0 0 1 .84 0v.26" fill="none" stroke-width=".32" />
      <path d="M-.42 -.24V-.5a.42 .42 0 0 1 .84 0v.26" fill="none" stroke="#ffcc61" />
      <rect x="-.68" y="-.3" width="1.36" height=".97" rx=".16" />
      <path d="M0 0V.39" stroke-width=".2" />
    </g>
    <g v-if="type === 'breach'">
      <path d="M0 -.87 .87 0 0 .87 -.87 0Z" fill="#ff8c72" stroke-width=".14" />
      <path d="M-.28 -.28 .28 .28M-.28 .28 .28 -.28" stroke-width=".18" />
    </g>
  </g>
</template>

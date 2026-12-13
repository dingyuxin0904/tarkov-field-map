<script setup>
import { inject } from "vue";
import { mapName } from "./catalog.js";
import { language, t } from "./language.js";
defineProps({ floor: Number });
const map = inject("map");
const landscape = ["woods", "lighthouse", "shoreline", "reserve"].includes(map.key);
const city = ["streets-of-tarkov", "ground-zero", "interchange"].includes(map.key);
const sea = ["icebreaker", "terminal"].includes(map.key);
</script>

<template>
  <div class="factory-banner">
    <svg aria-hidden="true" viewBox="0 0 300 94" preserveAspectRatio="xMaxYMax slice">
      <defs>
        <linearGradient id="smoke" x1="0" x2="1" y1="1" y2="0">
          <stop stop-color="#202830"/><stop offset="1" stop-color="#56636a"/>
        </linearGradient>
        <linearGradient id="fade">
          <stop stop-color="#171c21"/><stop offset="1" stop-color="#171c21" stop-opacity="0"/>
        </linearGradient>
      </defs>
      <path fill="url(#smoke)" d="M0 0H300V94H0Z"/>
      <g v-if="landscape">
        <path fill="#344947" d="M0 59L102 51L132 61L203 26L228 35L258 19L300 39V94H0Z"/>
        <path fill="#273b39" d="M0 53L113 40L169 53L213 44L243 57L300 32V94H0Z"/>
        <path v-for="(size,i) in [1, .8, .6, .7, .93, .76, 1.13, .8, .77, 1.25, .67, .95]" :key="i" fill="#152427"
          :transform="'translate(' + (108+i*18) + ' 80) scale(' + size + ')'"
          d="M0-52L-8-29H-5L-12-15H-8L-16-2H-2V5H2V-2H16L8-15H12L5-29H8Z"/>
        <path fill="#142026" d="M0 70L200 77L300 64V94H0Z"/>
      </g>
      <g v-else-if="city">
        <path fill="#2c3943" d="M68 94V45H140V32H182V48H215V22H246V43H277V34H300V94Z"/>
        <path fill="#17222c" d="M86 94V61H174V28H203V72H233V55H254V9H277V66H300V94Z"/>
        <path stroke="#77838a" stroke-width="3" stroke-dasharray="4 3"
          d="M178 37H201M178 44H201M178 51H201M178 58H201M258 18H275M258 25H275M258 32H275M258 39H275M258 46H275M258 53H275"/>
        <path fill="#12191f" d="M104 94V73H153V63H219V77H262V69H300V94Z"/>
      </g>
      <g v-else-if="sea">
        <path fill="#35454d" d="M33 75L148 28L196 49L234 30L253 42L300 26V75Z"/>
        <path stroke="#1b262c" stroke-width="2" d="M247 33V8M239 13H255M184 58V30L216 49"/>
        <path fill="#17242b" d="M135 60H211V47H225V31H237V24H255V32H265V49H297L282 74H158Z"/>
        <path stroke="#839398" stroke-width="4" stroke-dasharray="6 3" d="M229 37H261M229 45H261"/>
        <path fill="#13232d" d="M0 72H300V94H0Z"/>
        <path stroke="#405562" stroke-width="2" d="M198 78H260M223 84H246M269 81H285M172 82H192"/>
      </g>
      <g v-else>
      <g fill="#313c42">
        <path d="M60 94V58H115V46H142V61H150V45H170L180 37V54H221V43H231V66H300V94Z"/>
        <path d="M140 66L143 25H147L149 66M265 65L268 23H271L273 68M252 66L253 37H257L258 66"/>
      </g>
      <g stroke="#232c32" stroke-width="1.4" fill="none">
        <path d="M190 66V17H237V20H189M197 11H229V15H197ZM190 37H231V39H190M192 34L200 22L206 34L214 22L222 34L229 22V54M183 68V28L213 53H254"/>
        <path d="M264 72V44H294V70M267 42V32H272V39H290V30M127 68V38H175V49H143M225 62V50H299"/>
      </g>
      <path fill="#1b2229" d="M0 94V81H100V72H121V63L147 49V64L170 51V61H185V37H195V55H209L212 6H219L222 57H234L235 19H241L243 57H263V65H274V58H300V94Z"/>
      <path stroke="#768184" stroke-width="2" d="M211 11H220M211 16H220M235 24H241M235 29H241"/>
      <path fill="#12191f" d="M118 94V79L156 64V73L180 65V72H210V63H261V78L300 64V94Z"/>
      <path stroke="#667175" stroke-width="3" stroke-dasharray="5 2" d="M168 81H200M218 70H253M218 77H253M265 85H294"/>
      </g>
      <path fill="url(#fade)" d="M0 0H276V94H0Z"/>
    </svg>
    <h1>{{ mapName(map.entry) }}</h1>
    <span v-if="map.key === 'factory'">{{ t("Industrial complex · 4 levels") }}</span>
    <span v-else>{{ language === "en" ? map.floors.length + (map.floors.length === 1 ? " level" : " levels") : "共 " + map.floors.length + " 层" }} · {{ t(map.floors[floor].name) }}</span>
    <span v-if="map.floors[floor].tiles" class="source-note">
      {{ t("Online floor plan") }}
      {{ map.key === "icebreaker" ? t("Approximate alignment") : "" }}
    </span>
  </div>
</template>

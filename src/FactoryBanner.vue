<script setup>
import { t } from "./language.js";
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
      <path fill="url(#fade)" d="M0 0H276V94H0Z"/>
    </svg>
    <h1>{{ t("Factory") }}</h1>
    <span>{{ t("Industrial complex · 4 levels") }}</span>
  </div>
</template>

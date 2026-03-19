<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import Map from 'ol/Map'
import View from 'ol/View'
import TileLayer from 'ol/layer/Tile'
import XYZ from 'ol/source/XYZ'
import { fromLonLat } from 'ol/proj'
import 'ol/ol.css'

const mapContainer = ref<HTMLDivElement>()
let map: Map

onMounted(() => {
  map = new Map({
    target: mapContainer.value,
    layers: [
      new TileLayer({
        source: new XYZ({
          url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}',
          attributions: '© OpenStreetMap contributors, © CARTO',
        }),
      }),
    ],
    view: new View({
      center: fromLonLat([85.0, 26.0]),
      zoom: 5.8,
    }),
  })
})

onUnmounted(() => {
  map?.setTarget(undefined)
})
</script>

<template>
  <div ref="mapContainer" class="map-container" />
</template>

<style scoped>
.map-container {
  width: 100%;
  height: 100%;
}
</style>

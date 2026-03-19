<script setup lang="ts">
import MapView from '@/components/MapView.vue'
import ChatPanel from '@/components/ChatPanel.vue'
</script>

<template>
  <main>
    <MapView />
    <ChatPanel />
  </main>
</template>

<style scoped>
main {
  position: relative;
  width: 100%;
  height: 100vh;
  overflow: hidden;
}
</style>

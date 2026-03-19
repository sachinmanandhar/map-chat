<script setup lang="ts">
import { RouterView } from 'vue-router'

import { storeToRefs } from 'pinia'
import { ref, onMounted } from 'vue'
import NotificationContainer from '@/components/common/NotificationContainer.vue'



onMounted(async () => {

})
</script>

<template>
  <Transition name="page" mode="out-in">
    <RouterView />
  </Transition>
  <NotificationContainer />
</template>

<style scoped>
/* Page transition animations */
.page-enter-active {
  transition: all 0.3s ease-out;
}

.page-leave-active {
  transition: all 0.3s ease-in;
}

.page-enter-from {
  opacity: 0;
  transform: translateY(10px);
}

.page-leave-to {
  opacity: 0;
  transform: translateY(-10px);
}
</style>

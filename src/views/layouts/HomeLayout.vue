<script setup lang="ts">
import SiteHeader from '@/components/Header.vue'
import LandingPage from '@/views/LandingPage.vue'
import SiteFooter from '@/components/Footer.vue'
</script>

<template>
  <div class="bg-white min-h-screen flex flex-col w-full p-0 m-0">
    <!-- Header section -->
    <SiteHeader class="w-full" />

    <!-- Main content -->
    <main class="flex-1 w-full overflow-y-auto">
      <div class="w-full">
        <div class="flex flex-col min-h-[90vh] w-full">
          <router-view />
        </div>
      </div>
    </main>

    <!-- Footer section -->
    <SiteFooter class="w-full" />
  </div>
</template>

<style>
* {
  line-height: 1.7rem;
  font-family: 'Roboto', sans-serif;
}

html,
body,
#app {
  height: 100%;
  margin: 0;
  padding: 0;
}

.col_white_amrc {
  color: #fff;
}
</style>

<script setup lang="ts">
import { useNotification } from '@/composables/useNotification'

const { notifications, removeNotification } = useNotification()
</script>

<template>
  <div class="fixed top-4 right-4 z-50 space-y-2 pointer-events-none">
    <TransitionGroup name="notification" tag="div">
      <div
        v-for="notification in notifications"
        :key="notification.id"
        :class="[
          'max-w-md w-full px-6 py-4 rounded-lg shadow-lg flex items-center gap-3 pointer-events-auto',
          notification.type === 'success'
            ? 'bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800'
            : notification.type === 'error'
              ? 'bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800'
              : notification.type === 'warning'
                ? 'bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800'
                : 'bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800',
        ]"
      >
        <span
          :class="[
            'material-icons text-xl flex-shrink-0',
            notification.type === 'success'
              ? 'text-green-600 dark:text-green-400'
              : notification.type === 'error'
                ? 'text-red-600 dark:text-red-400'
                : notification.type === 'warning'
                  ? 'text-yellow-600 dark:text-yellow-400'
                  : 'text-blue-600 dark:text-blue-400',
          ]"
        >
          {{
            notification.type === 'success'
              ? 'check_circle'
              : notification.type === 'error'
                ? 'error'
                : notification.type === 'warning'
                  ? 'warning'
                  : 'info'
          }}
        </span>
        <p
          :class="[
            'flex-1 text-sm font-medium',
            notification.type === 'success'
              ? 'text-green-900 dark:text-green-100'
              : notification.type === 'error'
                ? 'text-red-900 dark:text-red-100'
                : notification.type === 'warning'
                  ? 'text-yellow-900 dark:text-yellow-100'
                  : 'text-blue-900 dark:text-blue-100',
          ]"
        >
          {{ notification.message }}
        </p>
        <button
          @click="removeNotification(notification.id)"
          :class="[
            'p-1 rounded hover:bg-black/10 transition-colors flex-shrink-0',
            notification.type === 'success'
              ? 'text-green-600 dark:text-green-400'
              : notification.type === 'error'
                ? 'text-red-600 dark:text-red-400'
                : notification.type === 'warning'
                  ? 'text-yellow-600 dark:text-yellow-400'
                  : 'text-blue-600 dark:text-blue-400',
          ]"
        >
          <span class="material-icons text-lg">close</span>
        </button>
      </div>
    </TransitionGroup>
  </div>
</template>

<style scoped>
.notification-enter-active,
.notification-leave-active {
  transition: all 0.3s ease;
}

.notification-enter-from {
  opacity: 0;
  transform: translateX(100%);
}

.notification-leave-to {
  opacity: 0;
  transform: translateX(100%);
}

.notification-move {
  transition: transform 0.3s ease;
}
</style>

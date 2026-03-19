import { ref } from 'vue'

export interface Notification {
  message: string
  type: 'success' | 'error' | 'info' | 'warning'
  id: number
}

const notifications = ref<Notification[]>([])
let notificationId = 0

export function useNotification() {
  const showNotification = (
    message: string,
    type: 'success' | 'error' | 'info' | 'warning' = 'info',
    duration = 5000,
  ) => {
    const id = ++notificationId
    const notification: Notification = { message, type, id }

    notifications.value.push(notification)

    // Auto-remove after duration
    if (duration > 0) {
      setTimeout(() => {
        removeNotification(id)
      }, duration)
    }

    return id
  }

  const removeNotification = (id: number) => {
    const index = notifications.value.findIndex((n) => n.id === id)
    if (index > -1) {
      notifications.value.splice(index, 1)
    }
  }

  const clearAllNotifications = () => {
    notifications.value = []
  }

  return {
    notifications,
    showNotification,
    removeNotification,
    clearAllNotifications,
  }
}

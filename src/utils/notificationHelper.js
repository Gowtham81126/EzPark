export const isNotificationForUser = (notification, userId) => {
  if (!notification || !userId) return false
  if ((notification.dismissedBy || []).includes(userId)) return false
  if (Array.isArray(notification.targetUserIds)) {
    return notification.targetUserIds.includes(userId)
  }
  if (!notification.forUserId) return true
  return notification.forUserId === userId
}

export const isNotificationUnread = (notification, userId) => {
  if (!notification || !userId) return false
  return !(notification.readBy || []).includes(userId)
}

export const resolveNotificationActionPath = (notification) => {
  if (!notification) return null
  if (notification.type === 'rating') return null
  if (notification.actionPath) return notification.actionPath
  if (notification.forRole === 'owner') return '/owner'
  if (notification.forRole === 'driver') return '/my-bookings'
  return null
}

export const formatRelativeTime = (timestamp) => {
  if (!timestamp) return ''
  const diffMs = Date.now() - new Date(timestamp).getTime()
  if (Number.isNaN(diffMs) || diffMs < 0) return 'Just now'
  const seconds = Math.floor(diffMs / 1000)
  if (seconds < 45) return 'Just now'
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${days}d ago`
  return new Date(timestamp).toLocaleDateString()
}

export const getNotificationStyle = (type) => {
  switch (type) {
    case 'success':
      return {
        defaultTitle: 'Confirmed',
        iconWrap: 'bg-emerald-50 text-emerald-600 ring-emerald-200/80',
        borderAccent: 'border-l-emerald-500',
      }
    case 'booking':
      return {
        defaultTitle: 'Booking Update',
        iconWrap: 'bg-blue-50 text-blue-600 ring-blue-200/80',
        borderAccent: 'border-l-blue-600',
      }
    case 'warning':
      return {
        defaultTitle: 'Attention',
        iconWrap: 'bg-amber-50 text-amber-600 ring-amber-200/80',
        borderAccent: 'border-l-amber-500',
      }
    case 'error':
      return {
        defaultTitle: 'Alert',
        iconWrap: 'bg-red-50 text-red-600 ring-red-200/80',
        borderAccent: 'border-l-red-500',
      }
    case 'rating':
      return {
        defaultTitle: 'Rating',
        iconWrap: 'bg-amber-50 text-amber-500 ring-amber-200/80',
        borderAccent: 'border-l-amber-400',
      }
    default:
      return {
        defaultTitle: 'Notification',
        iconWrap: 'bg-slate-100 text-slate-600 ring-slate-200',
        borderAccent: 'border-l-slate-400',
      }
  }
}

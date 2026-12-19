import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useStore } from '../store/useStore'
import NotificationTypeIcon from '../components/NotificationTypeIcon'
import {
  isNotificationForUser,
  isNotificationUnread,
  resolveNotificationActionPath,
  formatRelativeTime,
  getNotificationStyle,
} from '../utils/notificationHelper'

function NotificationsPage() {
  const navigate = useNavigate()
  const currentUser = useStore((s) => s.currentUser)
  const notifications = useStore((s) => s.notifications)
  const markNotificationRead = useStore((s) => s.markNotificationRead)
  const markAllNotificationsRead = useStore((s) => s.markAllNotificationsRead)
  const dismissNotification = useStore((s) => s.dismissNotification)
  const clearNotificationsForUser = useStore((s) => s.clearNotificationsForUser)

  const [filter, setFilter] = useState('all')
  const userId = currentUser?.id

  const userNotifications = useMemo(
    () => (notifications || []).filter((n) => isNotificationForUser(n, userId)),
    [notifications, userId]
  )

  const unreadCount = useMemo(
    () => userNotifications.filter((n) => isNotificationUnread(n, userId)).length,
    [userNotifications, userId]
  )

  const displayedNotifications = useMemo(
    () => (filter === 'unread' ? userNotifications.filter((n) => isNotificationUnread(n, userId)) : userNotifications),
    [filter, userNotifications, userId]
  )

  const handleItemClick = (notification) => {
    if (userId) {
      markNotificationRead(notification.id, userId)
    }
    const actionPath = resolveNotificationActionPath(notification)
    if (actionPath) {
      navigate(actionPath)
    }
  }

  return (
    <div className="min-h-screen bg-cover bg-center bg-no-repeat relative" style={{ backgroundImage: "url('/images/bg.png')" }}>
      <div className="absolute inset-0 bg-gradient-to-br from-blue-950/10 via-sky-900/5 to-indigo-950/15 pointer-events-none" />
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 sm:py-8 relative z-10">
        <button
          onClick={() => navigate(-1)}
          className="mb-5 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-medium bg-white/90 text-slate-700 border border-slate-200 hover:bg-white hover:border-slate-300 transition-all shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
          Back
        </button>

        <div className="bg-white/95 backdrop-blur-sm rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden">
          {/* Header */}
          <div className="px-4 sm:px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3 bg-slate-50/70">
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold text-slate-900">Notifications</h1>
              {unreadCount > 0 && (
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-blue-100 text-blue-700">
                  {unreadCount} new
                </span>
              )}
            </div>
            <div className="flex items-center gap-3">
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={() => markAllNotificationsRead(userId)}
                  className="text-xs font-semibold text-blue-600 hover:text-blue-700 transition-colors"
                >
                  Mark all read
                </button>
              )}
              {userNotifications.length > 0 && (
                <button
                  type="button"
                  onClick={() => clearNotificationsForUser(userId)}
                  className="text-xs font-medium text-slate-500 hover:text-red-600 transition-colors"
                >
                  Clear all
                </button>
              )}
            </div>
          </div>

          {/* Filter Tabs */}
          <div className="px-4 sm:px-5 py-2.5 border-b border-slate-100 flex items-center gap-1.5 bg-white">
            {[
              { key: 'all', label: `All (${userNotifications.length})` },
              { key: 'unread', label: `Unread (${unreadCount})` },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setFilter(tab.key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  filter === tab.key
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Notification List */}
          <div className="divide-y divide-slate-100">
            {displayedNotifications.length === 0 ? (
              <div className="py-16 px-6 text-center">
                <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                  </svg>
                </div>
                <p className="text-sm font-semibold text-slate-700">
                  {filter === 'unread' ? 'No unread notifications' : "You're all caught up"}
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  Booking, OTP, and session alerts will appear here.
                </p>
              </div>
            ) : (
              displayedNotifications.map((n) => {
                const unread = isNotificationUnread(n, userId)
                const style = getNotificationStyle(n.type)
                const actionPath = resolveNotificationActionPath(n)

                return (
                  <div
                    key={n.id}
                    onClick={() => handleItemClick(n)}
                    className={`group px-4 sm:px-5 py-3.5 flex items-start gap-3 transition-colors ${
                      actionPath ? 'cursor-pointer' : ''
                    } ${unread ? 'bg-blue-50/40 hover:bg-blue-50/70' : 'bg-white hover:bg-slate-50'}`}
                  >
                    <div className={`w-9 h-9 rounded-xl ring-1 flex items-center justify-center flex-shrink-0 mt-0.5 ${style.iconWrap}`}>
                      <NotificationTypeIcon type={n.type} />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className={`text-sm truncate ${unread ? 'font-bold text-slate-900' : 'font-semibold text-slate-700'}`}>
                          {n.title || style.defaultTitle}
                        </p>
                        <div className="flex items-center gap-1.5 flex-shrink-0">
                          <span className="text-[11px] text-slate-400">
                            {formatRelativeTime(n.timestamp)}
                          </span>
                          {unread && (
                            <span className="w-2 h-2 rounded-full bg-blue-600" />
                          )}
                        </div>
                      </div>
                      <p className="text-xs sm:text-sm text-slate-600 mt-0.5 leading-relaxed">
                        {n.message}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        dismissNotification(n.id, userId)
                      }}
                      aria-label="Dismiss notification"
                      className="w-7 h-7 rounded-lg text-slate-300 hover:text-slate-600 hover:bg-slate-200/60 flex items-center justify-center flex-shrink-0 transition-colors"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                )
              })
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default NotificationsPage

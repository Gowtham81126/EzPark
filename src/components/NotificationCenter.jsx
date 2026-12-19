import { useState, useRef, useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { useStore } from '../store/useStore'
import NotificationTypeIcon from './NotificationTypeIcon'
import {
  isNotificationForUser,
  isNotificationUnread,
  resolveNotificationActionPath,
  formatRelativeTime,
  getNotificationStyle,
} from '../utils/notificationHelper'

function NotificationCenter() {
  const navigate = useNavigate()
  const currentUser = useStore((s) => s.currentUser)
  const notifications = useStore((s) => s.notifications)
  const markNotificationRead = useStore((s) => s.markNotificationRead)
  const markAllNotificationsRead = useStore((s) => s.markAllNotificationsRead)
  const dismissNotification = useStore((s) => s.dismissNotification)
  const clearNotificationsForUser = useStore((s) => s.clearNotificationsForUser)

  const [isOpen, setIsOpen] = useState(false)
  const [filter, setFilter] = useState('all')
  const containerRef = useRef(null)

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

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false)
      }
    }
    const handleEscape = (e) => {
      if (e.key === 'Escape') setIsOpen(false)
    }
    document.addEventListener('mousedown', handleOutsideClick)
    document.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [])

  const handleItemClick = (notification) => {
    if (userId) {
      markNotificationRead(notification.id, userId)
    }
    const actionPath = resolveNotificationActionPath(notification)
    if (actionPath) {
      setIsOpen(false)
      navigate(actionPath)
    }
  }

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ''}`}
        aria-expanded={isOpen}
        className={`relative w-9 h-9 rounded-full border flex items-center justify-center transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
          isOpen
            ? 'bg-blue-50 border-blue-300 text-blue-700'
            : 'bg-white border-gray-200 text-gray-600 hover:text-blue-600 hover:border-blue-300'
        }`}
      >
        <svg xmlns="http://www.w3.org/2000/svg" className="h-4.5 w-4.5 w-[18px] h-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
        </svg>

        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-blue-600 text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-white shadow-sm">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="fixed right-3 left-3 top-16 sm:top-auto sm:left-auto sm:absolute sm:right-0 sm:mt-2 sm:w-96 bg-white border border-slate-200 rounded-2xl shadow-2xl z-50 overflow-hidden">
          {/* Header */}
          <div className="px-4 py-3.5 border-b border-slate-100 flex items-center justify-between gap-2 bg-slate-50/70">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-slate-900">Notifications</h3>
              {unreadCount > 0 && (
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-blue-100 text-blue-700">
                  {unreadCount} new
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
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
                  Clear
                </button>
              )}
            </div>
          </div>

          {/* Filter Tabs */}
          <div className="px-4 py-2 border-b border-slate-100 flex items-center gap-1.5 bg-white">
            {[
              { key: 'all', label: `All (${userNotifications.length})` },
              { key: 'unread', label: `Unread (${unreadCount})` },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setFilter(tab.key)}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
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
          <div className="max-h-[22rem] overflow-y-auto divide-y divide-slate-100">
            {displayedNotifications.length === 0 ? (
              <div className="py-10 px-6 text-center">
                <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-2.5">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                  </svg>
                </div>
                <p className="text-xs font-semibold text-slate-700">
                  {filter === 'unread' ? 'No unread notifications' : "You're all caught up"}
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5">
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
                    className={`group px-4 py-3 flex items-start gap-3 transition-colors ${
                      actionPath ? 'cursor-pointer' : ''
                    } ${unread ? 'bg-blue-50/40 hover:bg-blue-50/70' : 'bg-white hover:bg-slate-50'}`}
                  >
                    <div className={`w-8 h-8 rounded-xl ring-1 flex items-center justify-center flex-shrink-0 mt-0.5 ${style.iconWrap}`}>
                      <NotificationTypeIcon type={n.type} />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className={`text-xs truncate ${unread ? 'font-bold text-slate-900' : 'font-semibold text-slate-700'}`}>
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
                      <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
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
                      className="w-6 h-6 rounded-lg text-slate-300 hover:text-slate-600 hover:bg-slate-200/60 flex items-center justify-center flex-shrink-0 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                )
              })
            )}
          </div>

          {/* Footer link to full page */}
          <button
            type="button"
            onClick={() => {
              setIsOpen(false)
              navigate('/notifications')
            }}
            className="w-full px-4 py-2.5 border-t border-slate-100 bg-slate-50/70 text-xs font-semibold text-blue-600 hover:bg-blue-50 hover:text-blue-700 transition-colors flex items-center justify-center gap-1.5"
          >
            Open notification centre
            <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>
      )}
    </div>
  )
}

export default NotificationCenter

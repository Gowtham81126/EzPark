import { useState, useEffect, useRef, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { useStore } from '../store/useStore'
import NotificationTypeIcon from './NotificationTypeIcon'
import {
  isNotificationForUser,
  isNotificationUnread,
  resolveNotificationActionPath,
  getNotificationStyle,
} from '../utils/notificationHelper'

function ToastItem({ toast, onDismiss, onNavigate }) {
  const [hovered, setHovered] = useState(false)
  const style = getNotificationStyle(toast.type)
  const actionPath = resolveNotificationActionPath(toast)

  useEffect(() => {
    if (hovered) return
    const timer = setTimeout(() => {
      onDismiss(toast.id)
    }, 5000)
    return () => clearTimeout(timer)
  }, [toast.id, hovered, onDismiss])

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      role="status"
      aria-live="polite"
      className={`pointer-events-auto w-full sm:w-96 bg-white/95 backdrop-blur-md rounded-2xl border border-slate-200/90 border-l-4 ${style.borderAccent} shadow-xl p-3.5 flex items-start gap-3 transition-all`}
    >
      <div className={`w-8 h-8 rounded-xl ring-1 flex items-center justify-center flex-shrink-0 mt-0.5 ${style.iconWrap}`}>
        <NotificationTypeIcon type={toast.type} />
      </div>

      <div
        className={`flex-1 min-w-0 ${actionPath ? 'cursor-pointer' : ''}`}
        onClick={() => actionPath && onNavigate(toast)}
      >
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-bold text-slate-900 truncate">
            {toast.title || style.defaultTitle}
          </p>
          <span className="text-[11px] font-medium text-slate-400 flex-shrink-0">Now</span>
        </div>
        <p className="text-xs text-slate-600 mt-0.5 leading-relaxed line-clamp-2">
          {toast.message}
        </p>
        {actionPath && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              onNavigate(toast)
            }}
            className="mt-1.5 text-[11px] font-semibold text-blue-600 hover:text-blue-700 inline-flex items-center gap-1"
          >
            View details
            <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
            </svg>
          </button>
        )}
      </div>

      <button
        type="button"
        onClick={() => onDismiss(toast.id)}
        aria-label="Dismiss notification"
        className="w-6 h-6 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center flex-shrink-0 transition-colors"
      >
        <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    </div>
  )
}

function NotificationToast() {
  const navigate = useNavigate()
  const currentUser = useStore((s) => s.currentUser)
  const notifications = useStore((s) => s.notifications)
  const markNotificationRead = useStore((s) => s.markNotificationRead)
  const [toasts, setToasts] = useState([])
  const seenIdsRef = useRef(new Set())
  const initializedForUserRef = useRef(null)

  const userNotifications = useMemo(
    () => (notifications || []).filter((n) => isNotificationForUser(n, currentUser?.id)),
    [notifications, currentUser?.id]
  )

  useEffect(() => {
    const userId = currentUser?.id
    if (!userId) {
      initializedForUserRef.current = null
      seenIdsRef.current = new Set()
      setToasts([])
      return
    }

    // Seed seen IDs on first render for this user so historical alerts don't pop on reload
    if (initializedForUserRef.current !== userId) {
      initializedForUserRef.current = userId
      seenIdsRef.current = new Set(userNotifications.map((n) => n.id))
      return
    }

    const incoming = userNotifications.filter(
      (n) => !seenIdsRef.current.has(n.id) && isNotificationUnread(n, userId)
    )

    if (incoming.length > 0) {
      incoming.forEach((n) => seenIdsRef.current.add(n.id))
      setToasts((prev) => [...incoming, ...prev].slice(0, 3))
    }
  }, [currentUser?.id, userNotifications])

  const handleDismiss = (id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }

  const handleNavigate = (toast) => {
    if (currentUser?.id) {
      markNotificationRead(toast.id, currentUser.id)
    }
    handleDismiss(toast.id)
    const actionPath = resolveNotificationActionPath(toast)
    if (actionPath) {
      navigate(actionPath)
    }
  }

  if (!currentUser || toasts.length === 0) return null

  return (
    <div className="fixed top-16 sm:top-20 right-4 left-4 sm:left-auto z-50 flex flex-col gap-2.5 pointer-events-none">
      {toasts.map((toast) => (
        <ToastItem
          key={toast.id}
          toast={toast}
          onDismiss={handleDismiss}
          onNavigate={handleNavigate}
        />
      ))}
    </div>
  )
}

export default NotificationToast

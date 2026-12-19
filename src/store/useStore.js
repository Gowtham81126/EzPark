import { create } from 'zustand'
import { mockParkingSlots, mockNotifications } from '../utils/mockData'
import { getMaxBookingDuration } from '../utils/timeAvailability'
import { createBooking, transitionBooking, BookingStatus } from '../utils/bookingStateMachine'
import { updateSlotAvailability } from '../utils/slotAvailabilityManager'
import { calculatePaymentBreakdown, formatPaymentAmount } from '../utils/paymentCalculator'
import { calculateOvertimeRates } from '../utils/overstayCalculator'
import { userDatabase } from '../utils/userDatabase'
import { PARKING_CATEGORIES, getParkingCategory, resolveEffectiveHourlyRate } from '../utils/parkingCategories'

const NOTIFICATIONS_STORAGE_KEY = 'parkeasy_notifications'
const MAX_NOTIFICATIONS = 100

const hasStorage = () => typeof window !== 'undefined' && typeof localStorage !== 'undefined'

// Session is kept per browser tab (sessionStorage) so a driver and an owner can be signed in
// side by side, with localStorage as the fallback that restores the last login in a new tab.
const readSession = (key) => {
  if (!hasStorage()) return null
  return sessionStorage.getItem(key) ?? localStorage.getItem(key)
}
const writeSession = (key, value) => {
  if (!hasStorage()) return
  sessionStorage.setItem(key, value)
  localStorage.setItem(key, value)
}
const clearSession = (key) => {
  if (!hasStorage()) return
  sessionStorage.removeItem(key)
  localStorage.removeItem(key)
}

const readFreshBooking = (bookingId) => {
  try {
    const list = JSON.parse(localStorage.getItem('parkeasy_bookings') || '[]')
    return list.find((b) => b.id === bookingId) || null
  } catch {
    return null
  }
}

const loadNotificationsFromStorage = () => {
  try {
    const raw = localStorage.getItem(NOTIFICATIONS_STORAGE_KEY)
    if (raw === null) {
      const seeded = mockNotifications.map((n) => ({
        ...n,
        title: n.title || 'Welcome to EzPark',
        readBy: n.readBy || [],
        dismissedBy: n.dismissedBy || [],
      }))
      localStorage.setItem(NOTIFICATIONS_STORAGE_KEY, JSON.stringify(seeded))
      return seeded
    }
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch (error) {
    console.error('Error loading notifications from localStorage:', error)
    return []
  }
}

const saveNotificationsToStorage = (notifications) => {
  try {
    localStorage.setItem(NOTIFICATIONS_STORAGE_KEY, JSON.stringify(notifications))
  } catch (error) {
    console.error('Error saving notifications to localStorage:', error)
  }
}

const useStore = create((set, get) => ({
  ready: false,
  currentUser: null,
  isLoggedIn: false,
  bookings: [],
  parkingSlots: [],
  notifications: loadNotificationsFromStorage(),
  systemLogs: [],
  currentTime: Date.now(),
  driverLocation: null,
  watchId: null,

  bootstrap: async () => {
    get().initializeAuth()
    await userDatabase.ensureSampleUsers()
    await userDatabase.ensureSampleParkingSlots()
    await get().initializeBookings()
    await get().initializeParkingSlots()
    get().initializeDriverLocation()
    get().initializeNotifications()
    set({ ready: true })
  },

  updateCurrentUser: (fields) => {
    const { currentUser } = get()
    if (!currentUser) return
    const updated = { ...currentUser, ...fields }
    writeSession('currentUser', JSON.stringify(updated))
    set({ currentUser: updated })
  },

  login: async (user) => {
    if (user && user.id) {
      // Determine role: use user's role if set, otherwise infer from parking slots
      let userRole = user.role
      if (!userRole) {
        // For existing users without role, check if they own parking slots
        const parkingSlots = await userDatabase.getParkingSlots()
        const hasParkingSlots = parkingSlots.some(slot => slot.ownerId === user.id)
        userRole = hasParkingSlots ? 'owner' : 'driver'
        
        // Update user in localStorage with the inferred role
        const users = await userDatabase.getUsers()
        const userIndex = users.findIndex(u => u.id === user.id)
        if (userIndex !== -1) {
          users[userIndex].role = userRole
          localStorage.setItem('parkeasy_users', JSON.stringify(users))
        }
      }
      
      const userWithRole = {
        ...user,
        username: user.name,
        role: userRole,
      }
      writeSession('isLoggedIn', 'true')
      writeSession('currentUser', JSON.stringify(userWithRole))
      
      // Reload bookings, parking slots, and notifications from localStorage on login
      const bookings = await userDatabase.getBookings()
      const slots = await userDatabase.getParkingSlots()
      const notifications = loadNotificationsFromStorage()
      
      set(() => ({
        currentUser: userWithRole,
        isLoggedIn: true,
        bookings,
        parkingSlots: slots,
        notifications,
      }))
      return { success: true }
    }
    return { success: false, error: 'Invalid user data' }
  },

  logout: () => {
    const { currentUser, watchId } = get()
    clearSession('isLoggedIn')
    clearSession('currentUser')
    
    // Stop GPS tracking for drivers; keep last known location for owner-side demo
    if (currentUser?.role === 'driver') {
      if (watchId !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchId)
      }
    }
    
    set(() => ({
      currentUser: null,
      isLoggedIn: false,
      parkingSlots: [],
      bookings: [],
      notifications: [],
      // Only clear driverLocation and watchId if current user is a driver
      driverLocation: currentUser?.role === 'driver' ? null : get().driverLocation,
      watchId: currentUser?.role === 'driver' ? null : get().watchId,
    }))
  },

  // Start GPS tracking using watchPosition for continuous updates
  startGPSTracking: () => {
    const { watchId } = get()
    
    // Clear existing watch if any
    if (watchId !== null && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchId)
    }

    if (!navigator.geolocation) {
      console.error('Geolocation is not supported')
      return { success: false, error: 'GEOLOCATION_NOT_SUPPORTED' }
    }

    const newWatchId = navigator.geolocation.watchPosition(
      (position) => {
        const { latitude, longitude } = position.coords
        get().updateDriverLocation({ lat: latitude, lng: longitude })
      },
      (error) => {
        console.error('GPS tracking error:', error)
        // Don't clear the watch on error, let it retry
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 5000
      }
    )

    set({ watchId: newWatchId })
    return { success: true }
  },

  // Stop GPS tracking
  stopGPSTracking: () => {
    const { watchId } = get()
    
    if (watchId !== null && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchId)
      set(() => ({
        watchId: null,
        driverLocation: null
      }))
      // Clear from localStorage
      try {
        localStorage.removeItem('parkeasy_driver_location')
      } catch (error) {
        console.error('Error clearing driver location from localStorage:', error)
      }
      return { success: true }
    }
    
    return { success: false, error: 'NO_ACTIVE_TRACKING' }
  },

  // Update driver location globally and on the driver's relevant booking
  updateDriverLocation: (location) => {
    if (!location) return

    const updatedAt = new Date().toISOString()
    set({ driverLocation: location })

    try {
      localStorage.setItem('parkeasy_driver_location', JSON.stringify({ ...location, updatedAt }))
    } catch (error) {
      console.error('Error saving driver location to localStorage:', error)
    }

    const { currentUser, bookings } = get()
    if (!currentUser?.id) return

    const trackableStatuses = [BookingStatus.CONFIRMED, BookingStatus.ACTIVE, BookingStatus.OVERSTAYING]
    let hasChanges = false
    const updatedBookings = bookings.map((booking) => {
      if (booking.driverId === currentUser.id && trackableStatuses.includes(booking.status)) {
        hasChanges = true
        return { ...booking, driverLocation: location, driverLocationUpdatedAt: updatedAt }
      }
      return booking
    })

    if (hasChanges) {
      set({ bookings: updatedBookings })
      try {
        localStorage.setItem('parkeasy_bookings', JSON.stringify(updatedBookings))
      } catch (error) {
        console.error('Error saving bookings to localStorage:', error)
      }
    }
  },

  // Initialize auth state from sessionStorage / localStorage
  initializeAuth: () => {
    const isLoggedIn = readSession('isLoggedIn') === 'true'
    const currentUserStr = readSession('currentUser')
    if (isLoggedIn && currentUserStr && hasStorage()) {
      sessionStorage.setItem('isLoggedIn', 'true')
      sessionStorage.setItem('currentUser', currentUserStr)
    }
    let currentUser = currentUserStr ? JSON.parse(currentUserStr) : null
    
    // Add default role for existing users who don't have it
    if (currentUser && !currentUser.role) {
      currentUser = { ...currentUser, role: 'driver' }
      writeSession('currentUser', JSON.stringify(currentUser))
    }
    
    set(() => ({
      isLoggedIn,
      currentUser,
    }))
  },

  // Initialize driver location from localStorage
  initializeDriverLocation: () => {
    try {
      const driverLocationStr = localStorage.getItem('parkeasy_driver_location')
      if (driverLocationStr) {
        const driverLocationData = JSON.parse(driverLocationStr)
        const driverLocation = { lat: driverLocationData.lat, lng: driverLocationData.lng }
        const driverLocationUpdatedAt = driverLocationData.updatedAt || null
        set({ driverLocation })
        
        // Also update the driverLocation in all confirmed bookings
        const { bookings } = get()
        const updatedBookings = bookings.map(b => {
          if (b.status === BookingStatus.CONFIRMED) {
            return {
              ...b,
              driverLocation,
              driverLocationUpdatedAt: driverLocationUpdatedAt || b.driverLocationUpdatedAt || null,
            }
          }
          return b
        })
        
        // Only update if there are changes
        if (JSON.stringify(updatedBookings) !== JSON.stringify(bookings)) {
          set({ bookings: updatedBookings })
          // Persist to localStorage
          try {
            localStorage.setItem('parkeasy_bookings', JSON.stringify(updatedBookings))
          } catch (error) {
            console.error('Error saving bookings to localStorage:', error)
          }
        }
      }
    } catch (error) {
      console.error('Error loading driver location from localStorage:', error)
    }
  },

  // Initialize bookings from API
  initializeBookings: async () => {
    try {
      const bookings = await userDatabase.getBookings()
      set({ bookings })
    } catch (error) {
      console.error('Error loading bookings from API:', error)
    }
  },

  // Initialize parking slots from API
  initializeParkingSlots: async () => {
    try {
      const slots = await userDatabase.getParkingSlots()
      set({ parkingSlots: slots })
    } catch (error) {
      console.error('Error loading parking slots from API:', error)
    }
  },

  // Load parking slots by owner ID
  loadParkingSlotsByOwner: async (ownerId) => {
    try {
      const slots = await userDatabase.getParkingSlotsByOwner(ownerId)
      set({ parkingSlots: slots })
      return slots
    } catch (error) {
      console.error('Error loading parking slots by owner:', error)
      return []
    }
  },

  // Helper function to save bookings to localStorage
  saveBookingsToStorage: async () => {
    const { bookings } = get()
    try {
      localStorage.setItem('parkeasy_bookings', JSON.stringify(bookings))
    } catch (error) {
      console.error('Error saving bookings to localStorage:', error)
    }
  },

  // Helper function to save parking slots to localStorage
  saveParkingSlotsToStorage: async () => {
    const { parkingSlots } = get()
    try {
      localStorage.setItem('parkeasy_parking_slots', JSON.stringify(parkingSlots))
    } catch (error) {
      console.error('Error saving parking slots to localStorage:', error)
    }
  },

  initializeNotifications: () => {
    const notifications = loadNotificationsFromStorage()
    set({ notifications })
  },

  addNotification: (notification) =>
    set((state) => {
      const currentStored = loadNotificationsFromStorage()
      const baseList = currentStored.length >= state.notifications.length ? currentStored : state.notifications
      const nextNotification = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        timestamp: new Date().toISOString(),
        readBy: [],
        dismissedBy: [],
        ...notification,
      }
      const updated = [nextNotification, ...baseList].slice(0, MAX_NOTIFICATIONS)
      saveNotificationsToStorage(updated)
      return { notifications: updated }
    }),

  markNotificationRead: (notificationId, userId) =>
    set((state) => {
      if (!userId) return state
      const updated = state.notifications.map((n) => {
        if (n.id !== notificationId) return n
        const readBy = n.readBy || []
        if (readBy.includes(userId)) return n
        return { ...n, readBy: [...readBy, userId] }
      })
      saveNotificationsToStorage(updated)
      return { notifications: updated }
    }),

  markAllNotificationsRead: (userId) =>
    set((state) => {
      if (!userId) return state
      const updated = state.notifications.map((n) => {
        const isTarget = !n.forUserId && !n.targetUserIds
          ? true
          : n.forUserId === userId || (n.targetUserIds && n.targetUserIds.includes(userId))
        if (!isTarget) return n
        const readBy = n.readBy || []
        if (readBy.includes(userId)) return n
        return { ...n, readBy: [...readBy, userId] }
      })
      saveNotificationsToStorage(updated)
      return { notifications: updated }
    }),

  dismissNotification: (notificationId, userId) =>
    set((state) => {
      if (!userId) return state
      const updated = state.notifications.map((n) => {
        if (n.id !== notificationId) return n
        const readBy = n.readBy || []
        const dismissedBy = n.dismissedBy || []
        return {
          ...n,
          readBy: readBy.includes(userId) ? readBy : [...readBy, userId],
          dismissedBy: dismissedBy.includes(userId) ? dismissedBy : [...dismissedBy, userId],
        }
      })
      saveNotificationsToStorage(updated)
      return { notifications: updated }
    }),

  clearNotificationsForUser: (userId) =>
    set((state) => {
      if (!userId) return state
      const updated = state.notifications.map((n) => {
        const isTarget = !n.forUserId && !n.targetUserIds
          ? true
          : n.forUserId === userId || (n.targetUserIds && n.targetUserIds.includes(userId))
        if (!isTarget) return n
        const readBy = n.readBy || []
        const dismissedBy = n.dismissedBy || []
        return {
          ...n,
          readBy: readBy.includes(userId) ? readBy : [...readBy, userId],
          dismissedBy: dismissedBy.includes(userId) ? dismissedBy : [...dismissedBy, userId],
        }
      })
      saveNotificationsToStorage(updated)
      return { notifications: updated }
    }),

  clearNotifications: () =>
    set(() => {
      saveNotificationsToStorage([])
      return { notifications: [] }
    }),

  addSystemLog: (log) =>
    set((state) => ({
      systemLogs: [
        { id: Date.now(), timestamp: new Date().toISOString(), ...log },
        ...state.systemLogs,
      ].slice(0, 100), // Keep only last 100 logs
    })),

  clearSystemLogs: () =>
    set(() => ({
      systemLogs: [],
    })),

  // ── Booking actions ──────────────────────────────────────────
  createBooking: async ({ driverId, ownerId, slotId, durationMinutes = 60, driverLocation = null, slotCount = 1, vehicleNumber = null, paymentMethod = 'upi' }) => {
    const { addSystemLog, parkingSlots } = get()
    const count = Math.max(1, Math.floor(slotCount) || 1)

    // Check if slot has available slots
    const slot = parkingSlots.find((s) => s.id === slotId)
    if (!slot) {
      console.error(`[Store] ❌ Slot ${slotId} not found`)
      return null
    }

    // Check if slot is available (not closed by owner)
    if (!slot.isAvailable) {
      console.error(`[Store] ❌ Slot ${slotId} is closed by owner`)
      addSystemLog({
        type: 'error',
        message: `Booking failed: ${slot.name} is closed by owner`,
        details: { slotId, isAvailable: slot.isAvailable }
      })
      return null
    }

    if (slot.availableSlots < count) {
      console.error(`[Store] ❌ Only ${slot.availableSlots} slots available for slot ${slotId}, requested ${count}`)
      addSystemLog({
        type: 'error',
        message: `Booking failed: Only ${slot.availableSlots} slots available for ${slot.name}`,
        details: { slotId, availableSlots: slot.availableSlots, requested: count }
      })
      return null
    }

    const booking = createBooking({ driverId, ownerId, slotId, durationMinutes, driverLocation, slotCount: count })
    if (!booking) {
      return null
    }

    const bookingWithCategory = {
      ...booking,
      parkingCategory: getParkingCategory(slot),
      vehicleNumber,
      paymentMethod,
    }

    // Persist booking to API
    const apiResult = await userDatabase.createBooking(bookingWithCategory)
    if (!apiResult.success) {
      console.error('[Store] ❌ Failed to persist booking to API:', apiResult.error)
      addSystemLog({
        type: 'error',
        message: `Failed to persist booking to API`,
        details: { error: apiResult.error }
      })
      return null
    }

    set((state) => ({ bookings: [...state.bookings, apiResult.booking] }))

    // Decrease availableSlots since booking is now CONFIRMED immediately
    const slotUpdateResult = updateSlotAvailability(slot, -count)
    if (slotUpdateResult.success) {
      const updatedSlots = parkingSlots.map((s) => s.id === slotId ? slotUpdateResult.slot : s)
      set({ parkingSlots: updatedSlots })

      // Persist slot availability to localStorage
      await userDatabase.updateParkingSlot(slotId, { availableSlots: slotUpdateResult.slot.availableSlots })
      get().saveParkingSlotsToStorage()

      addSystemLog({
        type: 'action',
        message: `Slot availability updated for ${slot.name}: ${slot.availableSlots} → ${slotUpdateResult.slot.availableSlots}`,
        details: { slotId, change: -count, newAvailableSlots: slotUpdateResult.slot.availableSlots }
      })
    }

    addSystemLog({
      type: 'booking',
      message: `New booking created: ${booking.id}`,
      details: { bookingId: booking.id, driverId, ownerId, slotId, durationMinutes, slotCount: count }
    })

    return apiResult.booking
  },

  transitionBooking: async (bookingId, newState) => {
    const { bookings, addSystemLog, parkingSlots } = get()
    const idx = bookings.findIndex((b) => b.id === bookingId)

    if (idx === -1) {
      console.error(
        `[Store] ❌ Booking ${bookingId} not found`
      )
      addSystemLog({
        type: 'error',
        message: `Booking ${bookingId} not found for transition`,
        details: { requestedState: newState }
      })
      return { success: false, booking: null, error: 'NOT_FOUND' }
    }

    const oldState = bookings[idx].status
    const result = transitionBooking(bookings[idx], newState)

    if (!result.success) {
      addSystemLog({
        type: 'error',
        message: `Invalid transition for booking ${bookingId}`,
        details: { from: oldState, to: newState, error: result.error }
      })
      return result
    }

    // Handle slot availability changes based on booking lifecycle
    const slotId = bookings[idx].slotId
    const slot = parkingSlots.find((s) => s.id === slotId)

    if (slot) {
      const bookedCount = bookings[idx].slotCount || 1
      let slotChange = 0

      // When booking is cancelled: increase availableSlots by booked count
      if (newState === BookingStatus.CANCELLED && (oldState === BookingStatus.CONFIRMED || oldState === BookingStatus.ACTIVE)) {
        slotChange = bookedCount
      }
      // When booking is completed: increase availableSlots by booked count
      else if (newState === BookingStatus.COMPLETED && (oldState === BookingStatus.ACTIVE || oldState === BookingStatus.OVERSTAYING)) {
        slotChange = bookedCount
      }

      if (slotChange !== 0) {
        const slotUpdateResult = updateSlotAvailability(slot, slotChange)
        if (slotUpdateResult.success) {
          const updatedSlots = parkingSlots.map((s) => s.id === slotId ? slotUpdateResult.slot : s)
          set({ parkingSlots: updatedSlots })

          // Persist the slot availability update to localStorage
          await userDatabase.updateParkingSlot(slotId, { availableSlots: slotUpdateResult.slot.availableSlots })
          get().saveParkingSlotsToStorage()

          addSystemLog({
            type: 'action',
            message: `Slot availability updated for ${slot.name}: ${slot.availableSlots} → ${slotUpdateResult.slot.availableSlots}`,
            details: { slotId, change: slotChange, newAvailableSlots: slotUpdateResult.slot.availableSlots }
          })
        }
      }
    }

    // Persist booking update to API
    const apiResult = await userDatabase.updateBooking(bookingId, result.booking)
    if (!apiResult.success) {
      console.error('[Store] ❌ Failed to persist booking transition to API:', apiResult.error)
      addSystemLog({
        type: 'error',
        message: `Failed to persist booking transition to API`,
        details: { bookingId, error: apiResult.error }
      })
      return { success: false, booking: null, error: 'API_PERSIST_FAILED' }
    }

    addSystemLog({
      type: 'transition',
      message: `Booking ${bookingId}: ${oldState} → ${newState}`,
      details: { bookingId, from: oldState, to: newState }
    })

    const updated = [...bookings]
    updated[idx] = apiResult.booking
    set({ bookings: updated })
    return result
  },

  getBooking: (bookingId) => {
    return get().bookings.find((b) => b.id === bookingId) || null
  },

  getBookingsByDriver: (driverId) => {
    return get().bookings.filter((b) => b.driverId === driverId)
  },

  getBookingsByOwner: (ownerId) => {
    return get().bookings.filter((b) => b.ownerId === ownerId)
  },

  ownerVerifyOTP: async (bookingId, enteredOTP) => {
    const { bookings, transitionBooking, addNotification, addSystemLog } = get()
    const booking = bookings.find((b) => b.id === bookingId)

    if (!booking) {
      addSystemLog({
        type: 'error',
        message: `Owner OTP verification failed: booking ${bookingId} not found`,
        details: { bookingId }
      })
      return { success: false, error: 'BOOKING_NOT_FOUND' }
    }

    if (booking.status !== BookingStatus.CONFIRMED) {
      addSystemLog({
        type: 'error',
        message: `Owner OTP verification failed: invalid status for booking ${bookingId}`,
        details: { bookingId, status: booking.status }
      })
      return { success: false, error: 'INVALID_STATUS' }
    }

    if (booking.entryOTP !== enteredOTP) {
      addSystemLog({
        type: 'warning',
        message: `Owner entered invalid OTP for booking ${bookingId}`,
        details: { bookingId, enteredOTP }
      })
      return { success: false, error: 'INVALID_OTP' }
    }

    // Transition to ACTIVE (owner verified driver's OTP and allows entry)
    const activeResult = await transitionBooking(bookingId, BookingStatus.ACTIVE)
    if (!activeResult.success) {
      return activeResult
    }

    addSystemLog({
      type: 'action',
      message: `Owner verified OTP and allowed driver entry for booking ${bookingId}`,
      details: { bookingId }
    })

    const verifiedSlot = get().parkingSlots.find((s) => s.id === booking.slotId)
    const verifiedSlotName = verifiedSlot?.name || booking.slotId

    // Add notification to driver
    addNotification({
      title: 'Entry Verified',
      message: `Your entry OTP was verified for ${verifiedSlotName}. Your parking session is now active.`,
      type: 'success',
      timestamp: new Date().toISOString(),
      forRole: 'driver',
      forUserId: booking.driverId,
      bookingId: booking.id,
      actionPath: '/my-bookings',
    })

    // Add floating notification to owner pointing to Active Sessions
    addNotification({
      title: 'Session Started',
      message: `Entry OTP verified for ${verifiedSlotName}. View it in Active Sessions.`,
      type: 'success',
      timestamp: new Date().toISOString(),
      forRole: 'owner',
      forUserId: booking.ownerId,
      bookingId: booking.id,
      actionPath: '/owner-active',
    })

    return { success: true, booking: activeResult.booking }
  },

  cancelBooking: async (bookingId, reason = 'user_cancelled') => {
    const { bookings, transitionBooking, addNotification, addSystemLog } = get()
    const booking = bookings.find((b) => b.id === bookingId)

    if (!booking) {
      addSystemLog({
        type: 'error',
        message: `Cancel failed: booking ${bookingId} not found`,
        details: { bookingId }
      })
      return { success: false, error: 'BOOKING_NOT_FOUND' }
    }

    // Check if owner is trying to cancel
    if (reason === 'owner_no_show' || reason === 'owner_cancel') {
      // Rule: Owner cannot cancel if driver is active or overstaying
      if (booking.status === BookingStatus.ACTIVE || booking.status === BookingStatus.OVERSTAYING) {
        addSystemLog({
          type: 'warning',
          message: `Owner tried to cancel active/overstaying booking ${bookingId}`,
          details: { bookingId, reason, status: booking.status }
        })
        return { success: false, error: 'OWNER_CANNOT_CANCEL_ACTIVE', message: 'Ask driver to cancel' }
      }
    }

    // Do not alter ratings on cancellation
    let updatedBooking = { ...booking }

    // Update the booking with new ratings before transitioning
    const { bookings: currentBookings } = get()
    const idx = currentBookings.findIndex((b) => b.id === bookingId)
    if (idx !== -1) {
      const updated = [...currentBookings]
      updated[idx] = updatedBooking
      set({ bookings: updated })
      get().saveBookingsToStorage()
    }

    // Transition to CANCELLED
    const result = await transitionBooking(bookingId, BookingStatus.CANCELLED)
    
    if (result.success) {
      addSystemLog({
        type: 'action',
        message: `Booking ${bookingId} cancelled: ${reason}`,
        details: { bookingId, reason }
      })

      const cancelledSlot = get().parkingSlots.find((s) => s.id === booking.slotId)
      const cancelledSlotName = cancelledSlot?.name || booking.slotId

      if (reason === 'owner_no_show') {
        addNotification({
          title: 'Booking Cancelled by Owner',
          message: `Your booking at ${cancelledSlotName} was cancelled because check-in was not completed.`,
          type: 'warning',
          timestamp: new Date().toISOString(),
          forRole: 'driver',
          forUserId: booking.driverId,
          bookingId: bookingId,
          actionPath: '/booking-history',
        })
        addNotification({
          title: 'Booking Cancelled',
          message: `Booking at ${cancelledSlotName} was cancelled and the slot is available again.`,
          type: 'info',
          timestamp: new Date().toISOString(),
          forRole: 'owner',
          forUserId: booking.ownerId,
          bookingId: bookingId,
          actionPath: '/owner-booking-history',
        })
      } else if (reason === 'driver_no_show') {
        addNotification({
          title: 'Booking Cancelled by Driver',
          message: `A driver cancelled their booking at ${cancelledSlotName}. The slot is open again.`,
          type: 'warning',
          timestamp: new Date().toISOString(),
          forRole: 'owner',
          forUserId: booking.ownerId,
          bookingId: bookingId,
          actionPath: '/owner-booking-history',
        })
        addNotification({
          title: 'Booking Cancelled',
          message: `Your booking at ${cancelledSlotName} has been cancelled.`,
          type: 'info',
          timestamp: new Date().toISOString(),
          forRole: 'driver',
          forUserId: booking.driverId,
          bookingId: bookingId,
          actionPath: '/booking-history',
        })
      } else {
        addNotification({
          title: 'Booking Cancelled',
          message: `Booking at ${cancelledSlotName} was cancelled.`,
          type: 'info',
          timestamp: new Date().toISOString(),
          forRole: 'both',
          targetUserIds: [booking.driverId, booking.ownerId],
          bookingId: bookingId,
        })
      }
    }

    return result
  },

  canOwnerCancel: (bookingId) => {
    const { bookings } = get()
    const booking = bookings.find((b) => b.id === bookingId)

    if (!booking) {
      return { canCancel: false, reason: 'BOOKING_NOT_FOUND' }
    }

    // Owner can cancel CONFIRMED bookings immediately
    // Owner cannot cancel ACTIVE or OVERSTAYING bookings
    if (booking.status === BookingStatus.ACTIVE || booking.status === BookingStatus.OVERSTAYING) {
      return { 
        canCancel: false, 
        reason: 'CANNOT_CANCEL_ACTIVE', 
        message: 'Ask driver to cancel'
      }
    }

    return { canCancel: true, reason: null }
  },

  // ── Payment Calculation ──────────────────────────────────────────
  calculatePaymentBreakdown: (bookingId) => {
    const { bookings, parkingSlots } = get()
    const booking = bookings.find((b) => b.id === bookingId)
    
    if (!booking) {
      return null
    }

    const slot = parkingSlots.find((s) => s.id === booking.slotId)
    return calculatePaymentBreakdown(booking, slot)
  },

  // ── Exit Flow ───────────────────────────────────────────────────
  generateExitOTP: (bookingId) => {
    const { bookings, addSystemLog } = get()
    const idx = bookings.findIndex((b) => b.id === bookingId)

    if (idx === -1) {
      addSystemLog({
        type: 'error',
        message: `Exit OTP generation failed: booking ${bookingId} not found`,
        details: { bookingId }
      })
      return { success: false, error: 'BOOKING_NOT_FOUND' }
    }

    const booking = bookings[idx]
    
    // Only generate exit OTP for active or overstaying bookings
    if (booking.status !== BookingStatus.ACTIVE && booking.status !== BookingStatus.OVERSTAYING) {
      addSystemLog({
        type: 'error',
        message: `Exit OTP generation failed: invalid status for booking ${bookingId}`,
        details: { bookingId, status: booking.status }
      })
      return { success: false, error: 'INVALID_STATUS' }
    }

    // Generate exit OTP
    const exitOTP = Math.floor(1000 + Math.random() * 9000).toString()
    
    const updated = [...bookings]
    updated[idx] = { ...booking, exitOTP }
    set({ bookings: updated })
    get().saveBookingsToStorage()

    addSystemLog({
      type: 'action',
      message: `Exit OTP generated for booking ${bookingId}`,
      details: { bookingId, exitOTP }
    })

    const exitSlot = get().parkingSlots.find((s) => s.id === booking.slotId)
    const exitSlotName = exitSlot?.name || booking.slotId
    get().addNotification({
      title: 'Driver Ready to Exit',
      message: `Driver generated an exit OTP for ${exitSlotName}. Verify it to complete checkout.`,
      type: 'booking',
      timestamp: new Date().toISOString(),
      forRole: 'owner',
      forUserId: booking.ownerId,
      bookingId: booking.id,
      actionPath: '/owner-active',
    })

    return { success: true, exitOTP }
  },

  cancelExitOTP: (bookingId) => {
    const { bookings, addSystemLog } = get()
    const idx = bookings.findIndex((b) => b.id === bookingId)

    if (idx === -1) {
      addSystemLog({
        type: 'error',
        message: `Exit OTP cancellation failed: booking ${bookingId} not found`,
        details: { bookingId }
      })
      return { success: false, error: 'BOOKING_NOT_FOUND' }
    }

    const booking = bookings[idx]
    
    // Remove exit OTP
    const updated = [...bookings]
    updated[idx] = { ...booking, exitOTP: null }
    set({ bookings: updated })
    get().saveBookingsToStorage()

    addSystemLog({
      type: 'action',
      message: `Exit OTP cancelled for booking ${bookingId}`,
      details: { bookingId }
    })

    return { success: true }
  },

  ownerVerifyExitOTP: async (bookingId, enteredOTP) => {
    const { bookings, transitionBooking, addNotification, addSystemLog } = get()
    const booking = bookings.find((b) => b.id === bookingId)

    if (!booking) {
      addSystemLog({
        type: 'error',
        message: `Owner exit OTP verification failed: booking ${bookingId} not found`,
        details: { bookingId }
      })
      return { success: false, error: 'BOOKING_NOT_FOUND' }
    }

    if (booking.status !== BookingStatus.ACTIVE && booking.status !== BookingStatus.OVERSTAYING) {
      addSystemLog({
        type: 'error',
        message: `Owner exit OTP verification failed: invalid status for booking ${bookingId}`,
        details: { bookingId, status: booking.status }
      })
      return { success: false, error: 'INVALID_STATUS' }
    }

    if (!booking.exitOTP) {
      addSystemLog({
        type: 'error',
        message: `Owner exit OTP verification failed: exit OTP not generated for booking ${bookingId}`,
        details: { bookingId }
      })
      return { success: false, error: 'EXIT_OTP_NOT_GENERATED' }
    }

    if (booking.exitOTP !== enteredOTP) {
      addSystemLog({
        type: 'warning',
        message: `Owner entered invalid exit OTP for booking ${bookingId}`,
        details: { bookingId, enteredOTP }
      })
      return { success: false, error: 'INVALID_OTP' }
    }

    // Transition to COMPLETED
    const result = await transitionBooking(bookingId, BookingStatus.COMPLETED)
    
    if (result.success) {
      addSystemLog({
        type: 'action',
        message: `Owner verified exit OTP and allowed driver to leave for booking ${bookingId}`,
        details: { bookingId, slotId: booking.slotId }
      })

      // Add notification to driver
      const completedSlot = get().parkingSlots.find((s) => s.id === booking.slotId)
      const completedSlotName = completedSlot?.name || booking.slotId
      addNotification({
        title: 'Session Completed',
        message: `Exit OTP verified at ${completedSlotName}. Your parking session is complete.`,
        type: 'success',
        timestamp: new Date().toISOString(),
        forRole: 'driver',
        forUserId: booking.driverId,
        bookingId: bookingId,
        actionPath: '/booking-history',
      })
    }

    return result
  },

  // ── Booking Monitoring for Time-Based Events ───────────────────
  checkBookingTimeEvents: () => {
    const { bookings, parkingSlots, transitionBooking, addNotification, addSystemLog } = get()
    const now = Date.now()

    const updatedBookings = [...bookings]
    let hasChanges = false

    bookings.forEach((booking, index) => {
      // Only monitor ACTIVE or OVERSTAYING bookings with planned end time
      if (![BookingStatus.ACTIVE, BookingStatus.OVERSTAYING].includes(booking.status) || !booking.plannedEndTime) {
        return
      }

      const slot = parkingSlots.find((s) => s.id === booking.slotId)
      const slotName = slot?.name || booking.slotId
      const plannedEnd = new Date(booking.plannedEndTime).getTime()
      const tenMinutesBeforeEnd = plannedEnd - (10 * 60 * 1000)
      const gracePeriodEnd = plannedEnd + (5 * 60 * 1000) // 5 min grace after planned end

      // Check if 10 minutes before end - notify driver
      if (booking.status === BookingStatus.ACTIVE && now >= tenMinutesBeforeEnd && now < plannedEnd && !booking.nearEndNotified && !readFreshBooking(booking.id)?.nearEndNotified) {
        addSystemLog({
          type: 'info',
          message: `10-minute warning sent for booking ${booking.id}`,
          details: { bookingId: booking.id }
        })
        addNotification({
          title: '10 Minutes Remaining',
          message: `Your parking session at ${slotName} ends in 10 minutes.`,
          type: 'warning',
          timestamp: new Date().toISOString(),
          forRole: 'driver',
          forUserId: booking.driverId,
          bookingId: booking.id,
          actionPath: '/my-bookings',
        })
        updatedBookings[index] = { ...booking, nearEndNotified: true }
        hasChanges = true
      }

      // Check if at planned end time - transition to OVERSTAYING
      if (now >= plannedEnd && booking.status === BookingStatus.ACTIVE) {
        // Another tab may already have moved this booking on; only the first one notifies
        const fresh = readFreshBooking(booking.id)
        if (!fresh || fresh.status === BookingStatus.ACTIVE) {
          transitionBooking(booking.id, BookingStatus.OVERSTAYING).then((result) => {
            if (!result.success) return
            addSystemLog({
              type: 'info',
              message: `Booking ${booking.id} transitioned to OVERSTAYING (time expired)`,
              details: { bookingId: booking.id }
            })
            addNotification({
              title: 'Grace Period Started',
              message: `Your parking time at ${slotName} has ended. Exit within 5 minutes to avoid extra charges.`,
              type: 'warning',
              timestamp: new Date().toISOString(),
              forRole: 'driver',
              forUserId: booking.driverId,
              bookingId: booking.id,
              actionPath: '/my-bookings',
            })
            addNotification({
              title: 'Driver in Grace Period',
              message: `Booked time ended at ${slotName}. 5-minute grace period started.`,
              type: 'warning',
              timestamp: new Date().toISOString(),
              forRole: 'owner',
              forUserId: booking.ownerId,
              bookingId: booking.id,
              actionPath: '/owner-active',
            })
            const withGrace = get().bookings.map((b) =>
              b.id === booking.id ? { ...b, graceStartTime: new Date(plannedEnd).toISOString() } : b
            )
            set({ bookings: withGrace })
            get().saveBookingsToStorage()
          })
        } else {
          get().initializeBookings()
        }
        // The transition lands asynchronously; pick the remaining checks up on the next tick
        return
      }

      // Check if grace period ended - notify again and start charging
      if (now >= gracePeriodEnd && !booking.graceEndNotified && !readFreshBooking(booking.id)?.graceEndNotified) {
        addSystemLog({
          type: 'info',
          message: `Grace period ended for booking ${booking.id}, extra charges apply`,
          details: { bookingId: booking.id }
        })
        addNotification({
          title: 'Overstay Charges Active',
          message: `Grace period ended at ${slotName}. Extra charges now apply for overstay.`,
          type: 'error',
          timestamp: new Date().toISOString(),
          forRole: 'driver',
          forUserId: booking.driverId,
          bookingId: booking.id,
          actionPath: '/my-bookings',
        })
        addNotification({
          title: 'Overstay Alert',
          message: `Grace period ended at ${slotName}. Overstay charges are now accruing.`,
          type: 'warning',
          timestamp: new Date().toISOString(),
          forRole: 'owner',
          forUserId: booking.ownerId,
          bookingId: booking.id,
          actionPath: '/owner-active',
        })
        updatedBookings[index] = {
          ...updatedBookings[index],
          graceEndNotified: true,
          gracePeriodUsed: true
        }
        hasChanges = true
      }

      // Calculate extra charges for overstay after grace period
      if (now >= gracePeriodEnd && updatedBookings[index].status === BookingStatus.OVERSTAYING) {
        const overstayMilliseconds = now - gracePeriodEnd
        const overstayMinutes = Math.ceil(overstayMilliseconds / (60 * 1000))
        
        // Get the slot to determine the effective hourly rate for dynamic overtime rate
        const hourlyPrice = slot ? resolveEffectiveHourlyRate(slot) : 30 // Default to ₹30/hr
        const rates = calculateOvertimeRates(hourlyPrice)
        const newCharges = overstayMinutes * rates.overtime_rate_per_min

        // Only update when charges actually change (new minute starts), not every millisecond
        if (newCharges !== updatedBookings[index].extraCharges) {
          updatedBookings[index] = { ...updatedBookings[index], extraCharges: newCharges, extraTime: overstayMilliseconds }
          hasChanges = true
        }
      }
    })

    if (hasChanges) {
      set({ bookings: updatedBookings })
      get().saveBookingsToStorage()
    }
  },

  // ── Rating System ──────────────────────────────────────────────
  getDriverAverageRating: (driverId) => {
    const { bookings, currentUser } = get()
    const targetId = driverId || currentUser?.id
    if (!targetId) return '0.0'

    const ratedBookings = (bookings || []).filter(
      (b) => b.driverId === targetId && b.status === BookingStatus.COMPLETED && b.ownerHasRated && Number(b.driverRating) > 0
    )

    if (ratedBookings.length === 0) return '0.0'

    const total = ratedBookings.reduce((sum, b) => sum + Number(b.driverRating), 0)
    return (total / ratedBookings.length).toFixed(1)
  },

  getOwnerAverageRating: (ownerId) => {
    const { bookings, currentUser } = get()
    const targetId = ownerId || currentUser?.id
    if (!targetId) return '0.0'

    const ratedBookings = (bookings || []).filter(
      (b) => b.ownerId === targetId && b.status === BookingStatus.COMPLETED && b.driverHasRated && Number(b.ownerRating) > 0
    )

    if (ratedBookings.length === 0) return '0.0'

    const total = ratedBookings.reduce((sum, b) => sum + Number(b.ownerRating), 0)
    return (total / ratedBookings.length).toFixed(1)
  },

  submitRating: async (bookingId, userType, ratings) => {
    const { bookings, parkingSlots, addNotification, addSystemLog } = get()
    const idx = bookings.findIndex((b) => b.id === bookingId)

    if (idx === -1) {
      addSystemLog({
        type: 'error',
        message: `Rating submission failed: booking ${bookingId} not found`,
        details: { bookingId }
      })
      return { success: false, error: 'BOOKING_NOT_FOUND' }
    }

    const booking = bookings[idx]
    
    // Calculate numeric rating value submitted
    let ratingNum = 0
    if (typeof ratings === 'number') {
      ratingNum = ratings
    } else if (ratings.overall) {
      ratingNum = Number(ratings.overall)
    } else if (ratings.punctuality || ratings.behavior || ratings.reliability) {
      const p = Number(ratings.punctuality || 0)
      const b = Number(ratings.behavior || 0)
      const r = Number(ratings.reliability || 0)
      ratingNum = (p + b + r) / 3
    }

    const ratingValue = parseFloat(ratingNum.toFixed(1))
    const avgRatingStr = ratingValue.toFixed(1)

    const updatedBooking = { ...booking }
    
    if (userType === 'driver') {
      // Driver is rating the owner
      updatedBooking.ownerRatings = ratings
      updatedBooking.ownerRating = ratingValue
      updatedBooking.driverHasRated = true
      if (ratings?.comment) updatedBooking.driverReview = ratings.comment
    } else {
      // Owner is rating the driver
      updatedBooking.driverRatings = ratings
      updatedBooking.driverRating = ratingValue
      updatedBooking.ownerHasRated = true
      if (ratings?.comment) updatedBooking.ownerReview = ratings.comment
    }

    // Update bookings state
    const updatedBookings = [...bookings]
    updatedBookings[idx] = updatedBooking
    set({ bookings: updatedBookings })
    get().saveBookingsToStorage()

    // Persist booking rating update
    await userDatabase.updateBooking(bookingId, updatedBooking)

    // Recalculate slot's owner rating dynamically
    const slotId = booking.slotId
    const slotBookings = updatedBookings.filter(
      (b) => b.slotId === slotId && b.status === BookingStatus.COMPLETED && b.driverHasRated && Number(b.ownerRating) > 0
    )
    let newSlotRating = 0.0
    if (slotBookings.length > 0) {
      const sum = slotBookings.reduce((acc, b) => acc + Number(b.ownerRating), 0)
      newSlotRating = parseFloat((sum / slotBookings.length).toFixed(1))
    }

    const updatedSlots = parkingSlots.map((slot) => {
      if (slot.id === slotId) {
        return { ...slot, ownerRating: newSlotRating }
      }
      return slot
    })
    set({ parkingSlots: updatedSlots })
    get().saveParkingSlotsToStorage()
    await userDatabase.updateParkingSlot(slotId, { ownerRating: newSlotRating })

    addSystemLog({
      type: 'action',
      message: `${userType} submitted rating for booking ${bookingId}: ${avgRatingStr}/5`,
      details: { bookingId, userType, avgRating: avgRatingStr }
    })

    // Notify the other user about the submitted rating
    const otherUserId = userType === 'driver' ? booking.ownerId : booking.driverId
    const otherRole = userType === 'driver' ? 'owner' : 'driver'
    const ratedSlot = parkingSlots.find((s) => s.id === slotId)
    const ratedSlotName = ratedSlot?.name || slotId
    const otherHasRated = Boolean(updatedBooking[otherRole === 'driver' ? 'driverHasRated' : 'ownerHasRated'])

    addNotification({
      title: 'New Rating Received',
      message: otherHasRated
        ? `Your booking partner rated you ${avgRatingStr}/5 for ${ratedSlotName}.`
        : `Your booking partner rated ${avgRatingStr}/5 for ${ratedSlotName}. Share your rating too.`,
      type: 'rating',
      timestamp: new Date().toISOString(),
      forRole: otherRole,
      forUserId: otherUserId,
      bookingId: bookingId,
    })

    return { success: true, booking: updatedBooking }
  },

  markInvoiceShown: async (bookingId) => {
    const { bookings } = get()
    const updated = bookings.map(b =>
      b.id === bookingId ? { ...b, invoiceShownToDriver: true } : b
    )
    set({ bookings: updated })
    get().saveBookingsToStorage()
    await userDatabase.updateBooking(bookingId, { invoiceShownToDriver: true })
  },

  markInvoiceShownToOwner: async (bookingId) => {
    const { bookings } = get()
    const updated = bookings.map(b =>
      b.id === bookingId ? { ...b, invoiceShownToOwner: true } : b
    )
    set({ bookings: updated })
    get().saveBookingsToStorage()
    await userDatabase.updateBooking(bookingId, { invoiceShownToOwner: true })
  },

  removeEntireLocation: (slotId) => {
    const { parkingSlots, addSystemLog } = get()

    const slot = parkingSlots.find((s) => s.id === slotId)
    if (!slot) {
      addSystemLog({
        type: 'error',
        message: `Remove location failed: slot ${slotId} not found`,
        details: { slotId }
      })
      return { success: false, error: 'SLOT_NOT_FOUND' }
    }

    // Enforce rule: location can only be removed when all slots are free
    if (slot.availableSlots !== slot.totalSlots) {
      addSystemLog({
        type: 'warning',
        message: `Remove location blocked: ${slot.name} has occupied slots`,
        details: { slotId, availableSlots: slot.availableSlots, totalSlots: slot.totalSlots }
      })
      return { 
        success: false, 
        error: 'SLOTS_OCCUPIED', 
        message: 'All parking slots must be free before removing this location' 
      }
    }

    const updatedSlots = parkingSlots.filter((s) => s.id !== slotId)
    set({ parkingSlots: updatedSlots })
    get().saveParkingSlotsToStorage()

    addSystemLog({
      type: 'action',
      message: `Removed entire location ${slot.name}`,
      details: { slotId }
    })

    return { success: true }
  },

  createParkingSlot: async ({ locationName, parkingCategory = PARKING_CATEGORIES.REGULAR, evCharging = null, price, photos = [], totalSlots, availability, ownerId, coordinates }) => {
    const { parkingSlots, addSystemLog } = get()

    const slotData = {
      name: locationName,
      address: locationName,
      price,
      photos,
      distance: 0,
      isAvailable: true,
      ownerRating: 0.0,
      ownerId,
      type: 'open',
      parkingCategory,
      evCharging,
      totalSlots,
      availableSlots: totalSlots,
      availability: availability || { type: '24/7', label: '24/7' },
      coordinates: coordinates || null,
    }

    // Save to localStorage
    const result = await userDatabase.addParkingSlot(slotData)

    if (result.success) {
      // Update local state with the returned slot (which includes the generated ID)
      set({ parkingSlots: [...parkingSlots, result.slot] })
      get().saveParkingSlotsToStorage()

      addSystemLog({
        type: 'action',
        message: `Created new parking location: ${locationName}`,
        details: { locationName, parkingCategory, totalSlots, price, coordinates }
      })

      get().addNotification({
        title: 'Space Listed',
        message: `"${locationName}" is now live with ${totalSlots} slot${totalSlots === 1 ? '' : 's'} at ₹${price}/hr.`,
        type: 'success',
        timestamp: new Date().toISOString(),
        forRole: 'owner',
        forUserId: ownerId,
        actionPath: '/owner-locations',
      })

      return { success: true, slot: result.slot }
    } else {
      addSystemLog({
        type: 'error',
        message: `Failed to create parking location: ${locationName}`,
        details: { error: result.error }
      })
      return { success: false, error: result.error }
    }
  },

  // Driver adds time to a running session before it ends
  extendBooking: async (bookingId, extraMinutes) => {
    const { bookings, parkingSlots, addNotification, addSystemLog } = get()
    const idx = bookings.findIndex((b) => b.id === bookingId)
    if (idx === -1) return { success: false, error: 'BOOKING_NOT_FOUND', message: 'Booking not found.' }
    const booking = bookings[idx]
    if (booking.status !== BookingStatus.ACTIVE || !booking.plannedEndTime) {
      return { success: false, error: 'INVALID_STATUS', message: 'Only a running session can be extended.' }
    }
    const minutes = Math.floor(Number(extraMinutes) || 0)
    if (minutes < 15) return { success: false, error: 'TOO_SHORT', message: 'Extend by at least 15 minutes.' }

    const slot = parkingSlots.find((s) => s.id === booking.slotId)
    const currentEnd = new Date(booking.plannedEndTime).getTime()
    if (slot && slot.availability?.type !== '24/7') {
      const minutesUntilClose = getMaxBookingDuration(slot)
      const minutesUntilNewEnd = Math.ceil((currentEnd - Date.now()) / 60000) + minutes
      if (minutesUntilNewEnd > minutesUntilClose) {
        return { success: false, error: 'EXCEEDS_HOURS', message: 'That would run past the closing time of this space.' }
      }
    }

    const updatedBooking = {
      ...booking,
      plannedEndTime: new Date(currentEnd + minutes * 60000).toISOString(),
      durationMinutes: booking.durationMinutes + minutes,
      extendedMinutes: (booking.extendedMinutes || 0) + minutes,
      nearEndNotified: false,
    }
    const updated = [...bookings]
    updated[idx] = updatedBooking
    set({ bookings: updated })
    get().saveBookingsToStorage()

    const slotName = slot?.name || booking.slotId
    addSystemLog({ type: 'action', message: `Booking ${bookingId} extended by ${minutes} min`, details: { bookingId, minutes } })
    addNotification({
      title: 'Session Extended',
      message: `Driver extended their session at ${slotName} by ${minutes} minutes.`,
      type: 'booking',
      forRole: 'owner',
      forUserId: booking.ownerId,
      bookingId,
      actionPath: '/owner-active',
    })
    addNotification({
      title: 'Session Extended',
      message: `Your session at ${slotName} now ends ${minutes} minutes later.`,
      type: 'success',
      forRole: 'driver',
      forUserId: booking.driverId,
      bookingId,
      actionPath: '/my-bookings',
    })
    return { success: true }
  },

  // Owner edits an existing listing
  updateParkingSlotDetails: async (slotId, { name, price, totalSlots, availability, evHourlyRate }) => {
    const { parkingSlots, addSystemLog } = get()
    const slot = parkingSlots.find((s) => s.id === slotId)
    if (!slot) return { success: false, error: 'SLOT_NOT_FOUND', message: 'Space not found.' }
    const occupied = slot.totalSlots - slot.availableSlots
    if (totalSlots < occupied) {
      return { success: false, error: 'BELOW_OCCUPIED', message: `${occupied} slot${occupied === 1 ? ' is' : 's are'} booked right now. Total slots cannot go below that.` }
    }
    const fields = {
      name,
      address: slot.address === slot.name ? name : slot.address,
      price,
      totalSlots,
      availableSlots: totalSlots - occupied,
      availability,
    }
    if (slot.evCharging && evHourlyRate && evHourlyRate > 0) {
      fields.evCharging = { ...slot.evCharging, hourlyRate: evHourlyRate }
    }
    const updatedSlots = parkingSlots.map((s) => (s.id === slotId ? { ...s, ...fields } : s))
    set({ parkingSlots: updatedSlots })
    get().saveParkingSlotsToStorage()
    await userDatabase.updateParkingSlot(slotId, fields)
    addSystemLog({ type: 'action', message: `Updated listing ${name}`, details: { slotId } })
    get().addNotification({
      title: 'Space Updated',
      message: `"${name}" was updated. New bookings use the new details.`,
      type: 'info',
      forRole: 'owner',
      forUserId: slot.ownerId,
      actionPath: '/owner-locations',
    })
    return { success: true }
  },

  // Wipes all prototype data in this browser and restores the demo accounts and listings
  resetDemoData: async () => {
    ['parkeasy_users', 'parkeasy_parking_slots', 'parkeasy_bookings', 'parkeasy_notifications', 'parkeasy_driver_location'].forEach((k) => localStorage.removeItem(k))
    get().logout()
    set({ driverLocation: null })
    await get().bootstrap()
  },

  toggleSlotAvailability: async (slotId) => {
    const { parkingSlots, addSystemLog } = get()
    const idx = parkingSlots.findIndex((s) => s.id === slotId)

    if (idx === -1) {
      addSystemLog({
        type: 'error',
        message: `Toggle availability failed: slot ${slotId} not found`,
        details: { slotId }
      })
      return { success: false, error: 'SLOT_NOT_FOUND' }
    }

    const slot = parkingSlots[idx]
    const newAvailability = !slot.isAvailable

    const updatedSlots = [...parkingSlots]
    updatedSlots[idx] = {
      ...updatedSlots[idx],
      isAvailable: newAvailability
    }
    set({ parkingSlots: updatedSlots })
    get().saveParkingSlotsToStorage()

    // Persist to localStorage via userDatabase
    await userDatabase.updateParkingSlot(slotId, { isAvailable: newAvailability })

    addSystemLog({
      type: 'action',
      message: `Slot availability toggled for ${slot.name}: ${slot.isAvailable ? 'OPEN' : 'CLOSED'}`,
      details: { slotId, newAvailability }
    })

    get().addNotification({
      title: newAvailability ? 'Space Opened' : 'Space Closed',
      message: `"${slot.name}" is now ${newAvailability ? 'open for new bookings' : 'closed to new bookings'}.`,
      type: 'info',
      timestamp: new Date().toISOString(),
      forRole: 'owner',
      forUserId: slot.ownerId,
      actionPath: '/owner-locations',
    })

    return { success: true, slot: updatedSlots[idx] }
  },

}))

export { useStore, BookingStatus }

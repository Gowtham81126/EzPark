import { useEffect, useMemo } from 'react'
import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { useStore, BookingStatus } from './store/useStore'
import { userDatabase } from './utils/userDatabase'
import Navbar from './components/Navbar'
import NotificationToast from './components/NotificationToast'
import ErrorBoundary from './components/ErrorBoundary'
import LandingPage from './pages/LandingPage'
import LoginPage from './pages/LoginPage'
import SignupPage from './pages/SignupPage'
import AboutPage from './pages/AboutPage'
import ContactPage from './pages/ContactPage'
import ProfilePage from './pages/ProfilePage'
import MainScreen from './pages/MainScreen'
import CreateParkingSlotPage from './pages/CreateParkingSlotPage'
import DriverDashboard from './pages/DriverDashboard'
import FindParkingPage from './pages/FindParkingPage'
import MyBookingsPage from './pages/MyBookingsPage'
import BookingHistoryPage from './pages/BookingHistoryPage'
import OwnerBookingHistoryPage from './pages/OwnerBookingHistoryPage'
import OwnerConfirmedPage from './pages/OwnerConfirmedPage'
import OwnerActivePage from './pages/OwnerActivePage'
import OwnerLocationsPage from './pages/OwnerLocationsPage'
import OwnerDashboard from './pages/OwnerDashboard'

function App() {
  const location = useLocation()
  const isLandingPage = location.pathname === '/'
  const isAboutPage = location.pathname === '/about'
  const isContactPage = location.pathname === '/contact'
  const hideNavbar = isLandingPage || isAboutPage || isContactPage
  const isLoggedIn = useStore((s) => s.isLoggedIn)
  const currentUser = useStore((s) => s.currentUser)
  const bookings = useStore((s) => s.bookings)
  const checkBookingTimeEvents = useStore((state) => state.checkBookingTimeEvents)
  const startGPSTracking = useStore((s) => s.startGPSTracking)
  const stopGPSTracking = useStore((s) => s.stopGPSTracking)
  const initializeAuth = useStore((s) => s.initializeAuth)
  const initializeBookings = useStore((s) => s.initializeBookings)
  const initializeParkingSlots = useStore((s) => s.initializeParkingSlots)
  const initializeDriverLocation = useStore((s) => s.initializeDriverLocation)
  const initializeNotifications = useStore((s) => s.initializeNotifications)

  // Initialize app data on load
  useEffect(() => {
    const initializeApp = async () => {
      initializeAuth()
      await userDatabase.ensureSampleUsers()
      await userDatabase.ensureSampleParkingSlots()
      initializeBookings()
      initializeParkingSlots()
      initializeDriverLocation()
      initializeNotifications()
    }

    initializeApp()
  }, [])

  // Check if current user is a driver with confirmed bookings
  const driverConfirmedBookingId = useMemo(() => {
    if (!currentUser || currentUser.role !== 'driver') return null
    const confirmedBooking = bookings?.find(
      b => b.driverId === currentUser.id && b.status === BookingStatus.CONFIRMED
    )
    return confirmedBooking?.id || null
  }, [currentUser, bookings])

  // Start/stop GPS tracking based on driver's confirmed booking status
  useEffect(() => {
    if (driverConfirmedBookingId) {
      startGPSTracking()
    } else {
      stopGPSTracking()
    }

    return () => {
      stopGPSTracking()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [driverConfirmedBookingId])

  // Global timer to check booking time events every second
  useEffect(() => {
    const interval = setInterval(() => {
      checkBookingTimeEvents()
    }, 1000)

    return () => clearInterval(interval)
  }, [checkBookingTimeEvents])

  // Listen for localStorage changes from other tabs (multi-tab sync)
  useEffect(() => {
    const handleStorageChange = (e) => {
      const { key, newValue } = e
      
      // Reload auth state if login/logout changed in another tab
      if (key === 'isLoggedIn' || key === 'currentUser') {
        initializeAuth()
      }
      
      // Reload bookings if they changed in another tab
      if (key === 'parkeasy_bookings') {
        initializeBookings()
      }
      
      // Reload parking slots if they changed in another tab
      if (key === 'parkeasy_parking_slots') {
        initializeParkingSlots()
      }
      
      // Reload driver location if it changed in another tab
      if (key === 'parkeasy_driver_location') {
        initializeDriverLocation()
      }

      // Reload notifications if they changed in another tab
      if (key === 'parkeasy_notifications') {
        initializeNotifications()
      }
    }

    window.addEventListener('storage', handleStorageChange)
    return () => window.removeEventListener('storage', handleStorageChange)
  }, [initializeAuth, initializeBookings, initializeParkingSlots, initializeDriverLocation, initializeNotifications])

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-gray-50">
        {isLoggedIn && !hideNavbar && <Navbar />}
        {isLoggedIn && !hideNavbar && <NotificationToast />}
        <Routes>
          <Route
            path="/"
            element={<ErrorBoundary><LandingPage /></ErrorBoundary>}
          />
          <Route
            path="/login"
            element={isLoggedIn ? <Navigate to="/main" /> : <ErrorBoundary><LoginPage /></ErrorBoundary>}
          />
          <Route
            path="/signup"
            element={isLoggedIn ? <Navigate to="/main" /> : <ErrorBoundary><SignupPage /></ErrorBoundary>}
          />
          <Route path="/about" element={<ErrorBoundary><AboutPage /></ErrorBoundary>} />
          <Route path="/contact" element={<ErrorBoundary><ContactPage /></ErrorBoundary>} />
          <Route
            path="/profile"
            element={isLoggedIn ? <ErrorBoundary><ProfilePage /></ErrorBoundary> : <Navigate to="/" />}
          />
          <Route
            path="/main"
            element={isLoggedIn ? <ErrorBoundary><MainScreen /></ErrorBoundary> : <Navigate to="/" />}
          />
          <Route
            path="/create-slot"
            element={isLoggedIn ? <ErrorBoundary><CreateParkingSlotPage /></ErrorBoundary> : <Navigate to="/" />}
          />
          <Route
            path="/driver"
            element={isLoggedIn ? <ErrorBoundary><DriverDashboard /></ErrorBoundary> : <Navigate to="/" />}
          />
          <Route
            path="/find-parking"
            element={isLoggedIn ? <ErrorBoundary><FindParkingPage /></ErrorBoundary> : <Navigate to="/" />}
          />
          <Route
            path="/my-bookings"
            element={isLoggedIn ? <ErrorBoundary><MyBookingsPage /></ErrorBoundary> : <Navigate to="/" />}
          />
          <Route
            path="/booking-history"
            element={isLoggedIn ? <ErrorBoundary><BookingHistoryPage /></ErrorBoundary> : <Navigate to="/" />}
          />
          <Route
            path="/owner-booking-history"
            element={isLoggedIn ? <ErrorBoundary><OwnerBookingHistoryPage /></ErrorBoundary> : <Navigate to="/" />}
          />
          <Route
            path="/owner-confirmed"
            element={isLoggedIn ? <ErrorBoundary><OwnerConfirmedPage /></ErrorBoundary> : <Navigate to="/" />}
          />
          <Route
            path="/owner-active"
            element={isLoggedIn ? <ErrorBoundary><OwnerActivePage /></ErrorBoundary> : <Navigate to="/" />}
          />
          <Route
            path="/owner-locations"
            element={isLoggedIn ? <ErrorBoundary><OwnerLocationsPage /></ErrorBoundary> : <Navigate to="/" />}
          />
          <Route
            path="/owner"
            element={isLoggedIn ? <ErrorBoundary><OwnerDashboard /></ErrorBoundary> : <Navigate to="/" />}
          />
        </Routes>
      </div>
    </ErrorBoundary>
  )
}

export default App

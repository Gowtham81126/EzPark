import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useStore } from '../store/useStore'
import SlotCard from '../components/SlotCard'
import BookingPanel from '../components/BookingPanel'
import { isParkingOpen } from '../utils/timeAvailability'
import { calculateRouteDistance, formatRouteDistance } from '../utils/distanceCalculator'
import { PARKING_CATEGORIES, PARKING_CATEGORY_OPTIONS, getParkingCategory, getParkingCategoryMeta } from '../utils/parkingCategories'

function FindParkingPage() {
  const navigate = useNavigate()
  const currentUser = useStore((s) => s.currentUser)
  const parkingSlots = useStore((s) => s.parkingSlots)
  const addNotification = useStore((s) => s.addNotification)
  const createBooking = useStore((s) => s.createBooking)
  const driverLocation = useStore((s) => s.driverLocation)
  const initializeParkingSlots = useStore((s) => s.initializeParkingSlots)
  const [bookingSlotId, setBookingSlotId] = useState(null)
  const [showBookingPanel, setShowBookingPanel] = useState(false)
  const [selectedSlot, setSelectedSlot] = useState(null)
  const [locationError, setLocationError] = useState(null)
  const [routeDistances, setRouteDistances] = useState({})
  const [selectedFilter, setSelectedFilter] = useState('all')
  const [selectedCategory, setSelectedCategory] = useState(PARKING_CATEGORIES.REGULAR)
  const [driverBearing, setDriverBearing] = useState(null)

  // Track last driver location to prevent redundant route calculations
  const lastDriverLocationRef = useRef(null)

  // Continuous GPS tracking for auto-updating parking slots as user moves
  useEffect(() => {
    let watchId = null
    if (navigator.geolocation) {
      watchId = navigator.geolocation.watchPosition(
        (position) => {
          const { latitude, longitude, heading } = position.coords
          console.log('Location updated:', { latitude, longitude, heading })
          useStore.getState().updateDriverLocation({ lat: latitude, lng: longitude })

          // Update bearing if available (heading is in degrees, 0 = North, null if not moving)
          if (heading !== null && heading !== undefined && !isNaN(heading)) {
            setDriverBearing(heading)
          }

          setLocationError(null)
        },
        (error) => {
          console.error('GPS tracking error:', error)
          if (error.code === 1) {
            setLocationError('Location permission denied. Please allow location access.')
          } else if (error.code === 2) {
            setLocationError('Location unavailable. Please check your GPS.')
          } else if (error.code === 3) {
            setLocationError('Location request timed out.')
          }
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 5000
        }
      )
    }
    return () => {
      if (watchId !== null) {
        navigator.geolocation.clearWatch(watchId)
      }
    }
  }, [])

  // Calculate route distances for all parking slots when driver location changes
  useEffect(() => {
    console.log('Distance calculation useEffect triggered, driverLocation:', driverLocation)
    if (!driverLocation || !parkingSlots || parkingSlots.length === 0) {
      console.log('Skipping distance calculation - missing data')
      return
    }

    // Skip if location hasn't changed significantly (prevent redundant calculations)
    const locationKey = `${driverLocation.lat.toFixed(5)},${driverLocation.lng.toFixed(5)}`
    if (lastDriverLocationRef.current === locationKey) {
      console.log('Skipping - location unchanged')
      return
    }
    lastDriverLocationRef.current = locationKey

    let isMounted = true

    const calculateAllDistances = async () => {
      console.log('Starting distance calculations for', parkingSlots.length, 'slots')
      const distances = {}

      for (const slot of parkingSlots) {
        if (!isMounted) return
        if (slot.coordinates && slot.coordinates.lat && slot.coordinates.lng) {
          const routeData = await calculateRouteDistance(driverLocation, slot.coordinates)
          distances[slot.id] = routeData
          console.log(`Distance calculated for ${slot.id}:`, routeData)
        }
      }

      if (isMounted) {
        console.log('Setting route distances:', distances)
        setRouteDistances(distances)
      }
    }

    calculateAllDistances()

    return () => {
      isMounted = false
    }
  }, [driverLocation, parkingSlots])

  // Filter parking slots - apply filter and sort by distance
  const filteredSlots = (parkingSlots || [])
    .map((slot) => {
      // Use route distance for sorting and display
      const routeData = routeDistances[slot.id] || { distance: null, duration: null, isApproximate: false }
      const distance = routeData.distance !== null ? routeData.distance : Infinity

      return {
        ...slot,
        calculatedDistance: distance,
        routeData: routeData
      }
    })
    .filter((slot) => {
      // Exclude current user's own parking slots from find parkings
      if (slot.ownerId === currentUser?.id) {
        return false
      }

      const isFull = slot.availableSlots === 0
      const isOpen = isParkingOpen(slot)
      const isOwnerClosed = !slot.isAvailable

      switch (selectedFilter) {
        case 'all':
          return true
        case 'open':
          return !isFull && isOpen && !isOwnerClosed
        case 'closed':
          return (!isOpen && !isFull) || isOwnerClosed
        case 'full':
          return isFull
        default:
          return true
      }
    })
    .sort((a, b) => {
      // Handle Infinity values in sorting - put them at the end
      const aDist = a.calculatedDistance === Infinity ? 99999 : a.calculatedDistance
      const bDist = b.calculatedDistance === Infinity ? 99999 : b.calculatedDistance
      return aDist - bDist
    })

  const visibleSlots = filteredSlots.filter((slot) => getParkingCategory(slot) === selectedCategory)
  const selectedCategoryMeta = getParkingCategoryMeta(selectedCategory)

  // Load all parking slots globally on mount (for Find Parking flow)
  // This ensures drivers see all available slots regardless of which owner created them
  useEffect(() => {
    initializeParkingSlots()
  }, [initializeParkingSlots])

  const handleBook = (slot) => {
    setSelectedSlot(slot)
    setShowBookingPanel(true)
  }

  const handleConfirmBooking = async (durationMinutes, slotCount = 1) => {
    if (!selectedSlot || !currentUser) return

    setBookingSlotId(selectedSlot.id)
    const booking = await createBooking({
      driverId: currentUser.id,
      ownerId: selectedSlot.ownerId,
      slotId: selectedSlot.id,
      durationMinutes,
      driverLocation, // Pass driver's current location for route display
      slotCount,
    })

    if (!booking) {
      // Booking failed (likely no slots available)
      addNotification({
        title: 'Booking Unavailable',
        message: `No slots available for ${selectedSlot.name}`,
        type: 'error',
        timestamp: new Date().toISOString(),
        forRole: 'driver',
        forUserId: currentUser.id,
      })
      setShowBookingPanel(false)
      setSelectedSlot(null)
      setBookingSlotId(null)
      return
    }

    addNotification({
      title: 'New Booking Received',
      message: `${selectedSlot.name} — ${slotCount} slot${slotCount === 1 ? '' : 's'} booked.`,
      type: 'booking',
      timestamp: new Date().toISOString(),
      forRole: 'owner',
      forUserId: selectedSlot.ownerId,
      bookingId: booking.id,
      actionPath: '/owner-confirmed',
    })

    addNotification({
      title: 'Booking Confirmed',
      message: `Spot reserved at ${selectedSlot.name}. Entry OTP: ${booking.entryOTP}`,
      type: 'success',
      timestamp: new Date().toISOString(),
      forRole: 'driver',
      forUserId: currentUser.id,
      bookingId: booking.id,
      actionPath: '/my-bookings',
    })

    setShowBookingPanel(false)
    setSelectedSlot(null)
    setBookingSlotId(null)
  }

  const handleCloseBookingPanel = () => {
    setShowBookingPanel(false)
    setSelectedSlot(null)
  }

  const handleRefreshLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords
          console.log('Location refreshed:', { latitude, longitude })
          useStore.getState().updateDriverLocation({ lat: latitude, lng: longitude })
          setLocationError(null)
        },
        (error) => {
          console.error('Location refresh error:', error)
          if (error.code === 1) {
            setLocationError('Location permission denied. Please allow location access.')
          } else if (error.code === 2) {
            setLocationError('Location unavailable. Please check your GPS.')
          } else if (error.code === 3) {
            setLocationError('Location request timed out.')
          }
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0
        }
      )
    } else {
      setLocationError('Geolocation is not supported by your browser.')
    }
  }

  return (
    <div className="min-h-screen bg-cover bg-center bg-no-repeat relative" style={{ backgroundImage: "url('/images/bg.png')" }}>
      <div className="absolute inset-0 bg-gradient-to-br from-blue-950/10 via-sky-900/5 to-indigo-950/15 pointer-events-none" />
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 relative z-10">
        <button
          onClick={() => navigate('/driver')}
          className="mb-5 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-medium bg-white/90 text-slate-700 border border-slate-200 hover:bg-white hover:border-slate-300 transition-all shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
          Back
        </button>

        <div className="mb-6 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">Find Parking</h2>
            <p className="text-slate-700 font-medium text-sm mt-1">
              Find the perfect parking spot near you, sorted by distance
            </p>
          </div>
          <button
            onClick={handleRefreshLocation}
            className="self-start sm:self-auto px-4 py-2.5 rounded-xl text-sm font-semibold transition-all bg-blue-600 text-white shadow-sm hover:bg-blue-700 hover:shadow inline-flex items-center gap-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" className="hidden" />
              <circle cx="12" cy="12" r="3" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 2v3m0 14v3m10-10h-3M5 12H2" />
            </svg>
            Locate Me
          </button>
        </div>

        {/* ── Filter Bar ─────────────────────────────────────── */}
        <div className="bg-white/95 backdrop-blur-sm rounded-2xl border border-slate-200/90 p-4 mb-5 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-semibold text-slate-800">Parking Slots</h3>
            </div>

            {/* Filter Buttons */}
            <div className="flex flex-wrap items-center gap-1.5 bg-slate-100/90 p-1 rounded-xl border border-slate-200/70">
              {['all', 'open', 'closed', 'full'].map((filter) => (
                <button
                  key={filter}
                  onClick={() => setSelectedFilter(filter)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                    selectedFilter === filter
                      ? 'bg-white text-blue-700 shadow-sm font-semibold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {filter.charAt(0).toUpperCase() + filter.slice(1)}
                </button>
              ))}
            </div>
          </div>

          {/* Location Error Message */}
          {locationError && (
            <div className="mt-3 bg-amber-50 border border-amber-200 text-amber-800 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm flex items-center gap-2">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-amber-600 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              <span>{locationError}</span>
            </div>
          )}
        </div>

        {/* Parking Category Selector */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6">
          {PARKING_CATEGORY_OPTIONS.map((option) => {
            const isSelected = selectedCategory === option.value
            const isEv = option.value === PARKING_CATEGORIES.EV_CHARGING
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setSelectedCategory(option.value)}
                className={`rounded-2xl border-2 px-4 py-3.5 text-left transition-all shadow-sm hover:shadow focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 flex items-start gap-3 ${
                  isSelected ? option.selectedClass : option.unselectedClass
                }`}
              >
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5 ${
                  isEv
                    ? (isSelected ? 'bg-emerald-600 text-white' : 'bg-emerald-50 text-emerald-600')
                    : (isSelected ? 'bg-blue-600 text-white' : 'bg-blue-50 text-blue-600')
                }`}>
                  {isEv ? (
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
                    </svg>
                  ) : (
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M8 17h8M8 17a2 2 0 01-2-2V7a2 2 0 012-2h5a4 4 0 010 8H8v4z" />
                    </svg>
                  )}
                </div>
                <div className="min-w-0">
                  <span className="block text-sm font-semibold">{option.label}</span>
                  <span className="mt-0.5 block text-xs opacity-80">{option.description}</span>
                </div>
              </button>
            )
          })}
        </div>

        {visibleSlots.length === 0 ? (
          <div className="bg-white/95 backdrop-blur-sm rounded-2xl border border-slate-200/90 text-center py-14 px-6 shadow-sm">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
            <p className="text-slate-700 font-medium text-sm">
              No {selectedCategoryMeta.label} spaces match the current filters.
            </p>
            <p className="text-slate-400 text-xs mt-1">
              Try switching category or selecting a different status filter above.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {visibleSlots.map((slot) => (
              <SlotCard
                key={slot.id}
                slot={slot}
                view="driver"
                onBook={handleBook}
                calculatedDistance={formatRouteDistance(slot.routeData)}
              />
            ))}
          </div>
        )}

        {/* Booking Panel Modal */}
        {showBookingPanel && selectedSlot && (
          <BookingPanel
            slot={selectedSlot}
            onConfirm={handleConfirmBooking}
            onCancel={handleCloseBookingPanel}
          />
        )}

      </div>
    </div>
  )
}

export default FindParkingPage

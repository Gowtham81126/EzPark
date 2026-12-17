import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useStore } from '../store/useStore'
import SlotCard from '../components/SlotCard'
import BookingPanel from '../components/BookingPanel'
import { isParkingOpen } from '../utils/timeAvailability'
import { calculateRouteDistance, formatRouteDistance } from '../utils/distanceCalculator'
import { PARKING_CATEGORIES, PARKING_CATEGORY_OPTIONS, getParkingCategory, getParkingCategoryMeta } from '../utils/parkingCategories'

function DriverDashboard() {
  const navigate = useNavigate()
  const currentUser = useStore((s) => s.currentUser)
  const parkingSlots = useStore((s) => s.parkingSlots)
  const addNotification = useStore((s) => s.addNotification)
  const createBooking = useStore((s) => s.createBooking)
  const getDriverAverageRating = useStore((s) => s.getDriverAverageRating)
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

  const handleConfirmBooking = (durationMinutes, slotCount = 1) => {
    if (!selectedSlot || !currentUser) return

    setBookingSlotId(selectedSlot.id)
    const booking = createBooking({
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
      message: `New booking confirmed for ${selectedSlot.name}`,
      type: 'booking',
      timestamp: new Date().toISOString(),
      forRole: 'owner',
      forUserId: selectedSlot.ownerId,
      bookingId: booking.id,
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
      <div className="absolute inset-0 bg-white/30 pointer-events-none"></div>
      <div className="max-w-6xl mx-auto px-4 py-6 relative z-10">
        <button
          onClick={() => navigate('/main')}
          className="mb-3 px-4 py-2 rounded-lg text-sm font-medium bg-blue-600 text-white hover:bg-blue-700 transition-colors shadow-sm"
        >
          ← Back
        </button>
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-gray-800">
              Welcome, {currentUser?.name} 👋
            </h2>
            <p className="text-gray-500 text-sm mt-1">
              Find the perfect parking spot near you
            </p>
          </div>
          <button
            onClick={() => navigate('/my-bookings')}
            className="px-4 py-2 rounded-lg text-sm font-medium bg-white border border-gray-300 text-gray-600 hover:border-blue-400 hover:text-blue-600 transition-colors shadow-sm"
          >
            📋 My Bookings
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-1 gap-4 mb-6">
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <p className="text-sm text-gray-400">Average Rating</p>
          <p className="text-2xl font-bold text-amber-600">⭐ {getDriverAverageRating(currentUser?.id)}</p>
        </div>
      </div>

      {/* ── Parking Slots ─────────────────────────────────────── */}
      <div className="mb-4">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-700">Parking Slots</h3>
          
          {/* Filter Buttons */}
          <div className="flex items-center gap-2">
            <button
              onClick={handleRefreshLocation}
              className="px-4 py-2 rounded-lg text-sm font-medium transition-all bg-blue-600 text-white shadow-md hover:bg-blue-700 flex items-center gap-2"
            >
              📍 Locate Me
            </button>
            {['all', 'open', 'closed', 'full'].map((filter) => (
              <button
                key={filter}
                onClick={() => setSelectedFilter(filter)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                  selectedFilter === filter
                    ? 'bg-blue-600 text-white shadow-md'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {filter.charAt(0).toUpperCase() + filter.slice(1)}
              </button>
            ))}
          </div>
        </div>
        
        {/* Location Error Message */}
        {locationError && (
          <div className="mb-4 bg-amber-50 border border-amber-200 text-amber-700 px-4 py-2 rounded-lg text-sm">
            {locationError}
          </div>
        )}
      </div>

      {/* Parking Category Selector */}
      <div className="grid grid-cols-2 gap-3 mb-6">
        {PARKING_CATEGORY_OPTIONS.map((option) => (
          <button
            key={option.value}
            type="button"
            aria-pressed={selectedCategory === option.value}
            onClick={() => setSelectedCategory(option.value)}
            className={`rounded-xl border-2 px-4 py-3 text-left transition-all ${
              selectedCategory === option.value ? option.selectedClass : option.unselectedClass
            }`}
          >
            <span className="block text-sm font-semibold">{option.label}</span>
            <span className="mt-1 block text-xs opacity-80">{option.description}</span>
          </button>
        ))}
      </div>

      {visibleSlots.length === 0 ? (
        <div className="text-center py-12 text-gray-400">
          No {selectedCategoryMeta.label} spaces match the current filters.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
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

export default DriverDashboard

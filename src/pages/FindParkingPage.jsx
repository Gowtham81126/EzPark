import { useState, useEffect, useRef, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { useStore } from '../store/useStore'
import SlotCard from '../components/SlotCard'
import BookingPanel from '../components/BookingPanel'
import { isParkingOpen } from '../utils/timeAvailability'
import { calculateRouteDistance } from '../utils/distanceCalculator'
import { userDatabase } from '../utils/userDatabase'
import {
  PARKING_CATEGORIES,
  PARKING_CATEGORY_OPTIONS,
  getParkingCategory,
  getParkingCategoryMeta,
  resolveEffectiveHourlyRate,
} from '../utils/parkingCategories'

function formatDistanceText(routeData) {
  if (!routeData || routeData.distance === null) return 'Distance unavailable'
  const mins = routeData.duration ? Math.max(1, Math.round(routeData.duration)) : null
  return `${routeData.distance.toFixed(1)} km away${mins ? ` · about ${mins} min` : ''}`
}

function FindParkingPage() {
  const navigate = useNavigate()
  const currentUser = useStore((s) => s.currentUser)
  const parkingSlots = useStore((s) => s.parkingSlots)
  const addNotification = useStore((s) => s.addNotification)
  const createBooking = useStore((s) => s.createBooking)
  const updateCurrentUser = useStore((s) => s.updateCurrentUser)
  const driverLocation = useStore((s) => s.driverLocation)
  const initializeParkingSlots = useStore((s) => s.initializeParkingSlots)

  const [showBookingPanel, setShowBookingPanel] = useState(false)
  const [selectedSlot, setSelectedSlot] = useState(null)
  const [locationError, setLocationError] = useState(null)
  const [locating, setLocating] = useState(false)
  const [routeDistances, setRouteDistances] = useState({})
  const [selectedFilter, setSelectedFilter] = useState('all')
  const [selectedCategory, setSelectedCategory] = useState(PARKING_CATEGORIES.REGULAR)
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState('distance')

  const lastDriverLocationRef = useRef(null)

  useEffect(() => {
    let watchId = null
    if (navigator.geolocation) {
      watchId = navigator.geolocation.watchPosition(
        (position) => {
          const { latitude, longitude } = position.coords
          useStore.getState().updateDriverLocation({ lat: latitude, lng: longitude })
          setLocationError(null)
        },
        (error) => {
          if (error.code === 1) setLocationError('Location permission denied. Please allow location access.')
          else if (error.code === 2) setLocationError('Location unavailable. Please check your GPS.')
          else if (error.code === 3) setLocationError('Location request timed out.')
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 5000 }
      )
    }
    return () => {
      if (watchId !== null) navigator.geolocation.clearWatch(watchId)
    }
  }, [])

  useEffect(() => {
    if (!driverLocation || !parkingSlots || parkingSlots.length === 0) return

    const locationKey = `${driverLocation.lat.toFixed(5)},${driverLocation.lng.toFixed(5)}:${parkingSlots.length}`
    if (lastDriverLocationRef.current === locationKey) return
    lastDriverLocationRef.current = locationKey

    let isMounted = true
    Promise.all(
      parkingSlots
        .filter((s) => s.coordinates?.lat && s.coordinates?.lng)
        .map(async (s) => [s.id, await calculateRouteDistance(driverLocation, s.coordinates)])
    ).then((entries) => {
      if (isMounted) setRouteDistances(Object.fromEntries(entries))
    })

    return () => { isMounted = false }
  }, [driverLocation, parkingSlots])

  useEffect(() => {
    initializeParkingSlots()
  }, [initializeParkingSlots])

  const filteredSlots = useMemo(() => {
    const q = query.trim().toLowerCase()
    return (parkingSlots || [])
      .filter((slot) => slot.ownerId !== currentUser?.id)
      .filter((slot) => !q || slot.name.toLowerCase().includes(q) || (slot.address ?? '').toLowerCase().includes(q))
      .filter((slot) => {
        const isFull = slot.availableSlots === 0
        const isOpen = isParkingOpen(slot)
        const isOwnerClosed = !slot.isAvailable
        if (selectedFilter === 'open') return !isFull && isOpen && !isOwnerClosed
        if (selectedFilter === 'closed') return (!isOpen && !isFull) || isOwnerClosed
        if (selectedFilter === 'full') return isFull
        return true
      })
  }, [parkingSlots, currentUser?.id, query, selectedFilter])

  const counts = useMemo(
    () => ({
      regular: filteredSlots.filter((s) => getParkingCategory(s) === PARKING_CATEGORIES.REGULAR).length,
      ev_charging: filteredSlots.filter((s) => getParkingCategory(s) === PARKING_CATEGORIES.EV_CHARGING).length,
    }),
    [filteredSlots]
  )

  const visibleSlots = useMemo(() => {
    const dist = (s) => routeDistances[s.id]?.distance ?? 99999
    return filteredSlots
      .filter((slot) => getParkingCategory(slot) === selectedCategory)
      .sort((a, b) => {
        if (sort === 'rating') return (b.ownerRating ?? 0) - (a.ownerRating ?? 0) || dist(a) - dist(b)
        if (sort === 'price') return resolveEffectiveHourlyRate(a) - resolveEffectiveHourlyRate(b) || dist(a) - dist(b)
        return dist(a) - dist(b)
      })
  }, [filteredSlots, selectedCategory, sort, routeDistances])

  const selectedCategoryMeta = getParkingCategoryMeta(selectedCategory)

  const handleBook = (slot) => {
    setSelectedSlot(slot)
    setShowBookingPanel(true)
  }

  const handleConfirmBooking = async (durationMinutes, slotCount = 1, extras = {}) => {
    if (!selectedSlot || !currentUser) return
    const slot = selectedSlot
    const { vehicleNumber = null, paymentMethod = 'upi' } = extras

    const booking = await createBooking({
      driverId: currentUser.id,
      ownerId: slot.ownerId,
      slotId: slot.id,
      durationMinutes,
      driverLocation,
      slotCount,
      vehicleNumber,
      paymentMethod,
    })

    setShowBookingPanel(false)
    setSelectedSlot(null)

    if (!booking) {
      addNotification({
        title: 'Booking Unavailable',
        message: `No slots available for ${slot.name}`,
        type: 'error',
        timestamp: new Date().toISOString(),
        forRole: 'driver',
        forUserId: currentUser.id,
      })
      return
    }

    addNotification({
      title: 'New Booking Received',
      message: `${slot.name} — ${slotCount} slot${slotCount === 1 ? '' : 's'} booked.`,
      type: 'booking',
      timestamp: new Date().toISOString(),
      forRole: 'owner',
      forUserId: slot.ownerId,
      bookingId: booking.id,
      actionPath: '/owner-confirmed',
    })

    addNotification({
      title: 'Booking Confirmed',
      message: `Spot reserved at ${slot.name}. Entry OTP: ${booking.entryOTP}`,
      type: 'success',
      timestamp: new Date().toISOString(),
      forRole: 'driver',
      forUserId: currentUser.id,
      bookingId: booking.id,
      actionPath: '/my-bookings',
    })

    // Remember newly entered vehicle on user profile
    const saved = currentUser.vehicles ?? []
    if (vehicleNumber && !saved.includes(vehicleNumber)) {
      const vehicles = [...saved, vehicleNumber]
      await userDatabase.updateUser(currentUser.id, { vehicles })
      updateCurrentUser({ vehicles })
    }

    navigate(`/my-bookings?b=confirmed-${slot.id}`)
  }

  const handleRefreshLocation = () => {
    if (!navigator.geolocation) {
      setLocationError('Geolocation is not supported by your browser.')
      return
    }
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocating(false)
        useStore.getState().updateDriverLocation({ lat: position.coords.latitude, lng: position.coords.longitude })
        setLocationError(null)
      },
      (error) => {
        setLocating(false)
        if (error.code === 1) setLocationError('Location permission denied. Please allow location access.')
        else if (error.code === 2) setLocationError('Location unavailable. Please check your GPS.')
        else if (error.code === 3) setLocationError('Location request timed out.')
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    )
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
            disabled={locating}
            className="self-start sm:self-auto px-4 py-2.5 rounded-xl text-sm font-semibold transition-all bg-blue-600 text-white shadow-sm hover:bg-blue-700 hover:shadow inline-flex items-center gap-2 disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <circle cx="12" cy="12" r="3" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 2v3m0 14v3m10-10h-3M5 12H2" />
            </svg>
            {locating ? 'Locating…' : 'Locate Me'}
          </button>
        </div>

        {/* Location Error */}
        {locationError && (
          <div className="mb-4 bg-amber-50 border border-amber-200 text-amber-800 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm flex items-center gap-2">
            <span>{locationError}</span>
          </div>
        )}

        {/* Parking Category Selector */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
          {PARKING_CATEGORY_OPTIONS.map((option) => {
            const isSelected = selectedCategory === option.value
            const isEv = option.value === PARKING_CATEGORIES.EV_CHARGING
            const count = counts[option.value]
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setSelectedCategory(option.value)}
                className={`rounded-2xl border-2 px-4 py-3.5 text-left transition-all shadow-sm hover:shadow focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 flex items-center gap-3 ${
                  isSelected ? option.selectedClass : option.unselectedClass
                }`}
              >
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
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
                <div className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold">{option.label}</span>
                  <span className="mt-0.5 block text-xs opacity-80 truncate">{option.description}</span>
                </div>
                <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-bold text-slate-800 ring-1 ring-slate-200 tabular-nums">
                  {count}
                </span>
              </button>
            )
          })}
        </div>

        {/* Search, Status Filter & Sort Bar */}
        <div className="bg-white/95 backdrop-blur-sm rounded-2xl border border-slate-200/90 p-3 mb-6 shadow-sm flex flex-col lg:flex-row lg:items-center gap-3">
          <div className="relative flex-1 min-w-0">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by place or area"
              aria-label="Search parking spaces"
              className="w-full h-10 rounded-xl bg-slate-100 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex flex-wrap items-center gap-1 bg-slate-100/90 p-1 rounded-xl border border-slate-200/70">
              {['all', 'open', 'closed', 'full'].map((filter) => (
                <button
                  key={filter}
                  onClick={() => setSelectedFilter(filter)}
                  className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-all ${
                    selectedFilter === filter
                      ? 'bg-white text-blue-700 shadow-sm font-semibold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {filter.charAt(0).toUpperCase() + filter.slice(1)}
                </button>
              ))}
            </div>

            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              aria-label="Sort spaces"
              className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs sm:text-sm font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="distance">Nearest first</option>
              <option value="price">Lowest price</option>
              <option value="rating">Top rated</option>
            </select>
          </div>
        </div>

        {visibleSlots.length === 0 ? (
          <div className="bg-white/95 backdrop-blur-sm rounded-2xl border border-slate-200/90 text-center py-14 px-6 shadow-sm">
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
                calculatedDistance={formatDistanceText(routeDistances[slot.id])}
              />
            ))}
          </div>
        )}

      </div>

      {showBookingPanel && selectedSlot && (
        <BookingPanel
          slot={selectedSlot}
          onConfirm={handleConfirmBooking}
          onCancel={() => {
            setShowBookingPanel(false)
            setSelectedSlot(null)
          }}
        />
      )}
    </div>
  )
}

export default FindParkingPage

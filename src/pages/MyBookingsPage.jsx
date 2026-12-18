import { useState, useEffect, useMemo } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useStore, BookingStatus } from '../store/useStore'
import InvoiceScreen from '../components/InvoiceScreen'
import RatingForm from '../components/RatingForm'
import RouteMap from '../components/RouteMap'
import CancelConfirmationModal from '../components/CancelConfirmationModal'
import { userDatabase } from '../utils/userDatabase'
import ParkingCategoryBadge from '../components/ParkingCategoryBadge'
import { getParkingCategory } from '../utils/parkingCategories'
import { groupBookings, bookingSlotCount, groupSlotCount } from '../utils/bookingGrouper'

function MyBookingsPage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const selectedKey = searchParams.get('b')
  const currentUser = useStore((s) => s.currentUser)
  const parkingSlots = useStore((s) => s.parkingSlots)
  const bookings = useStore((s) => s.bookings)
  const cancelBooking = useStore((s) => s.cancelBooking)
  const calculatePaymentBreakdown = useStore((s) => s.calculatePaymentBreakdown)
  const submitRating = useStore((s) => s.submitRating)
  const getOwnerAverageRating = useStore((s) => s.getOwnerAverageRating)
  const markInvoiceShown = useStore((s) => s.markInvoiceShown)
  const driverLocation = useStore((s) => s.driverLocation)
  const generateExitOTP = useStore((s) => s.generateExitOTP)
  const [parkingTimers, setParkingTimers] = useState({})
  const [completedBooking, setCompletedBooking] = useState(null)
  const [invoiceBreakdown, setInvoiceBreakdown] = useState(null)
  const [showRatingModal, setShowRatingModal] = useState(false)
  const [ratingBooking, setRatingBooking] = useState(null)
  const [showCancelModal, setShowCancelModal] = useState(false)
  const [cancelBookingId, setCancelBookingId] = useState(null)
  const [locationError, setLocationError] = useState(null)
  const [ownerDetails, setOwnerDetails] = useState({})

  const myBookings = useMemo(() => (bookings || []).filter((b) => b.driverId === currentUser?.id), [bookings, currentUser?.id])

  // Continuous GPS tracking so the route map stays live on this page
  useEffect(() => {
    let watchId = null
    if (navigator.geolocation) {
      watchId = navigator.geolocation.watchPosition(
        (position) => {
          const { latitude, longitude, heading } = position.coords
          useStore.getState().updateDriverLocation({ lat: latitude, lng: longitude })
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

  const confirmedBookings = useMemo(
    () => myBookings.filter((b) => b.status === BookingStatus.CONFIRMED),
    [myBookings]
  )
  const sessionBookings = useMemo(
    () =>
      myBookings.filter(
        (b) => b.status === BookingStatus.ACTIVE || b.status === BookingStatus.OVERSTAYING
      ),
    [myBookings]
  )
  const confirmedGroups = useMemo(
    () => groupBookings(confirmedBookings, (b) => b.slotId),
    [confirmedBookings]
  )
  const sessionGroups = useMemo(
    () => groupBookings(sessionBookings, (b) => b.slotId),
    [sessionBookings]
  )

  // Tabs: one per parking location (sessions first, then confirmed)
  const bookingTabs = useMemo(
    () => [
      ...sessionGroups.map(([slotId, group]) => ({ key: `session-${slotId}`, slotId, group, kind: 'session' })),
      ...confirmedGroups.map(([slotId, group]) => ({ key: `confirmed-${slotId}`, slotId, group, kind: 'confirmed' })),
    ],
    [sessionGroups, confirmedGroups]
  )
  const activeSlotTotal = [...confirmedBookings, ...sessionBookings].reduce(
    (sum, b) => sum + bookingSlotCount(b),
    0
  )
  const selectedTab = bookingTabs.find((t) => t.key === selectedKey) || null

  // Fetch owner details for confirmed/active bookings
  useEffect(() => {
    const fetchOwnerDetails = async () => {
      const bookingsToFetch = myBookings.filter(b =>
        [BookingStatus.CONFIRMED, BookingStatus.ACTIVE, BookingStatus.OVERSTAYING].includes(b.status)
      )

      const details = {}
      for (const booking of bookingsToFetch) {
        if (booking.ownerId && !details[booking.ownerId]) {
          const owner = await userDatabase.getUserById(booking.ownerId)
          details[booking.ownerId] = owner
        }
      }
      setOwnerDetails(details)
    }

    fetchOwnerDetails()
  }, [myBookings])

  // Monitor for completed bookings to show invoice
  useEffect(() => {
    const justCompletedBooking = myBookings.find(
      b => b.status === BookingStatus.COMPLETED && !b.invoiceShownToDriver
    )
    if (justCompletedBooking) {
      setCompletedBooking(justCompletedBooking)
      setInvoiceBreakdown(calculatePaymentBreakdown(justCompletedBooking.id))
      markInvoiceShown(justCompletedBooking.id)
    }
  }, [myBookings, calculatePaymentBreakdown, markInvoiceShown])

  // Per-booking timers for active/overstaying parking sessions
  useEffect(() => {
    if (sessionBookings.length === 0) {
      setParkingTimers({})
      return
    }
    const interval = setInterval(() => {
      const newTimers = {}
      sessionBookings.forEach((booking) => {
        if (booking.startTime) {
          newTimers[booking.id] = Date.now() - new Date(booking.startTime).getTime()
        }
      })
      setParkingTimers(newTimers)
    }, 1000)
    return () => clearInterval(interval)
  }, [sessionBookings])

  const formatParkingTime = (ms) => {
    const totalSec = Math.floor(ms / 1000)
    const hours = Math.floor(totalSec / 3600)
    const minutes = Math.floor((totalSec % 3600) / 60)
    const seconds = totalSec % 60
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`
  }

  const handleOpenCancelModal = (bookingId) => {
    setCancelBookingId(bookingId)
    setShowCancelModal(true)
  }

  const handleConfirmCancelBooking = async () => {
    if (cancelBookingId) {
      const result = await cancelBooking(cancelBookingId, 'driver_no_show')
      if (!result.success) {
        console.error('Cancel failed:', result.error)
      }
    }
    setShowCancelModal(false)
    setCancelBookingId(null)
  }

  const handleCloseInvoice = () => {
    setCompletedBooking(null)
    setInvoiceBreakdown(null)
  }

  const handleContinueToRating = () => {
    const bookingToRate = completedBooking
    setCompletedBooking(null)
    setInvoiceBreakdown(null)
    setRatingBooking(bookingToRate)
    setShowRatingModal(true)
  }

  const handleOpenRating = (booking) => {
    setRatingBooking(booking)
    setShowRatingModal(true)
  }

  const handleCloseRating = () => {
    setShowRatingModal(false)
    setRatingBooking(null)
  }

  const handleSubmitRating = (ratings) => {
    if (ratingBooking) {
      submitRating(ratingBooking.id, 'driver', ratings)
      handleCloseRating()
    }
  }

  const handleRefreshLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords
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

  const getSlotName = (slotId) => {
    const slot = parkingSlots.find((s) => s.id === slotId)
    return slot?.name || slotId
  }

  const getSlotCategory = (slotId) => {
    return getParkingCategory(parkingSlots.find((s) => s.id === slotId))
  }

  const renderConfirmedBookingCard = (slotId, group) => {
    const slot = parkingSlots.find((s) => s.id === slotId)
    const totalSlots = groupSlotCount(group)
    return (
      <div className="bg-white/95 backdrop-blur-sm border border-slate-200/90 border-l-4 border-l-emerald-500 rounded-2xl p-5 sm:p-6 shadow-sm">
        <div className="flex flex-col lg:flex-row gap-6">
          {/* Left Column: Booking Info */}
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-3 pb-4 mb-5 border-b border-slate-100">
              <div>
                <h3 className="font-bold text-slate-900 text-lg">{getSlotName(slotId)}</h3>
                <ParkingCategoryBadge category={getSlotCategory(slotId)} className="mt-2" />
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                {totalSlots > 1 && (
                  <span className="text-xs px-2.5 py-1 rounded-full font-semibold bg-blue-50 text-blue-700 ring-1 ring-blue-200">
                    ×{totalSlots} slots
                  </span>
                )}
                <span className="text-xs px-3 py-1 rounded-full font-semibold bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200">
                  {BookingStatus.CONFIRMED}
                </span>
              </div>
            </div>

            {/* Owner Details Card */}
            {ownerDetails[group[0]?.ownerId] && (
              <div className="bg-blue-50/70 border border-blue-200/80 rounded-xl p-4 mb-5">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-blue-800 mb-3">Owner Details</h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
                  <div>
                    <p className="text-xs text-blue-600">Name</p>
                    <p className="font-semibold text-slate-900 mt-0.5">{ownerDetails[group[0].ownerId].name || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-xs text-blue-600">Phone Number</p>
                    <p className="font-semibold text-slate-900 mt-0.5">{ownerDetails[group[0].ownerId].phoneNumber || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-xs text-blue-600">Rating</p>
                    <p className="font-semibold text-slate-900 mt-0.5 inline-flex items-center gap-1">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-amber-400" viewBox="0 0 20 20" fill="currentColor">
                        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                      </svg>
                      {getOwnerAverageRating(group[0].ownerId)}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {group.map((b, idx) => (
              <div
                key={b.id}
                className={idx > 0 ? 'border-t border-slate-200 pt-5 mt-5' : ''}
              >
                {group.length > 1 && (
                  <p className="text-xs font-semibold text-emerald-700 mb-2.5">
                    Booking {idx + 1} of {group.length}
                  </p>
                )}

                {/* Entry OTP Display - Driver shares this with owner */}
                <div className="bg-emerald-50/60 rounded-xl p-4 mb-3 border border-emerald-200/80">
                  <p className="text-xs font-semibold uppercase tracking-wider text-emerald-800 text-center mb-1.5">
                    Your Entry OTP (share with owner)
                  </p>
                  <p className="text-3xl font-mono font-bold text-emerald-700 text-center tracking-[0.35em]">
                    {b.entryOTP}
                  </p>
                  <p className="text-xs text-slate-600 mt-2 text-center">
                    Show this OTP to the parking owner to enter
                  </p>
                  {bookingSlotCount(b) > 1 && (
                    <p className="text-xs text-emerald-700 mt-2 text-center font-semibold">
                      ×{bookingSlotCount(b)} slots — this one OTP covers all of them
                    </p>
                  )}
                </div>

                <p className="text-xs text-slate-500 mb-3">
                  Confirmed at {new Date(b.confirmedAt).toLocaleTimeString()}
                </p>

                {/* Cancel Button */}
                <button
                  onClick={() => handleOpenCancelModal(b.id)}
                  className="w-full py-2.5 rounded-xl text-sm font-semibold bg-red-50 text-red-700 border border-red-200 hover:bg-red-600 hover:text-white hover:border-red-600 transition-colors"
                >
                  Cancel Booking
                </button>
              </div>
            ))}
          </div>

          {/* Right Column: Route Map */}
          {slot?.coordinates && (
            <div className="flex-1 bg-slate-50/80 rounded-xl p-4 border border-slate-200/90">
              <h5 className="text-sm font-semibold text-slate-800 mb-3 flex items-center gap-2">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
                </svg>
                Route to Parking
              </h5>
              <RouteMap
                destination={slot.coordinates}
                driverLocation={driverLocation}
                onRecenter={handleRefreshLocation}
              />
            </div>
          )}
        </div>
      </div>
    )
  }

  const renderSessionBookingCard = (slotId, group) => {
    const slot = parkingSlots.find((s) => s.id === slotId)
    const hasOverstay = group.some((b) => b.status === BookingStatus.OVERSTAYING)
    const totalSlots = groupSlotCount(group)
    return (
      <div className={`bg-white/95 backdrop-blur-sm border border-slate-200/90 border-l-4 rounded-2xl p-5 sm:p-6 shadow-sm ${
        hasOverstay ? 'border-l-red-500' : 'border-l-emerald-500'
      }`}>
        <div className="flex flex-col lg:flex-row gap-6">
          {/* Left Column: Booking Info */}
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-3 pb-4 mb-5 border-b border-slate-100">
              <div>
                <h3 className="font-bold text-slate-900 text-lg">
                  {getSlotName(slotId)}
                </h3>
                <ParkingCategoryBadge category={getSlotCategory(slotId)} className="mt-2" />
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                {totalSlots > 1 && (
                  <span className="text-xs px-2.5 py-1 rounded-full font-semibold bg-blue-50 text-blue-700 ring-1 ring-blue-200">
                    ×{totalSlots} slots
                  </span>
                )}
                {hasOverstay ? (
                  <span className="text-xs px-3 py-1 rounded-full font-semibold bg-red-50 text-red-700 ring-1 ring-red-200">
                    {BookingStatus.OVERSTAYING}
                  </span>
                ) : (
                  <span className="text-xs px-3 py-1 rounded-full font-semibold bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200">
                    {BookingStatus.ACTIVE}
                  </span>
                )}
              </div>
            </div>

            {/* Owner Details Card */}
            {ownerDetails[group[0]?.ownerId] && (
              <div className={`${hasOverstay ? 'bg-red-50/70 border-red-200/80' : 'bg-blue-50/70 border-blue-200/80'} border rounded-xl p-4 mb-5`}>
                <h4 className={`text-xs font-semibold uppercase tracking-wider mb-3 ${hasOverstay ? 'text-red-800' : 'text-blue-800'}`}>
                  Owner Details
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
                  <div>
                    <p className={`text-xs ${hasOverstay ? 'text-red-600' : 'text-blue-600'}`}>Name</p>
                    <p className="font-semibold text-slate-900 mt-0.5">{ownerDetails[group[0].ownerId].name || 'N/A'}</p>
                  </div>
                  <div>
                    <p className={`text-xs ${hasOverstay ? 'text-red-600' : 'text-blue-600'}`}>Phone Number</p>
                    <p className="font-semibold text-slate-900 mt-0.5">{ownerDetails[group[0].ownerId].phoneNumber || 'N/A'}</p>
                  </div>
                  <div>
                    <p className={`text-xs ${hasOverstay ? 'text-red-600' : 'text-blue-600'}`}>Rating</p>
                    <p className="font-semibold text-slate-900 mt-0.5 inline-flex items-center gap-1">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-amber-400" viewBox="0 0 20 20" fill="currentColor">
                        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                      </svg>
                      {getOwnerAverageRating(group[0].ownerId)}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {group.map((b, idx) => {
              const isOverstaying = b.status === BookingStatus.OVERSTAYING
              return (
                <div
                  key={b.id}
                  className={idx > 0 ? 'border-t border-slate-200 pt-5 mt-5' : ''}
                >
                  {group.length > 1 && (
                    <p className="text-xs font-semibold text-slate-600 mb-2">
                      Booking {idx + 1} of {group.length}
                    </p>
                  )}

                  <div className="flex items-center justify-between gap-2 mb-3">
                    <p className={`text-xs font-medium ${isOverstaying ? 'text-red-600' : 'text-emerald-700'}`}>
                      Started {new Date(b.startTime).toLocaleTimeString()}
                      {bookingSlotCount(b) > 1 && ` · ×${bookingSlotCount(b)} slots`}
                    </p>
                    <span className={`text-[11px] px-2.5 py-0.5 rounded-full font-semibold ${
                      isOverstaying ? 'bg-red-50 text-red-700 ring-1 ring-red-200' : 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                    }`}>
                      {b.status.replace(/_/g, ' ')}
                    </span>
                  </div>

                  {/* Parking Timer */}
                  {b.plannedEndTime && (
                    <div className={`rounded-xl p-4 mb-3 border ${isOverstaying ? 'bg-red-50/70 border-red-200' : 'bg-slate-50 border-slate-200/90'}`}>
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Parking Timer</p>
                      <p className="text-3xl font-bold text-slate-900 font-mono tabular-nums">
                        {formatParkingTime(parkingTimers[b.id] || 0)}
                      </p>
                      {isOverstaying ? (
                        <p className="text-xs text-red-600 font-medium mt-1">Overstaying - extra charges may apply</p>
                      ) : (
                        <p className="text-xs text-slate-500 mt-1">
                          Ends at {new Date(b.plannedEndTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </p>
                      )}
                    </div>
                  )}

                  {/* Exit OTP Section */}
                  <div className="bg-blue-50/60 rounded-xl p-4 border border-blue-200/80">
                    <p className="text-xs font-semibold uppercase tracking-wider text-blue-800 mb-2">Exit OTP</p>
                    {b.exitOTP ? (
                      <div>
                        <p className="text-3xl font-mono font-bold text-blue-700 text-center tracking-[0.35em] mb-1.5">
                          {b.exitOTP}
                        </p>
                        <p className="text-xs text-slate-600 text-center">
                          Share this OTP with the owner to exit
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <button
                          onClick={() => generateExitOTP(b.id)}
                          className="w-full py-2.5 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors font-semibold text-sm shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                        >
                          Generate Exit OTP
                        </button>
                        <p className="text-xs text-slate-500 text-center">
                          Generate OTP when ready to leave
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              )
            })}
          </div>

          {/* Right Column: Route Map */}
          {slot?.coordinates && (
            <div className="flex-1 bg-slate-50/80 rounded-xl p-4 border border-slate-200/90">
              <h5 className="text-sm font-semibold text-slate-800 mb-3 flex items-center gap-2">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
                </svg>
                Route to Parking
              </h5>
              <RouteMap
                destination={slot.coordinates}
                driverLocation={driverLocation}
                onRecenter={handleRefreshLocation}
              />
            </div>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-cover bg-center bg-no-repeat relative" style={{ backgroundImage: "url('/images/bg.png')" }}>
      <div className="absolute inset-0 bg-gradient-to-br from-blue-950/10 via-sky-900/5 to-indigo-950/15 pointer-events-none" />
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 relative z-10">
        {selectedTab ? (
          <div>
            <button
              onClick={() => setSearchParams({})}
              className="mb-5 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-medium bg-white/90 text-slate-700 border border-slate-200 hover:bg-white hover:border-slate-300 transition-all shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
              </svg>
              Back
            </button>

            {locationError && (
              <div className="mb-5 bg-amber-50 border border-amber-200 text-amber-800 px-4 py-3 rounded-xl text-xs sm:text-sm flex items-center gap-2 shadow-sm">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-amber-600 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
                <span>{locationError}</span>
              </div>
            )}

            {selectedTab.kind === 'confirmed'
              ? renderConfirmedBookingCard(selectedTab.slotId, selectedTab.group)
              : renderSessionBookingCard(selectedTab.slotId, selectedTab.group)}
          </div>
        ) : (
          <>
            <button
              onClick={() => navigate('/driver')}
              className="mb-5 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-medium bg-white/90 text-slate-700 border border-slate-200 hover:bg-white hover:border-slate-300 transition-all shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
              </svg>
              Back
            </button>

            <div className="mb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                  My Bookings
                </h2>
                <p className="text-slate-700 font-medium text-sm mt-1">
                  Your active bookings, live routes, and OTPs
                </p>
              </div>
              <button
                onClick={() => navigate('/booking-history')}
                className="self-start sm:self-auto px-4 py-2.5 rounded-xl text-sm font-semibold bg-white/95 border border-slate-200 text-slate-700 hover:border-blue-300 hover:text-blue-700 transition-all shadow-sm inline-flex items-center gap-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                Booking History
              </button>
            </div>

            {locationError && (
              <div className="mb-5 bg-amber-50 border border-amber-200 text-amber-800 px-4 py-3 rounded-xl text-xs sm:text-sm flex items-center gap-2 shadow-sm">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-amber-600 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
                <span>{locationError}</span>
              </div>
            )}

            {bookingTabs.length === 0 ? (
              <div className="bg-white/95 backdrop-blur-sm rounded-2xl border border-slate-200/90 text-center py-14 px-6 shadow-sm">
                <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                  </svg>
                </div>
                <p className="text-sm font-medium text-slate-700">
                  No active bookings. Book a parking slot to see it here.
                </p>
              </div>
            ) : (
              <div>
                <div className="flex items-center gap-2.5 mb-4">
                  <h3 className="text-base font-semibold text-slate-800">
                    Current Bookings
                  </h3>
                  <span className="text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200/80 px-2.5 py-0.5 rounded-full">
                    {activeSlotTotal} slot{activeSlotTotal === 1 ? '' : 's'}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {bookingTabs.map((tab) => {
                    const first = tab.group[0]
                    const owner = ownerDetails[first?.ownerId]
                    const isOverstaying = tab.group.some((b) => b.status === BookingStatus.OVERSTAYING)
                    const isConfirmed = tab.kind === 'confirmed'
                    return (
                      <button
                        key={tab.key}
                        onClick={() => setSearchParams({ b: tab.key })}
                        className={`group bg-white/95 backdrop-blur-sm rounded-2xl border border-slate-200/90 p-5 min-h-[175px] flex flex-col items-start gap-2.5 text-left shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 focus:outline-none focus-visible:ring-2 ${
                          isOverstaying ? 'hover:border-red-300 focus-visible:ring-red-500' : 'hover:border-emerald-300 focus-visible:ring-emerald-500'
                        }`}
                      >
                        <div className="flex items-center justify-between w-full">
                          <span className={`w-2.5 h-2.5 rounded-full ring-4 ${isConfirmed ? 'bg-emerald-500 ring-emerald-50' : isOverstaying ? 'bg-red-500 ring-red-50' : 'bg-emerald-500 ring-emerald-50'}`} />
                          <span className={`text-[11px] px-2.5 py-0.5 rounded-full font-semibold ${
                            isConfirmed
                              ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                              : isOverstaying
                                ? 'bg-red-50 text-red-700 ring-1 ring-red-200'
                                : 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                          }`}>
                            {isConfirmed ? BookingStatus.CONFIRMED : isOverstaying ? BookingStatus.OVERSTAYING : BookingStatus.ACTIVE}
                          </span>
                        </div>
                        <div className="w-full">
                          <p className="font-semibold text-slate-900 text-base truncate">{owner?.name || 'Owner'}</p>
                          <p className="text-xs text-slate-500 mt-0.5">{owner?.phoneNumber || 'No phone'}</p>
                          <div className="inline-flex items-center gap-1 text-xs font-medium text-amber-700 mt-1.5 bg-amber-50 border border-amber-200/80 px-2 py-0.5 rounded-md">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3 text-amber-500" viewBox="0 0 20 20" fill="currentColor">
                              <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                            </svg>
                            <span>{getOwnerAverageRating(first?.ownerId)}</span>
                          </div>
                        </div>
                        <div className="mt-auto pt-3 border-t border-slate-100 w-full">
                          <p className="text-xs font-semibold text-slate-800 truncate">{getSlotName(tab.slotId)}</p>
                          <p className={`text-xs text-slate-500 mt-0.5 inline-flex items-center gap-1 transition-colors ${isOverstaying ? 'group-hover:text-red-700' : 'group-hover:text-emerald-700'}`}>
                            <span>{groupSlotCount(tab.group)} slot{groupSlotCount(tab.group) === 1 ? '' : 's'} · Tap to view</span>
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                            </svg>
                          </p>
                        </div>
                      </button>
                    )
                  })}
                </div>
              </div>
            )}
          </>
        )}

        {/* Invoice Screen Modal */}
        {completedBooking && invoiceBreakdown && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <InvoiceScreen
              booking={completedBooking}
              breakdown={invoiceBreakdown}
              onClose={handleCloseInvoice}
              onContinue={handleContinueToRating}
              userType="driver"
            />
          </div>
        )}

        {/* Rating Form Modal */}
        {showRatingModal && ratingBooking && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <RatingForm
              booking={ratingBooking}
              userType="driver"
              onSubmit={handleSubmitRating}
              onClose={handleCloseRating}
            />
          </div>
        )}

        {/* Cancel Confirmation Modal */}
        <CancelConfirmationModal
          isOpen={showCancelModal}
          onConfirm={handleConfirmCancelBooking}
          onClose={() => { setShowCancelModal(false); setCancelBookingId(null) }}
          userType="driver"
        />
      </div>
    </div>
  )
}

export default MyBookingsPage

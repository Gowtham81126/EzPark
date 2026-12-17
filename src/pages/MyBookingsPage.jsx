import { useState, useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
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
  const [selectedBookingTab, setSelectedBookingTab] = useState(null)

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
  const activeBookingTab =
    bookingTabs.find((t) => t.key === selectedBookingTab) || bookingTabs[0] || null
  const activeSlotTotal = [...confirmedBookings, ...sessionBookings].reduce(
    (sum, b) => sum + bookingSlotCount(b),
    0
  )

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

  const handleConfirmCancelBooking = () => {
    if (cancelBookingId) {
      const result = cancelBooking(cancelBookingId, 'driver_no_show')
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
      <div className="bg-green-50 border border-green-200 rounded-xl p-5">
        <div className="flex flex-col md:flex-row gap-4">
          {/* Left Column: Booking Info */}
          <div className="flex-1">
            <div className="flex items-start justify-between mb-3">
              <div>
                <h3 className="font-semibold text-green-800">{getSlotName(slotId)}</h3>
                <ParkingCategoryBadge category={getSlotCategory(slotId)} className="mt-2" />
              </div>
              <div className="flex items-center gap-2">
                {totalSlots > 1 && (
                  <span className="text-xs px-2 py-1 rounded-full font-medium bg-blue-100 text-blue-700">
                    ×{totalSlots} slots
                  </span>
                )}
                <span className="text-xs px-2 py-1 rounded-full font-medium bg-green-100 text-green-700">
                  {BookingStatus.CONFIRMED}
                </span>
              </div>
            </div>

            {/* Owner Details Card */}
            {ownerDetails[group[0]?.ownerId] && (
              <div className="bg-sky-50 border border-sky-200 rounded-lg p-4 mb-4">
                <h4 className="font-semibold text-sky-800 mb-3">Owner Details</h4>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <p className="text-sky-600">Name</p>
                    <p className="font-medium text-gray-800">{ownerDetails[group[0].ownerId].name || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-sky-600">Phone Number</p>
                    <p className="font-medium text-gray-800">{ownerDetails[group[0].ownerId].phoneNumber || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-sky-600">Rating</p>
                    <p className="font-medium text-gray-800">⭐ {getOwnerAverageRating(group[0].ownerId)}</p>
                  </div>
                </div>
              </div>
            )}

            {group.map((b, idx) => (
              <div
                key={b.id}
                className={idx > 0 ? 'border-t border-green-200 pt-4 mt-4' : ''}
              >
                {group.length > 1 && (
                  <p className="text-xs font-medium text-green-700 mb-2">
                    Booking {idx + 1} of {group.length}
                  </p>
                )}

                {/* Entry OTP Display - Driver shares this with owner */}
                <div className="bg-white rounded-lg p-3 mb-3 border border-gray-200">
                  <p className="text-sm text-gray-600 mb-2">Your Entry OTP (share with owner):</p>
                  <p className="text-3xl font-mono font-bold text-green-600 text-center tracking-wider">
                    {b.entryOTP}
                  </p>
                  <p className="text-xs text-gray-500 mt-2 text-center">
                    Show this OTP to the parking owner to enter
                  </p>
                  {bookingSlotCount(b) > 1 && (
                    <p className="text-xs text-green-600 mt-2 text-center font-medium">
                      ×{bookingSlotCount(b)} slots — this one OTP covers all of them
                    </p>
                  )}
                </div>

                <p className="text-xs text-green-600 mb-3">
                  Confirmed {new Date(b.confirmedAt).toLocaleTimeString()}
                </p>

                {/* Cancel Button */}
                <button
                  onClick={() => handleOpenCancelModal(b.id)}
                  className="w-full py-2 rounded-lg text-sm font-medium bg-red-600 text-white hover:bg-red-700 transition-colors"
                >
                  Cancel Booking
                </button>
              </div>
            ))}
          </div>

          {/* Right Column: Route Map */}
          {slot?.coordinates && (
            <div className="flex-1 bg-white rounded-lg p-4 border border-gray-200">
              <h5 className="font-semibold text-gray-800 mb-3">Route to Parking</h5>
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
      <div className={`rounded-xl p-5 border ${
        hasOverstay ? 'bg-red-50 border-red-200' : 'bg-emerald-50 border-emerald-200'
      }`}>
        <div className="flex flex-col md:flex-row gap-4">
          {/* Left Column: Booking Info */}
          <div className="flex-1">
            <div className="flex items-start justify-between mb-3">
              <div>
                <h3 className={`font-semibold ${hasOverstay ? 'text-red-800' : 'text-emerald-800'}`}>
                  {getSlotName(slotId)}
                </h3>
                <ParkingCategoryBadge category={getSlotCategory(slotId)} className="mt-2" />
              </div>
              <div className="flex items-center gap-2">
                {totalSlots > 1 && (
                  <span className="text-xs px-2 py-1 rounded-full font-medium bg-blue-100 text-blue-700">
                    ×{totalSlots} slots
                  </span>
                )}
                {hasOverstay ? (
                  <span className="text-xs px-2 py-1 rounded-full font-medium bg-red-100 text-red-700">
                    {BookingStatus.OVERSTAYING}
                  </span>
                ) : (
                  <span className="text-xs px-2 py-1 rounded-full font-medium bg-emerald-100 text-emerald-700">
                    {BookingStatus.ACTIVE}
                  </span>
                )}
              </div>
            </div>

            {/* Owner Details Card */}
            {ownerDetails[group[0]?.ownerId] && (
              <div className={`${hasOverstay ? 'bg-red-50 border-red-200' : 'bg-sky-50 border-sky-200'} border rounded-lg p-4 mb-4`}>
                <h4 className={`font-semibold mb-3 ${hasOverstay ? 'text-red-800' : 'text-sky-800'}`}>Owner Details</h4>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <p className={hasOverstay ? 'text-red-600' : 'text-sky-600'}>Name</p>
                    <p className="font-medium text-gray-800">{ownerDetails[group[0].ownerId].name || 'N/A'}</p>
                  </div>
                  <div>
                    <p className={hasOverstay ? 'text-red-600' : 'text-sky-600'}>Phone Number</p>
                    <p className="font-medium text-gray-800">{ownerDetails[group[0].ownerId].phoneNumber || 'N/A'}</p>
                  </div>
                  <div>
                    <p className={hasOverstay ? 'text-red-600' : 'text-sky-600'}>Rating</p>
                    <p className="font-medium text-gray-800">⭐ {getOwnerAverageRating(group[0].ownerId)}</p>
                  </div>
                </div>
              </div>
            )}

            {group.map((b, idx) => {
              const isOverstaying = b.status === BookingStatus.OVERSTAYING
              return (
                <div
                  key={b.id}
                  className={idx > 0 ? 'border-t border-gray-300/50 pt-4 mt-4' : ''}
                >
                  {group.length > 1 && (
                    <p className="text-xs font-medium text-gray-600 mb-2">
                      Booking {idx + 1} of {group.length}
                    </p>
                  )}

                  <div className="flex items-start justify-between mb-3">
                    <p className={`text-xs ${isOverstaying ? 'text-red-600' : 'text-emerald-600'}`}>
                      Started {new Date(b.startTime).toLocaleTimeString()}
                      {bookingSlotCount(b) > 1 && ` · ×${bookingSlotCount(b)} slots`}
                    </p>
                    <span className={`text-xs px-2 py-1 rounded-full font-medium ${
                      isOverstaying ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-700'
                    }`}>
                      {b.status.replace(/_/g, ' ')}
                    </span>
                  </div>

                  {/* Parking Timer */}
                  {b.plannedEndTime && (
                    <div className="bg-white rounded-lg p-3 mb-3 border border-gray-200">
                      <p className="text-sm text-gray-600 mb-1">Parking Timer:</p>
                      <p className="text-2xl font-bold text-gray-800">
                        {formatParkingTime(parkingTimers[b.id] || 0)}
                      </p>
                      {isOverstaying ? (
                        <p className="text-xs text-red-600 mt-1">Overstaying - extra charges may apply</p>
                      ) : (
                        <p className="text-xs text-gray-400 mt-1">
                          Ends at {new Date(b.plannedEndTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </p>
                      )}
                    </div>
                  )}

                  {/* Exit OTP Section */}
                  <div className="bg-white rounded-lg p-3 mb-3 border border-blue-200">
                    <p className="text-sm text-gray-600 mb-2">Exit OTP:</p>
                    {b.exitOTP ? (
                      <div>
                        <p className="text-3xl font-mono font-bold text-blue-600 text-center tracking-wider mb-2">
                          {b.exitOTP}
                        </p>
                        <p className="text-xs text-gray-500 text-center">
                          Share this OTP with the owner to exit
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <button
                          onClick={() => generateExitOTP(b.id)}
                          className="w-full py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium text-sm"
                        >
                          Generate Exit OTP
                        </button>
                        <p className="text-xs text-gray-500 text-center">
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
            <div className="flex-1 bg-white rounded-lg p-4 border border-gray-200">
              <h5 className="font-semibold text-gray-800 mb-3">Route to Parking</h5>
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
      <div className="absolute inset-0 bg-white/30 pointer-events-none"></div>
      <div className="max-w-6xl mx-auto px-4 py-6 relative z-10">
        <button
          onClick={() => navigate('/driver')}
          className="mb-3 px-4 py-2 rounded-lg text-sm font-medium bg-blue-600 text-white hover:bg-blue-700 transition-colors shadow-sm"
        >
          ← Back
        </button>
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-gray-800">
              My Bookings
            </h2>
            <p className="text-gray-500 text-sm mt-1">
              Your active and past parking bookings
            </p>
          </div>
          <button
            onClick={() => navigate('/booking-history')}
            className="px-4 py-2 rounded-lg text-sm font-medium bg-white border border-gray-300 text-gray-600 hover:border-blue-400 hover:text-blue-600 transition-colors shadow-sm"
          >
            📋 Booking History
          </button>
        </div>

        {locationError && (
          <div className="mb-4 bg-amber-50 border border-amber-200 text-amber-700 px-4 py-2 rounded-lg text-sm">
            {locationError}
          </div>
        )}

        {/* ── My Bookings (Confirmed/Active/Overstaying) ─────────────── */}
        {bookingTabs.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            No active bookings. Book a parking slot to see it here.
          </div>
        ) : (
          <div>
            <h3 className="text-lg font-semibold text-gray-700 mb-4">
              Current Bookings
              <span className="ml-2 text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">
                {activeSlotTotal} slot{activeSlotTotal === 1 ? '' : 's'}
              </span>
            </h3>

            {/* Location Tabs */}
            <div className="flex gap-2 overflow-x-auto pb-2 mb-4">
              {bookingTabs.map((tab) => {
                const isActive = activeBookingTab?.key === tab.key
                const isOverstaying = tab.group.some((b) => b.status === BookingStatus.OVERSTAYING)
                const dotColor = tab.kind === 'confirmed'
                  ? 'bg-green-500'
                  : isOverstaying ? 'bg-red-500' : 'bg-emerald-500'
                return (
                  <button
                    key={tab.key}
                    onClick={() => setSelectedBookingTab(tab.key)}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap border transition-colors ${
                      isActive
                        ? 'bg-blue-600 text-white border-blue-600 shadow-md'
                        : 'bg-white text-gray-600 border-gray-300 hover:border-blue-400 hover:text-blue-600'
                    }`}
                  >
                    <span className={`w-2 h-2 rounded-full ${dotColor}`} />
                    {getSlotName(tab.slotId)}
                    {groupSlotCount(tab.group) > 1 && (
                      <span className={`text-xs px-1.5 py-0.5 rounded-full font-medium ${
                        isActive ? 'bg-white/20 text-white' : 'bg-blue-100 text-blue-700'
                      }`}>
                        ×{groupSlotCount(tab.group)}
                      </span>
                    )}
                  </button>
                )
              })}
            </div>

            {activeBookingTab?.kind === 'confirmed'
              ? renderConfirmedBookingCard(activeBookingTab.slotId, activeBookingTab.group)
              : activeBookingTab && renderSessionBookingCard(activeBookingTab.slotId, activeBookingTab.group)}
          </div>
        )}

        {/* Invoice Screen Modal */}
        {completedBooking && invoiceBreakdown && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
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
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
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

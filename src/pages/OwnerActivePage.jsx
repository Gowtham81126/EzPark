import { useState, useEffect, useMemo } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useStore, BookingStatus } from '../store/useStore'
import InvoiceScreen from '../components/InvoiceScreen'
import RatingForm from '../components/RatingForm'
import { userDatabase } from '../utils/userDatabase'
import ParkingCategoryBadge from '../components/ParkingCategoryBadge'
import { getParkingCategory, resolveEffectiveHourlyRate } from '../utils/parkingCategories'
import { getOverstayData } from '../utils/overstayCalculator'
import { groupBookings, groupSlotCount } from '../utils/bookingGrouper'

const bookingGroupKey = (b) => `${b.slotId}:${b.driverId}`

function OwnerActivePage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const selectedKey = searchParams.get('b')
  const currentUser = useStore((s) => s.currentUser)
  const parkingSlots = useStore((s) => s.parkingSlots)
  const bookings = useStore((s) => s.bookings)
  const ownerVerifyExitOTP = useStore((s) => s.ownerVerifyExitOTP)
  const calculatePaymentBreakdown = useStore((s) => s.calculatePaymentBreakdown)
  const markInvoiceShownToOwner = useStore((s) => s.markInvoiceShownToOwner)
  const submitRating = useStore((s) => s.submitRating)
  const getDriverAverageRating = useStore((s) => s.getDriverAverageRating)
  const [driverDetails, setDriverDetails] = useState({})
  const [parkingTimers, setParkingTimers] = useState({})
  const [exitOTPInputs, setExitOTPInputs] = useState({})
  const [exitOTPErrors, setExitOTPErrors] = useState({})
  const [completedBooking, setCompletedBooking] = useState(null)
  const [invoiceBreakdown, setInvoiceBreakdown] = useState(null)
  const [showRatingModal, setShowRatingModal] = useState(false)
  const [ratingBooking, setRatingBooking] = useState(null)

  const ownerBookings = useMemo(() => (bookings || []).filter((b) => b.ownerId === currentUser?.id), [bookings, currentUser?.id])
  const activeBookings = useMemo(
    () => ownerBookings.filter((b) => [BookingStatus.ACTIVE, BookingStatus.OVERSTAYING].includes(b.status)),
    [ownerBookings]
  )
  const activeGroups = useMemo(() => groupBookings(activeBookings, bookingGroupKey), [activeBookings])

  const getSlotName = (slotId) => {
    const slot = parkingSlots.find((s) => s.id === slotId)
    return slot?.name || slotId
  }

  const getSlotCategory = (slotId) => {
    return getParkingCategory(parkingSlots.find((s) => s.id === slotId))
  }

  const getSlotHourlyRate = (slotId) => {
    const slot = parkingSlots.find((s) => s.id === slotId)
    return slot ? resolveEffectiveHourlyRate(slot) : 30
  }

  const currentTime = Date.now()

  const formatParkingTime = (ms) => {
    const totalSec = Math.floor(ms / 1000)
    const hours = Math.floor(totalSec / 3600)
    const minutes = Math.floor((totalSec % 3600) / 60)
    const seconds = totalSec % 60
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`
  }

  // Fetch driver details for active bookings
  useEffect(() => {
    const fetchDriverDetails = async () => {
      const details = {}
      for (const booking of activeBookings) {
        if (booking.driverId && !details[booking.driverId]) {
          const driver = await userDatabase.getUserById(booking.driverId)
          details[booking.driverId] = driver
        }
      }
      setDriverDetails(details)
    }

    fetchDriverDetails()
  }, [activeBookings])

  // Live timers for active sessions
  useEffect(() => {
    if (activeBookings.length === 0) {
      setParkingTimers({})
      return
    }
    const interval = setInterval(() => {
      const newTimers = {}
      activeBookings.forEach((booking) => {
        if (booking.startTime) {
          newTimers[booking.id] = Date.now() - new Date(booking.startTime).getTime()
        }
      })
      setParkingTimers(newTimers)
    }, 1000)
    return () => clearInterval(interval)
  }, [activeBookings])

  // Monitor for completed bookings to show invoice
  useEffect(() => {
    const justCompletedBooking = ownerBookings.find(
      b => b.status === BookingStatus.COMPLETED && !b.invoiceShownToOwner
    )
    if (justCompletedBooking) {
      setCompletedBooking(justCompletedBooking)
      setInvoiceBreakdown(calculatePaymentBreakdown(justCompletedBooking.id))
      markInvoiceShownToOwner(justCompletedBooking.id)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ownerBookings])

  const getRemainingTime = (booking) => {
    if (!booking || !booking.plannedEndTime) return null
    const remaining = new Date(booking.plannedEndTime).getTime() - Date.now()
    return Math.max(0, remaining)
  }

  const formatRemainingTime = (ms) => {
    if (ms <= 0) return '0m'
    const totalMin = Math.floor(ms / (60 * 1000))
    const hours = Math.floor(totalMin / 60)
    const minutes = totalMin % 60
    if (hours > 0) {
      return `${hours}h ${minutes}m`
    }
    return `${minutes}m`
  }

  const handleVerifyExitOTP = (bookingId) => {
    const otpInput = exitOTPInputs[bookingId]
    if (!otpInput) {
      setExitOTPErrors(prev => ({ ...prev, [bookingId]: 'Please enter the exit OTP' }))
      return
    }

    const result = ownerVerifyExitOTP(bookingId, otpInput)
    if (result.success) {
      setExitOTPInputs(prev => ({ ...prev, [bookingId]: '' }))
      setExitOTPErrors(prev => ({ ...prev, [bookingId]: '' }))
    } else {
      if (result.error === 'INVALID_OTP') {
        setExitOTPErrors(prev => ({ ...prev, [bookingId]: 'Invalid exit OTP. Please try again.' }))
      } else {
        setExitOTPErrors(prev => ({ ...prev, [bookingId]: 'Something went wrong. Please try again.' }))
      }
    }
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

  const handleCloseRating = () => {
    setShowRatingModal(false)
    setRatingBooking(null)
  }

  const handleSubmitRating = (ratings) => {
    if (ratingBooking) {
      submitRating(ratingBooking.id, 'owner', ratings)
      handleCloseRating()
    }
  }

  const renderActiveSessionCard = (group) => {
    const first = group[0]
    const driver = driverDetails[first.driverId]
    const slotId = first.slotId
    const hasOverstaying = group.some((b) => b.status === BookingStatus.OVERSTAYING)
    const theme = hasOverstaying
      ? { box: 'bg-red-50 border-red-200', head: 'text-red-800', line: 'border-red-200', time: 'text-red-600' }
      : { box: 'bg-emerald-50 border-emerald-200', head: 'text-emerald-800', line: 'border-emerald-200', time: 'text-emerald-600' }
    return (
      <div className={`${theme.box} border rounded-xl p-5`}>
        <div className="flex-1">
          {/* Driver Details Card */}
          {driver && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
              <h4 className="font-semibold text-blue-800 mb-3">Driver Details</h4>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <p className="text-blue-600">Name</p>
                  <p className="font-medium text-gray-800">{driver.name || 'N/A'}</p>
                </div>
                <div>
                  <p className="text-blue-600">Phone Number</p>
                  <p className="font-medium text-gray-800">{driver.phoneNumber || 'N/A'}</p>
                </div>
                <div>
                  <p className="text-blue-600">Rating</p>
                  <p className="font-medium text-gray-800">⭐ {getDriverAverageRating(first.driverId)}</p>
                </div>
              </div>
            </div>
          )}

          <div className="flex items-start justify-between mb-3">
            <div>
              <h3 className={`font-semibold ${theme.head}`}>{getSlotName(slotId)}</h3>
              <ParkingCategoryBadge category={getSlotCategory(slotId)} className="mt-2" />
            </div>
            {groupSlotCount(group) > 1 && (
              <span className="text-xs px-2 py-1 rounded-full font-medium bg-blue-100 text-blue-700">
                ×{groupSlotCount(group)} slots
              </span>
            )}
            <span className={`text-xs px-2 py-1 rounded-full font-medium ${hasOverstaying ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-700'}`}>
              {hasOverstaying ? BookingStatus.OVERSTAYING : BookingStatus.ACTIVE}
            </span>
          </div>

          {group.map((b, idx) => {
            const isOverstaying = b.status === BookingStatus.OVERSTAYING
            const overstayInfo = isOverstaying ? getOverstayData(b, currentTime, getSlotHourlyRate(b.slotId)) : null
            return (
              <div
                key={b.id}
                className={idx > 0 ? `border-t ${theme.line} pt-4 mt-4` : ''}
              >
                <div className="flex items-center justify-between mb-2">
                  <p className={`text-xs ${theme.time}`}>
                    {group.length > 1 ? `Booking ${idx + 1} of ${group.length} · ` : ''}Started{' '}
                    {new Date(b.startTime).toLocaleTimeString()}
                  </p>
                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${isOverstaying ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-700'}`}>
                    {b.status}
                  </span>
                </div>

                {isOverstaying ? (
                  <>
                    {/* Grace Period or Extra Time Display */}
                    <div className="bg-white rounded-lg p-3 mb-3 border border-red-200">
                      {overstayInfo.isInGrace ? (
                        <>
                          <p className="text-sm text-gray-600 mb-1">Grace Period Remaining:</p>
                          <p className="text-2xl font-bold text-red-600">
                            {formatParkingTime(Math.max(0, overstayInfo.graceRemaining))}
                          </p>
                          <p className="text-xs text-red-600 mt-1">No extra charges yet</p>
                        </>
                      ) : (
                        <>
                          <p className="text-sm text-gray-600 mb-1">Overstay Time:</p>
                          <p className="text-2xl font-bold text-red-600">
                            +{formatParkingTime(overstayInfo.overstayMs)}
                          </p>
                          <p className="text-xs text-red-600 mt-1">Extra charges apply</p>
                        </>
                      )}
                    </div>

                    {/* Extra Charges Display */}
                    {!overstayInfo.isInGrace && (
                      <div className="bg-red-100 border border-red-300 rounded-lg p-3 mb-3">
                        <div className="flex justify-between items-center">
                          <div>
                            <p className="text-xs text-red-700 font-medium">Extra Charges</p>
                            <p className="text-xs text-red-600">(₹{(overstayInfo.rates?.overtime_rate_per_min ?? 0).toFixed(2)}/min after grace)</p>
                          </div>
                          <p className="text-xl font-bold text-red-800">₹{overstayInfo.extraCharges.toFixed(2)}</p>
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  /* Parking Timer - Real-time countdown */
                  b.plannedEndTime && (
                    <div className="bg-white rounded-lg p-3 mb-3 border border-emerald-200">
                      <p className="text-sm text-gray-600 mb-1">Parking Ends In:</p>
                      <p className="text-2xl font-bold text-emerald-600">
                        {formatRemainingTime(getRemainingTime(b))}
                      </p>
                      <p className="text-xs text-gray-400 mt-1">
                        Expected end: {new Date(b.plannedEndTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                  )
                )}

                {/* Exit OTP Input - Owner enters driver's exit OTP */}
                <div className={`bg-white rounded-lg p-3 mb-3 border ${isOverstaying ? 'border-red-200' : 'border-blue-200'}`}>
                  <p className="text-sm text-gray-600 mb-2">Enter exit OTP from driver:</p>
                  {b.exitOTP ? (
                    <div className="space-y-3">
                      <input
                        type="text"
                        placeholder="Enter exit OTP"
                        value={exitOTPInputs[b.id] || ''}
                        onChange={(e) => {
                          setExitOTPInputs(prev => ({ ...prev, [b.id]: e.target.value }))
                          setExitOTPErrors(prev => ({ ...prev, [b.id]: '' }))
                        }}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        maxLength={4}
                      />
                      {exitOTPErrors[b.id] && (
                        <p className="text-sm text-red-600">{exitOTPErrors[b.id]}</p>
                      )}
                      <button
                        onClick={() => handleVerifyExitOTP(b.id)}
                        className="w-full py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
                      >
                        Verify Exit OTP
                      </button>
                    </div>
                  ) : (
                    <p className="text-xs text-gray-500 italic">Waiting for driver to generate exit OTP...</p>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    )
  }

  // Detail page: full-page view of one active session group
  if (selectedKey) {
    const entry = activeGroups.find(([k]) => k === selectedKey)
    if (entry) {
      return (
        <div className="min-h-screen bg-cover bg-center bg-no-repeat relative" style={{ backgroundImage: "url('/images/bg.png')" }}>
          <div className="absolute inset-0 bg-white/30 pointer-events-none"></div>
          <div className="max-w-6xl mx-auto px-4 py-6 relative z-10">
            <button
              onClick={() => navigate('/owner-active')}
              className="mb-4 px-4 py-2 rounded-lg text-sm font-medium bg-blue-600 text-white hover:bg-blue-700 transition-colors shadow-sm"
            >
              ← Back
            </button>
            {renderActiveSessionCard(entry[1])}
          </div>
        </div>
      )
    }
  }

  return (
    <div className="min-h-screen bg-cover bg-center bg-no-repeat relative" style={{ backgroundImage: "url('/images/bg.png')" }}>
      <div className="absolute inset-0 bg-white/30 pointer-events-none"></div>
      <div className="max-w-6xl mx-auto px-4 py-6 relative z-10">
        <button
          onClick={() => navigate('/owner')}
          className="mb-3 px-4 py-2 rounded-lg text-sm font-medium bg-blue-600 text-white hover:bg-blue-700 transition-colors shadow-sm"
        >
          ← Back
        </button>
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-gray-800">Active Parking Sessions</h2>
          <p className="text-gray-500 text-sm mt-1">Drivers currently parked at your locations</p>
        </div>

        {activeGroups.length === 0 ? (
          <p className="text-sm text-gray-400 text-center py-6">No active parking sessions.</p>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {activeGroups.map(([key, group]) => {
              const first = group[0]
              const driver = driverDetails[first.driverId]
              const slotCount = groupSlotCount(group)
              const hasOverstaying = group.some((b) => b.status === BookingStatus.OVERSTAYING)
              return (
                <button
                  key={key}
                  onClick={() => setSearchParams({ b: key })}
                  className={`bg-white rounded-xl border border-gray-200 p-4 min-h-[160px] flex flex-col items-start gap-2 text-left hover:shadow-md transition-all ${hasOverstaying ? 'hover:border-red-300' : 'hover:border-emerald-300'}`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span className={`w-2.5 h-2.5 rounded-full ${hasOverstaying ? 'bg-red-500' : 'bg-emerald-500'}`} />
                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${hasOverstaying ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-700'}`}>
                      {hasOverstaying ? BookingStatus.OVERSTAYING : BookingStatus.ACTIVE}
                    </span>
                  </div>
                  <div>
                    <p className="font-semibold text-gray-800 text-sm">{driver?.name || 'Driver'}</p>
                    <p className="text-xs text-gray-500 mt-0.5">{driver?.phoneNumber || 'No phone'}</p>
                    <p className="text-[11px] text-amber-500 mt-0.5">⭐ {getDriverAverageRating(first.driverId)}</p>
                  </div>
                  <div className="mt-auto w-full">
                    <p className="text-xs font-medium text-gray-700 truncate">{getSlotName(first.slotId)}</p>
                    <p className="text-[11px] text-gray-400 mt-0.5">
                      {slotCount} slot{slotCount === 1 ? '' : 's'} · Tap for exit OTP →
                    </p>
                  </div>
                </button>
              )
            })}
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
              userType="owner"
            />
          </div>
        )}

        {/* Rating Form Modal */}
        {showRatingModal && ratingBooking && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <RatingForm
              booking={ratingBooking}
              userType="owner"
              onSubmit={handleSubmitRating}
              onClose={handleCloseRating}
            />
          </div>
        )}
      </div>
    </div>
  )
}

export default OwnerActivePage

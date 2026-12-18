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

  const handleVerifyExitOTP = async (bookingId) => {
    const otpInput = exitOTPInputs[bookingId]
    if (!otpInput) {
      setExitOTPErrors(prev => ({ ...prev, [bookingId]: 'Please enter the exit OTP' }))
      return
    }

    const result = await ownerVerifyExitOTP(bookingId, otpInput)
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
      ? { box: 'border-l-red-500', head: 'text-slate-900', line: 'border-slate-200', time: 'text-red-600' }
      : { box: 'border-l-emerald-500', head: 'text-slate-900', line: 'border-slate-200', time: 'text-emerald-700' }

    return (
      <div className={`bg-white/95 backdrop-blur-sm border border-slate-200/90 border-l-4 ${theme.box} rounded-2xl p-5 sm:p-6 shadow-sm`}>
        <div className="flex-1">
          {/* Header */}
          <div className="flex flex-wrap items-start justify-between gap-3 pb-4 mb-5 border-b border-slate-100">
            <div>
              <h3 className={`font-bold text-lg ${theme.head}`}>{getSlotName(slotId)}</h3>
              <ParkingCategoryBadge category={getSlotCategory(slotId)} className="mt-2" />
            </div>
            <div className="flex items-center gap-2">
              {groupSlotCount(group) > 1 && (
                <span className="text-xs px-2.5 py-1 rounded-full font-semibold bg-blue-50 text-blue-700 ring-1 ring-blue-200">
                  ×{groupSlotCount(group)} slots
                </span>
              )}
              <span className={`text-xs px-3 py-1 rounded-full font-semibold ${hasOverstaying ? 'bg-red-50 text-red-700 ring-1 ring-red-200' : 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'}`}>
                {hasOverstaying ? BookingStatus.OVERSTAYING : BookingStatus.ACTIVE}
              </span>
            </div>
          </div>

          {/* Driver Details Card */}
          {driver && (
            <div className="bg-blue-50/70 border border-blue-200/80 rounded-xl p-4 mb-5">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-blue-800 mb-3">Driver Details</h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
                <div>
                  <p className="text-xs text-blue-600">Name</p>
                  <p className="font-semibold text-slate-900 mt-0.5">{driver.name || 'N/A'}</p>
                </div>
                <div>
                  <p className="text-xs text-blue-600">Phone Number</p>
                  <p className="font-semibold text-slate-900 mt-0.5">{driver.phoneNumber || 'N/A'}</p>
                </div>
                <div>
                  <p className="text-xs text-blue-600">Rating</p>
                  <p className="font-semibold text-slate-900 mt-0.5 inline-flex items-center gap-1">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-amber-400" viewBox="0 0 20 20" fill="currentColor">
                      <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                    </svg>
                    {getDriverAverageRating(first.driverId)}
                  </p>
                </div>
              </div>
            </div>
          )}

          {group.map((b, idx) => {
            const isOverstaying = b.status === BookingStatus.OVERSTAYING
            const overstayInfo = isOverstaying ? getOverstayData(b, currentTime, getSlotHourlyRate(b.slotId)) : null
            return (
              <div
                key={b.id}
                className={idx > 0 ? `border-t ${theme.line} pt-5 mt-5` : ''}
              >
                <div className="flex items-center justify-between mb-3">
                  <p className={`text-xs font-medium ${theme.time}`}>
                    {group.length > 1 ? `Booking ${idx + 1} of ${group.length} · ` : ''}Started{' '}
                    {new Date(b.startTime).toLocaleTimeString()}
                  </p>
                  <span className={`text-[11px] px-2.5 py-0.5 rounded-full font-semibold ${isOverstaying ? 'bg-red-50 text-red-700 ring-1 ring-red-200' : 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'}`}>
                    {b.status}
                  </span>
                </div>

                {isOverstaying ? (
                  <>
                    {/* Grace Period or Extra Time Display */}
                    <div className="bg-red-50/70 rounded-xl p-4 mb-3 border border-red-200">
                      {overstayInfo.isInGrace ? (
                        <>
                          <p className="text-xs font-semibold uppercase tracking-wider text-red-700 mb-1">Grace Period Remaining</p>
                          <p className="text-3xl font-bold text-red-600 font-mono tabular-nums">
                            {formatParkingTime(Math.max(0, overstayInfo.graceRemaining))}
                          </p>
                          <p className="text-xs text-red-600 mt-1">No extra charges yet</p>
                        </>
                      ) : (
                        <>
                          <p className="text-xs font-semibold uppercase tracking-wider text-red-700 mb-1">Overstay Time</p>
                          <p className="text-3xl font-bold text-red-600 font-mono tabular-nums">
                            +{formatParkingTime(overstayInfo.overstayMs)}
                          </p>
                          <p className="text-xs text-red-600 mt-1">Extra charges apply</p>
                        </>
                      )}
                    </div>

                    {/* Extra Charges Display */}
                    {!overstayInfo.isInGrace && (
                      <div className="bg-red-100/80 border border-red-300 rounded-xl p-4 mb-3">
                        <div className="flex justify-between items-center gap-3">
                          <div>
                            <p className="text-xs text-red-800 font-semibold">Extra Charges</p>
                            <p className="text-xs text-red-700">(₹{(overstayInfo.rates?.overtime_rate_per_min ?? 0).toFixed(2)}/min after grace)</p>
                          </div>
                          <p className="text-2xl font-bold text-red-900 tabular-nums">₹{overstayInfo.extraCharges.toFixed(2)}</p>
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  /* Parking Timer - Real-time countdown */
                  b.plannedEndTime && (
                    <div className="bg-emerald-50/60 rounded-xl p-4 mb-3 border border-emerald-200/80">
                      <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700 mb-1">Parking Ends In</p>
                      <p className="text-3xl font-bold text-emerald-700 font-mono tabular-nums">
                        {formatRemainingTime(getRemainingTime(b))}
                      </p>
                      <p className="text-xs text-slate-500 mt-1">
                        Expected end: {new Date(b.plannedEndTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                  )
                )}

                {/* Exit OTP Input - Owner enters driver's exit OTP */}
                <div className={`bg-slate-50 rounded-xl p-4 border ${isOverstaying ? 'border-red-200' : 'border-slate-200/90'}`}>
                  <p className="text-sm font-medium text-slate-700 mb-2.5">Enter exit OTP from driver</p>
                  {b.exitOTP ? (
                    <div className="space-y-3">
                      <input
                        type="text"
                        placeholder="••••"
                        value={exitOTPInputs[b.id] || ''}
                        onChange={(e) => {
                          setExitOTPInputs(prev => ({ ...prev, [b.id]: e.target.value }))
                          setExitOTPErrors(prev => ({ ...prev, [b.id]: '' }))
                        }}
                        className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-xl text-center text-lg font-mono font-bold tracking-[0.4em] text-slate-900 placeholder:text-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        maxLength={4}
                      />
                      {exitOTPErrors[b.id] && (
                        <p className="text-xs sm:text-sm text-red-600 font-medium">{exitOTPErrors[b.id]}</p>
                      )}
                      <button
                        onClick={() => handleVerifyExitOTP(b.id)}
                        className="w-full py-2.5 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors font-semibold text-sm shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                      >
                        Verify Exit OTP
                      </button>
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500 italic">Waiting for driver to generate exit OTP...</p>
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
          <div className="absolute inset-0 bg-gradient-to-br from-blue-950/10 via-sky-900/5 to-indigo-950/15 pointer-events-none" />
          <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8 relative z-10">
            <button
              onClick={() => navigate('/owner-active')}
              className="mb-5 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-medium bg-white/90 text-slate-700 border border-slate-200 hover:bg-white hover:border-slate-300 transition-all shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
              </svg>
              Back
            </button>
            {renderActiveSessionCard(entry[1])}
          </div>
        </div>
      )
    }
  }

  return (
    <div className="min-h-screen bg-cover bg-center bg-no-repeat relative" style={{ backgroundImage: "url('/images/bg.png')" }}>
      <div className="absolute inset-0 bg-gradient-to-br from-blue-950/10 via-sky-900/5 to-indigo-950/15 pointer-events-none" />
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 relative z-10">
        <button
          onClick={() => navigate('/owner')}
          className="mb-5 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-medium bg-white/90 text-slate-700 border border-slate-200 hover:bg-white hover:border-slate-300 transition-all shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
          Back
        </button>

        <div className="mb-6">
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">Active Parking Sessions</h2>
          <p className="text-slate-700 font-medium text-sm mt-1">Drivers currently parked at your locations</p>
        </div>

        {activeGroups.length === 0 ? (
          <div className="bg-white/95 backdrop-blur-sm rounded-2xl border border-slate-200/90 text-center py-14 px-6 shadow-sm">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <p className="text-sm font-medium text-slate-700">No active parking sessions.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {activeGroups.map(([key, group]) => {
              const first = group[0]
              const driver = driverDetails[first.driverId]
              const slotCount = groupSlotCount(group)
              const hasOverstaying = group.some((b) => b.status === BookingStatus.OVERSTAYING)
              return (
                <button
                  key={key}
                  onClick={() => setSearchParams({ b: key })}
                  className={`group bg-white/95 backdrop-blur-sm rounded-2xl border border-slate-200/90 p-5 min-h-[175px] flex flex-col items-start gap-2.5 text-left shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 focus:outline-none focus-visible:ring-2 ${hasOverstaying ? 'hover:border-red-300 focus-visible:ring-red-500' : 'hover:border-emerald-300 focus-visible:ring-emerald-500'}`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span className={`w-2.5 h-2.5 rounded-full ring-4 ${hasOverstaying ? 'bg-red-500 ring-red-50' : 'bg-emerald-500 ring-emerald-50'}`} />
                    <span className={`text-[11px] px-2.5 py-0.5 rounded-full font-semibold ${hasOverstaying ? 'bg-red-50 text-red-700 ring-1 ring-red-200' : 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'}`}>
                      {hasOverstaying ? BookingStatus.OVERSTAYING : BookingStatus.ACTIVE}
                    </span>
                  </div>
                  <div className="w-full">
                    <p className="font-semibold text-slate-900 text-base truncate">{driver?.name || 'Driver'}</p>
                    <p className="text-xs text-slate-500 mt-0.5">{driver?.phoneNumber || 'No phone'}</p>
                    <div className="inline-flex items-center gap-1 text-xs font-medium text-amber-700 mt-1.5 bg-amber-50 border border-amber-200/80 px-2 py-0.5 rounded-md">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3 text-amber-500" viewBox="0 0 20 20" fill="currentColor">
                        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                      </svg>
                      <span>{getDriverAverageRating(first.driverId)}</span>
                    </div>
                  </div>
                  <div className="mt-auto pt-3 border-t border-slate-100 w-full">
                    <p className="text-xs font-semibold text-slate-800 truncate">{getSlotName(first.slotId)}</p>
                    <p className={`text-xs text-slate-500 mt-0.5 inline-flex items-center gap-1 transition-colors ${hasOverstaying ? 'group-hover:text-red-700' : 'group-hover:text-emerald-700'}`}>
                      <span>{slotCount} slot{slotCount === 1 ? '' : 's'} · Tap for exit OTP</span>
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                      </svg>
                    </p>
                  </div>
                </button>
              )
            })}
          </div>
        )}

        {/* Invoice Screen Modal */}
        {completedBooking && invoiceBreakdown && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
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
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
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

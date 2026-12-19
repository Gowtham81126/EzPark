import { useState, useEffect, useMemo } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useStore, BookingStatus } from '../store/useStore'
import RouteMap from '../components/RouteMap'
import CancelConfirmationModal from '../components/CancelConfirmationModal'
import BookingProgress from '../components/BookingProgress'
import ParkingCategoryBadge from '../components/ParkingCategoryBadge'
import { userDatabase } from '../utils/userDatabase'
import { getParkingCategory, resolveEffectiveHourlyRate } from '../utils/parkingCategories'
import { groupBookings, bookingSlotCount, groupSlotCount } from '../utils/bookingGrouper'
import { getOverstayData } from '../utils/overstayCalculator'
import { PAYMENT_LABELS, formatClock, formatDuration, formatTime, money, prettyVehicle } from '../utils/formatters'

function CopyOtpButton({ code }) {
  const [copied, setCopied] = useState(false)
  const copy = () => {
    navigator.clipboard?.writeText(code).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    })
  }
  return (
    <button
      type="button"
      onClick={copy}
      aria-label="Copy code"
      className="ml-2 inline-flex items-center gap-1 rounded-lg bg-white/80 px-2.5 py-1 text-xs font-semibold text-slate-700 border border-slate-200 hover:bg-white transition-colors"
    >
      {copied ? 'Copied' : 'Copy'}
    </button>
  )
}

function SessionBlock({ booking, slot, index, total, now }) {
  const generateExitOTP = useStore((s) => s.generateExitOTP)
  const extendBooking = useStore((s) => s.extendBooking)
  const calculatePaymentBreakdown = useStore((s) => s.calculatePaymentBreakdown)
  const [extendError, setExtendError] = useState(null)

  const start = new Date(booking.startTime ?? now).getTime()
  const plannedEnd = booking.plannedEndTime ? new Date(booking.plannedEndTime).getTime() : null
  const isOverstaying = booking.status === BookingStatus.OVERSTAYING
  const count = bookingSlotCount(booking)
  const overstay = isOverstaying
    ? getOverstayData(booking, now, slot ? resolveEffectiveHourlyRate(slot) : 30)
    : null
  const progress = plannedEnd ? Math.min(100, ((now - start) / Math.max(1, plannedEnd - start)) * 100) : 0
  const runningTotal = calculatePaymentBreakdown(booking.id)?.total ?? 0

  const handleExtend = async (minutes) => {
    setExtendError(null)
    const result = await extendBooking(booking.id, minutes)
    if (!result.success) setExtendError(result.message ?? 'Could not extend this session.')
  }

  return (
    <div className={index > 0 ? 'border-t border-slate-200 pt-5 mt-5 space-y-4' : 'space-y-4'}>
      <div className="flex items-center justify-between gap-2">
        <p className={`text-xs font-medium ${isOverstaying ? 'text-red-600' : 'text-emerald-700'}`}>
          {total > 1 ? `Booking ${index + 1} of ${total} · ` : ''}Started {formatTime(booking.startTime)}
          {count > 1 && ` · ×${count} slots`}
        </p>
        <span
          className={`text-[11px] px-2.5 py-0.5 rounded-full font-semibold ${
            isOverstaying ? 'bg-red-50 text-red-700 ring-1 ring-red-200' : 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
          }`}
        >
          {booking.status}
        </span>
      </div>

      <BookingProgress booking={booking} />

      {plannedEnd && (
        <div
          className={`rounded-2xl p-5 border text-center ${
            isOverstaying ? 'bg-red-50/70 border-red-200' : 'bg-slate-50 border-slate-200/90'
          }`}
        >
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Parking Timer</p>
          <p className={`mt-1 text-4xl font-bold font-mono tabular-nums ${isOverstaying ? 'text-red-600' : 'text-slate-900'}`}>
            {formatClock(now - start)}
          </p>
          <div className="mx-auto mt-3 h-1.5 max-w-xs overflow-hidden rounded-full bg-slate-200">
            <div
              className={`h-full rounded-full transition-all ${isOverstaying ? 'bg-red-600' : 'bg-blue-600'}`}
              style={{ width: `${progress}%` }}
            />
          </div>
          {isOverstaying && overstay ? (
            overstay.isInGrace ? (
              <p className="mt-3 text-sm font-semibold text-amber-700">
                Grace period: {formatClock(overstay.graceRemaining ?? 0)} left before extra charges
              </p>
            ) : (
              <p className="mt-3 text-sm font-semibold text-red-600">
                Overstaying by {formatClock(overstay.overstayMs)} · extra charges {money(overstay.extraCharges * count)}
              </p>
            )
          ) : (
            <p className="mt-3 text-xs sm:text-sm text-slate-600">
              Ends at {formatTime(booking.plannedEndTime)} · {formatDuration(Math.max(0, Math.ceil((plannedEnd - now) / 60000)))} left
            </p>
          )}
        </div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-xl border border-slate-200 bg-white p-3.5 text-sm">
        <div>
          <p className="text-xs text-slate-500">Booked for</p>
          <p className="font-semibold text-slate-900 mt-0.5">{formatDuration(booking.durationMinutes)}</p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Charge so far</p>
          <p className="font-semibold text-slate-900 mt-0.5 tabular-nums">{money(runningTotal)}</p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Payment</p>
          <p className="font-semibold text-slate-900 mt-0.5">{PAYMENT_LABELS[booking.paymentMethod ?? 'upi']}</p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Vehicle</p>
          <p className="font-semibold text-slate-900 mt-0.5 font-mono">
            {booking.vehicleNumber ? prettyVehicle(booking.vehicleNumber) : 'Not added'}
          </p>
        </div>
      </div>

      {booking.status === BookingStatus.ACTIVE && (
        <div>
          <p className="mb-2 text-sm font-semibold text-slate-800">Need more time?</p>
          <div className="flex flex-wrap gap-2">
            {[30, 60, 120].map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => handleExtend(m)}
                className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 hover:border-blue-400 transition-colors"
              >
                + {formatDuration(m)}
              </button>
            ))}
          </div>
          {extendError && <p role="alert" className="mt-2 text-xs font-medium text-red-600">{extendError}</p>}
        </div>
      )}

      {/* Exit OTP Section */}
      <div className="bg-blue-50/60 rounded-xl p-4 border border-blue-200/80 text-center">
        <p className="text-xs font-semibold uppercase tracking-wider text-blue-800 mb-2">Exit OTP</p>
        {booking.exitOTP ? (
          <div>
            <div className="flex items-center justify-center">
              <p className="text-3xl font-mono font-bold text-blue-700 tracking-[0.35em]">
                {booking.exitOTP}
              </p>
              <CopyOtpButton code={booking.exitOTP} />
            </div>
            <p className="text-xs text-slate-600 mt-2">
              Share this OTP with the owner to exit
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            <button
              onClick={() => generateExitOTP(booking.id)}
              className="w-full py-2.5 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors font-semibold text-sm shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              Generate Exit OTP
            </button>
            <p className="text-xs text-slate-500">
              Generate OTP when ready to leave
            </p>
          </div>
        )}
      </div>
    </div>
  )
}

function MyBookingsPage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const selectedKey = searchParams.get('b')
  const currentUser = useStore((s) => s.currentUser)
  const parkingSlots = useStore((s) => s.parkingSlots)
  const bookings = useStore((s) => s.bookings)
  const cancelBooking = useStore((s) => s.cancelBooking)
  const getOwnerAverageRating = useStore((s) => s.getOwnerAverageRating)
  const driverLocation = useStore((s) => s.driverLocation)

  const [now, setNow] = useState(() => Date.now())
  const [showCancelModal, setShowCancelModal] = useState(false)
  const [cancelBookingId, setCancelBookingId] = useState(null)
  const [locationError, setLocationError] = useState(null)
  const [ownerDetails, setOwnerDetails] = useState({})

  const myBookings = useMemo(() => (bookings || []).filter((b) => b.driverId === currentUser?.id), [bookings, currentUser?.id])

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [])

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

  const confirmedBookings = useMemo(
    () => myBookings.filter((b) => b.status === BookingStatus.CONFIRMED),
    [myBookings]
  )
  const sessionBookings = useMemo(
    () => myBookings.filter((b) => b.status === BookingStatus.ACTIVE || b.status === BookingStatus.OVERSTAYING),
    [myBookings]
  )
  const bookingTabs = useMemo(
    () => [
      ...groupBookings(sessionBookings, (b) => b.slotId).map(([slotId, group]) => ({ key: `session-${slotId}`, slotId, group, kind: 'session' })),
      ...groupBookings(confirmedBookings, (b) => b.slotId).map(([slotId, group]) => ({ key: `confirmed-${slotId}`, slotId, group, kind: 'confirmed' })),
    ],
    [sessionBookings, confirmedBookings]
  )
  const activeSlotTotal = [...confirmedBookings, ...sessionBookings].reduce(
    (sum, b) => sum + bookingSlotCount(b),
    0
  )
  const selectedTab = bookingTabs.find((t) => t.key === selectedKey) || null

  useEffect(() => {
    const fetchOwnerDetails = async () => {
      const bookingsToFetch = myBookings.filter(b =>
        [BookingStatus.CONFIRMED, BookingStatus.ACTIVE, BookingStatus.OVERSTAYING].includes(b.status)
      )
      const details = {}
      for (const booking of bookingsToFetch) {
        if (booking.ownerId && !details[booking.ownerId]) {
          details[booking.ownerId] = await userDatabase.getUserById(booking.ownerId)
        }
      }
      setOwnerDetails(details)
    }
    fetchOwnerDetails()
  }, [myBookings])

  const handleConfirmCancelBooking = async () => {
    if (cancelBookingId) {
      await cancelBooking(cancelBookingId, 'driver_no_show')
    }
    setShowCancelModal(false)
    setCancelBookingId(null)
  }

  const getSlotName = (slotId) => parkingSlots.find((s) => s.id === slotId)?.name || slotId
  const getSlotCategory = (slotId) => getParkingCategory(parkingSlots.find((s) => s.id === slotId))

  const renderOwnerCard = (ownerId, hasOverstay = false) => {
    const owner = ownerDetails[ownerId]
    if (!owner) return null
    return (
      <div className={`${hasOverstay ? 'bg-red-50/70 border-red-200/80' : 'bg-blue-50/70 border-blue-200/80'} border rounded-xl p-4 mb-5`}>
        <h4 className={`text-xs font-semibold uppercase tracking-wider mb-3 ${hasOverstay ? 'text-red-800' : 'text-blue-800'}`}>
          Owner Details
        </h4>
        <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 flex-1">
            <div>
              <p className={`text-xs ${hasOverstay ? 'text-red-600' : 'text-blue-600'}`}>Name</p>
              <p className="font-semibold text-slate-900 mt-0.5">{owner.name || 'N/A'}</p>
            </div>
            <div>
              <p className={`text-xs ${hasOverstay ? 'text-red-600' : 'text-blue-600'}`}>Phone Number</p>
              <p className="font-semibold text-slate-900 mt-0.5 tabular-nums">+91 {owner.phoneNumber || 'N/A'}</p>
            </div>
            <div>
              <p className={`text-xs ${hasOverstay ? 'text-red-600' : 'text-blue-600'}`}>Rating</p>
              <p className="font-semibold text-slate-900 mt-0.5 inline-flex items-center gap-1">
                <span className="text-amber-400">★</span>
                {Number(getOwnerAverageRating(ownerId)) > 0 ? getOwnerAverageRating(ownerId) : 'New'}
              </p>
            </div>
          </div>
          {owner.phoneNumber && (
            <a
              href={`tel:+91${owner.phoneNumber}`}
              aria-label={`Call ${owner.name}`}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-blue-200 bg-white text-blue-600 hover:bg-blue-50 transition-colors"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
              </svg>
            </a>
          )}
        </div>
      </div>
    )
  }

  const renderConfirmedBookingCard = (slotId, group) => {
    const slot = parkingSlots.find((s) => s.id === slotId)
    const totalSlots = groupSlotCount(group)
    return (
      <div className="bg-white/95 backdrop-blur-sm border border-slate-200/90 border-l-4 border-l-emerald-500 rounded-2xl p-5 sm:p-6 shadow-sm">
        <div className="flex flex-col lg:flex-row gap-6">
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

            {renderOwnerCard(group[0]?.ownerId, false)}

            {group.map((b, idx) => (
              <div key={b.id} className={idx > 0 ? 'border-t border-slate-200 pt-5 mt-5 space-y-4' : 'space-y-4'}>
                {group.length > 1 && (
                  <p className="text-xs font-semibold text-emerald-700">
                    Booking {idx + 1} of {group.length}
                  </p>
                )}

                <BookingProgress booking={b} />

                <div className="bg-emerald-50/60 rounded-xl p-4 border border-emerald-200/80 text-center">
                  <p className="text-xs font-semibold uppercase tracking-wider text-emerald-800 mb-1.5">
                    Your Entry OTP (share with owner)
                  </p>
                  <div className="flex items-center justify-center">
                    <p className="text-3xl font-mono font-bold text-emerald-700 tracking-[0.35em]">
                      {b.entryOTP}
                    </p>
                    <CopyOtpButton code={b.entryOTP} />
                  </div>
                  <p className="text-xs text-slate-600 mt-2">
                    {bookingSlotCount(b) > 1
                      ? `×${bookingSlotCount(b)} slots — this one OTP covers all of them`
                      : 'Show this OTP to the parking owner to enter'}
                  </p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-xl border border-slate-200 bg-white p-3.5 text-sm">
                  <div>
                    <p className="text-xs text-slate-500">Confirmed at</p>
                    <p className="font-semibold text-slate-900 mt-0.5">{formatTime(b.confirmedAt)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Booked for</p>
                    <p className="font-semibold text-slate-900 mt-0.5">{formatDuration(b.durationMinutes)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Estimate</p>
                    <p className="font-semibold text-slate-900 mt-0.5 tabular-nums">
                      {money((b.durationMinutes / 60) * resolveEffectiveHourlyRate(slot) * bookingSlotCount(b))}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Vehicle</p>
                    <p className="font-semibold text-slate-900 mt-0.5 font-mono">
                      {b.vehicleNumber ? prettyVehicle(b.vehicleNumber) : 'Not added'}
                    </p>
                  </div>
                </div>

                <p className="text-xs text-slate-500">
                  Your booked time starts when the owner verifies this OTP, so you get the full duration.
                </p>

                <button
                  onClick={() => {
                    setCancelBookingId(b.id)
                    setShowCancelModal(true)
                  }}
                  className="w-full py-2.5 rounded-xl text-sm font-semibold bg-red-50 text-red-700 border border-red-200 hover:bg-red-600 hover:text-white hover:border-red-600 transition-colors"
                >
                  Cancel Booking
                </button>
              </div>
            ))}
          </div>

          {slot?.coordinates && (
            <div className="flex-1 bg-slate-50/80 rounded-xl p-4 border border-slate-200/90">
              <h5 className="text-sm font-semibold text-slate-800 mb-3">Route to Parking</h5>
              <RouteMap destination={slot.coordinates} driverLocation={driverLocation} />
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
      <div
        className={`bg-white/95 backdrop-blur-sm border border-slate-200/90 border-l-4 rounded-2xl p-5 sm:p-6 shadow-sm ${
          hasOverstay ? 'border-l-red-500' : 'border-l-emerald-500'
        }`}
      >
        <div className="flex flex-col lg:flex-row gap-6">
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
                <span
                  className={`text-xs px-3 py-1 rounded-full font-semibold ${
                    hasOverstay ? 'bg-red-50 text-red-700 ring-1 ring-red-200' : 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                  }`}
                >
                  {hasOverstay ? BookingStatus.OVERSTAYING : BookingStatus.ACTIVE}
                </span>
              </div>
            </div>

            {renderOwnerCard(group[0]?.ownerId, hasOverstay)}

            {group.map((b, idx) => (
              <SessionBlock key={b.id} booking={b} slot={slot} index={idx} total={group.length} now={now} />
            ))}
          </div>

          {slot?.coordinates && (
            <div className="flex-1 bg-slate-50/80 rounded-xl p-4 border border-slate-200/90">
              <h5 className="text-sm font-semibold text-slate-800 mb-3">Route to Parking</h5>
              <RouteMap destination={slot.coordinates} driverLocation={driverLocation} />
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
              <div className="mb-5 bg-amber-50 border border-amber-200 text-amber-800 px-4 py-3 rounded-xl text-xs sm:text-sm">
                {locationError}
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
                <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">My Bookings</h2>
                <p className="text-slate-700 font-medium text-sm mt-1">
                  Your active bookings, live routes, and OTPs
                </p>
              </div>
              <button
                onClick={() => navigate('/booking-history')}
                className="self-start sm:self-auto px-4 py-2.5 rounded-xl text-sm font-semibold bg-white/95 border border-slate-200 text-slate-700 hover:border-blue-300 hover:text-blue-700 transition-all shadow-sm"
              >
                Booking History
              </button>
            </div>

            {locationError && (
              <div className="mb-5 bg-amber-50 border border-amber-200 text-amber-800 px-4 py-3 rounded-xl text-xs sm:text-sm">
                {locationError}
              </div>
            )}

            {bookingTabs.length === 0 ? (
              <div className="bg-white/95 backdrop-blur-sm rounded-2xl border border-slate-200/90 text-center py-14 px-6 shadow-sm">
                <p className="text-sm font-medium text-slate-700">
                  No active bookings. Book a parking slot to see it here.
                </p>
                <button
                  onClick={() => navigate('/find-parking')}
                  className="mt-4 px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700"
                >
                  Find Parking
                </button>
              </div>
            ) : (
              <div>
                <div className="flex items-center gap-2.5 mb-4">
                  <h3 className="text-base font-semibold text-slate-800">Current Bookings</h3>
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
                          <span className={`w-2.5 h-2.5 rounded-full ring-4 ${isOverstaying ? 'bg-red-500 ring-red-50' : 'bg-emerald-500 ring-emerald-50'}`} />
                          <span
                            className={`text-[11px] px-2.5 py-0.5 rounded-full font-semibold ${
                              isOverstaying
                                ? 'bg-red-50 text-red-700 ring-1 ring-red-200'
                                : 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                            }`}
                          >
                            {isConfirmed ? BookingStatus.CONFIRMED : isOverstaying ? BookingStatus.OVERSTAYING : BookingStatus.ACTIVE}
                          </span>
                        </div>
                        <div className="w-full">
                          <p className="font-semibold text-slate-900 text-base truncate">{owner?.name || 'Owner'}</p>
                          <p className="text-xs text-slate-500 mt-0.5">{owner?.phoneNumber || 'No phone'}</p>
                          <div className="inline-flex items-center gap-1 text-xs font-medium text-amber-700 mt-1.5 bg-amber-50 border border-amber-200/80 px-2 py-0.5 rounded-md">
                            <span className="text-amber-400">★</span>
                            <span>{Number(getOwnerAverageRating(first?.ownerId)) > 0 ? getOwnerAverageRating(first?.ownerId) : 'New'}</span>
                          </div>
                        </div>
                        <div className="mt-auto pt-3 border-t border-slate-100 w-full">
                          <p className="text-xs font-semibold text-slate-800 truncate">{getSlotName(tab.slotId)}</p>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {groupSlotCount(tab.group)} slot{groupSlotCount(tab.group) === 1 ? '' : 's'} · Tap to view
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

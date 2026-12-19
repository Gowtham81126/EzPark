import { useState, useEffect, useMemo } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useStore, BookingStatus } from '../store/useStore'
import BookingProgress from '../components/BookingProgress'
import ParkingCategoryBadge from '../components/ParkingCategoryBadge'
import { userDatabase } from '../utils/userDatabase'
import { getParkingCategory, resolveEffectiveHourlyRate } from '../utils/parkingCategories'
import { getOverstayData } from '../utils/overstayCalculator'
import { groupBookings, bookingSlotCount, groupSlotCount } from '../utils/bookingGrouper'
import { calculatePaymentBreakdown } from '../utils/paymentCalculator'
import { formatClock, formatDuration, formatTime, money, prettyVehicle } from '../utils/formatters'

const bookingGroupKey = (b) => `${b.slotId}:${b.driverId}`

function formatRemainingTime(ms) {
  if (ms <= 0) return '0m'
  return formatDuration(Math.floor(ms / 60000))
}

function OwnerActivePage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const selectedKey = searchParams.get('b')
  const currentUser = useStore((s) => s.currentUser)
  const parkingSlots = useStore((s) => s.parkingSlots)
  const bookings = useStore((s) => s.bookings)
  const ownerVerifyExitOTP = useStore((s) => s.ownerVerifyExitOTP)
  const getDriverAverageRating = useStore((s) => s.getDriverAverageRating)

  const [driverDetails, setDriverDetails] = useState({})
  const [now, setNow] = useState(() => Date.now())
  const [exitOTPInputs, setExitOTPInputs] = useState({})
  const [exitOTPErrors, setExitOTPErrors] = useState({})

  const ownerBookings = useMemo(
    () => (bookings || []).filter((b) => b.ownerId === currentUser?.id),
    [bookings, currentUser?.id]
  )
  const activeBookings = useMemo(
    () => ownerBookings.filter((b) => [BookingStatus.ACTIVE, BookingStatus.OVERSTAYING].includes(b.status)),
    [ownerBookings]
  )
  const activeGroups = useMemo(() => groupBookings(activeBookings, bookingGroupKey), [activeBookings])

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [])

  useEffect(() => {
    const fetchDriverDetails = async () => {
      const details = {}
      for (const booking of activeBookings) {
        if (booking.driverId && !details[booking.driverId]) {
          details[booking.driverId] = await userDatabase.getUserById(booking.driverId)
        }
      }
      setDriverDetails(details)
    }
    fetchDriverDetails()
  }, [activeBookings])

  const slotOf = (slotId) => parkingSlots.find((s) => s.id === slotId)
  const getSlotName = (slotId) => slotOf(slotId)?.name || slotId
  const getSlotCategory = (slotId) => getParkingCategory(slotOf(slotId))
  const getSlotHourlyRate = (slotId) => {
    const slot = slotOf(slotId)
    return slot ? resolveEffectiveHourlyRate(slot) : 30
  }

  const handleVerifyExitOTP = async (bookingId) => {
    const otpInput = exitOTPInputs[bookingId]
    if (!otpInput) {
      setExitOTPErrors((prev) => ({ ...prev, [bookingId]: 'Please enter the exit OTP' }))
      return
    }
    const result = await ownerVerifyExitOTP(bookingId, otpInput)
    if (result.success) {
      setExitOTPInputs((prev) => ({ ...prev, [bookingId]: '' }))
      setExitOTPErrors((prev) => ({ ...prev, [bookingId]: '' }))
    } else {
      setExitOTPErrors((prev) => ({
        ...prev,
        [bookingId]: result.error === 'INVALID_OTP'
          ? 'Invalid exit OTP. Please try again.'
          : 'Something went wrong. Please try again.',
      }))
    }
  }

  const renderActiveSessionCard = (group) => {
    const first = group[0]
    const driver = driverDetails[first.driverId]
    const slotId = first.slotId
    const slot = slotOf(slotId)
    const hasOverstaying = group.some((b) => b.status === BookingStatus.OVERSTAYING)

    return (
      <div
        className={`bg-white/95 backdrop-blur-sm border border-slate-200/90 border-l-4 rounded-2xl p-5 sm:p-6 shadow-sm ${
          hasOverstaying ? 'border-l-red-500' : 'border-l-emerald-500'
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-3 pb-4 mb-5 border-b border-slate-100">
          <div>
            <h3 className="font-bold text-lg text-slate-900">{getSlotName(slotId)}</h3>
            <ParkingCategoryBadge category={getSlotCategory(slotId)} className="mt-2" />
          </div>
          <div className="flex items-center gap-2">
            {groupSlotCount(group) > 1 && (
              <span className="text-xs px-2.5 py-1 rounded-full font-semibold bg-blue-50 text-blue-700 ring-1 ring-blue-200">
                ×{groupSlotCount(group)} slots
              </span>
            )}
            <span
              className={`text-xs px-3 py-1 rounded-full font-semibold ${
                hasOverstaying ? 'bg-red-50 text-red-700 ring-1 ring-red-200' : 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
              }`}
            >
              {hasOverstaying ? BookingStatus.OVERSTAYING : BookingStatus.ACTIVE}
            </span>
          </div>
        </div>

        {driver && (
          <div className="bg-blue-50/70 border border-blue-200/80 rounded-xl p-4 mb-5">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-blue-800 mb-3">Driver Details</h4>
            <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 flex-1">
                <div>
                  <p className="text-xs text-blue-600">Name</p>
                  <p className="font-semibold text-slate-900 mt-0.5">{driver.name || 'N/A'}</p>
                </div>
                <div>
                  <p className="text-xs text-blue-600">Phone Number</p>
                  <p className="font-semibold text-slate-900 mt-0.5 tabular-nums">+91 {driver.phoneNumber || 'N/A'}</p>
                </div>
                <div>
                  <p className="text-xs text-blue-600">Rating</p>
                  <p className="font-semibold text-slate-900 mt-0.5 inline-flex items-center gap-1">
                    <span className="text-amber-400">★</span>
                    {Number(getDriverAverageRating(first.driverId)) > 0 ? getDriverAverageRating(first.driverId) : 'New'}
                  </p>
                </div>
              </div>
              {driver.phoneNumber && (
                <a
                  href={`tel:+91${driver.phoneNumber}`}
                  aria-label={`Call ${driver.name}`}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-blue-200 bg-white text-blue-600 hover:bg-blue-50 transition-colors"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                  </svg>
                </a>
              )}
            </div>
          </div>
        )}

        {group.map((b, idx) => {
          const isOverstaying = b.status === BookingStatus.OVERSTAYING
          const count = bookingSlotCount(b)
          const overstayInfo = isOverstaying ? getOverstayData(b, now, getSlotHourlyRate(b.slotId)) : null
          const plannedEnd = b.plannedEndTime ? new Date(b.plannedEndTime).getTime() : null
          const earning = calculatePaymentBreakdown(b, slot).total

          return (
            <div key={b.id} className={idx > 0 ? 'border-t border-slate-200 pt-5 mt-5 space-y-4' : 'space-y-4'}>
              <div className="flex items-center justify-between">
                <p className={`text-xs font-medium ${isOverstaying ? 'text-red-600' : 'text-emerald-700'}`}>
                  {group.length > 1 ? `Booking ${idx + 1} of ${group.length} · ` : ''}Started {formatTime(b.startTime)}
                </p>
                <span
                  className={`text-[11px] px-2.5 py-0.5 rounded-full font-semibold ${
                    isOverstaying ? 'bg-red-50 text-red-700 ring-1 ring-red-200' : 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                  }`}
                >
                  {b.status}
                </span>
              </div>

              <BookingProgress booking={b} />

              {isOverstaying && overstayInfo ? (
                <div className="bg-red-50/70 rounded-xl p-4 border border-red-200 text-center">
                  {overstayInfo.isInGrace ? (
                    <>
                      <p className="text-xs font-semibold uppercase tracking-wider text-amber-700 mb-1">
                        Grace Period Remaining
                      </p>
                      <p className="text-3xl font-bold text-amber-600 font-mono tabular-nums">
                        {formatClock(Math.max(0, overstayInfo.graceRemaining ?? 0))}
                      </p>
                      <p className="text-xs text-slate-600 mt-1">No extra charges yet</p>
                    </>
                  ) : (
                    <>
                      <p className="text-xs font-semibold uppercase tracking-wider text-red-700 mb-1">Overstay Time</p>
                      <p className="text-3xl font-bold text-red-600 font-mono tabular-nums">
                        +{formatClock(overstayInfo.overstayMs)}
                      </p>
                      <p className="text-xs text-red-600 mt-1">Extra charges apply</p>
                      <div className="mt-4 flex justify-between items-center gap-3 rounded-xl bg-white border border-red-200 px-4 py-3 text-left">
                        <div>
                          <p className="text-xs text-red-800 font-semibold">Extra Charges</p>
                          <p className="text-xs text-red-700 tabular-nums">
                            (₹{(overstayInfo.rates?.overtime_rate_per_min ?? 0).toFixed(2)}/min after grace{count > 1 ? ` × ${count} slots` : ''})
                          </p>
                        </div>
                        <p className="text-xl font-bold text-red-900 tabular-nums">
                          {money(overstayInfo.extraCharges * count)}
                        </p>
                      </div>
                    </>
                  )}
                </div>
              ) : (
                plannedEnd && (
                  <div className="bg-emerald-50/60 rounded-xl p-4 border border-emerald-200/80 text-center">
                    <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700 mb-1">Parking Ends In</p>
                    <p className="text-3xl font-bold text-emerald-700 font-mono tabular-nums">
                      {formatRemainingTime(Math.max(0, plannedEnd - now))}
                    </p>
                    <p className="text-xs text-slate-500 mt-1">Expected end: {formatTime(b.plannedEndTime)}</p>
                  </div>
                )
              )}

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-xl border border-slate-200 bg-white p-3.5 text-sm">
                <div>
                  <p className="text-xs text-slate-500">Time parked</p>
                  <p className="font-semibold text-slate-900 mt-0.5 tabular-nums">
                    {formatClock(now - new Date(b.startTime ?? now).getTime())}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Earning so far</p>
                  <p className="font-semibold text-slate-900 mt-0.5 tabular-nums">{money(earning)}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Slots</p>
                  <p className="font-semibold text-slate-900 mt-0.5">{count}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Vehicle</p>
                  <p className="font-semibold text-slate-900 mt-0.5 font-mono">
                    {b.vehicleNumber ? prettyVehicle(b.vehicleNumber) : 'Not added'}
                  </p>
                </div>
              </div>

              <div className={`bg-slate-50 rounded-xl p-4 border ${isOverstaying ? 'border-red-200' : 'border-slate-200/90'}`}>
                <p className="text-sm font-medium text-slate-700 mb-2.5">Enter exit OTP from driver</p>
                {b.exitOTP ? (
                  <div className="space-y-3">
                    <input
                      type="text"
                      placeholder="••••"
                      value={exitOTPInputs[b.id] || ''}
                      onChange={(e) => {
                        setExitOTPInputs((prev) => ({ ...prev, [b.id]: e.target.value }))
                        setExitOTPErrors((prev) => ({ ...prev, [b.id]: '' }))
                      }}
                      className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-xl text-center text-lg font-mono font-bold tracking-[0.4em] text-slate-900 placeholder:text-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      maxLength={4}
                    />
                    {exitOTPErrors[b.id] && (
                      <p className="text-xs sm:text-sm text-red-600 font-medium">{exitOTPErrors[b.id]}</p>
                    )}
                    <button
                      onClick={() => handleVerifyExitOTP(b.id)}
                      className="w-full py-2.5 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors font-semibold text-sm shadow-sm"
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
    )
  }

  if (selectedKey) {
    const entry = activeGroups.find(([k]) => k === selectedKey)
    if (entry) {
      return (
        <div className="min-h-screen bg-cover bg-center bg-no-repeat relative" style={{ backgroundImage: "url('/images/bg.png')" }}>
          <div className="absolute inset-0 bg-gradient-to-br from-blue-950/10 via-sky-900/5 to-indigo-950/15 pointer-events-none" />
          <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8 relative z-10">
            <button
              onClick={() => navigate('/owner-active')}
              className="mb-5 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-medium bg-white/90 text-slate-700 border border-slate-200 hover:bg-white hover:border-slate-300 transition-all shadow-sm"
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
          className="mb-5 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-medium bg-white/90 text-slate-700 border border-slate-200 hover:bg-white hover:border-slate-300 transition-all shadow-sm"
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
            <p className="text-sm font-medium text-slate-700">No active parking sessions.</p>
            <p className="text-xs text-slate-500 mt-1">Sessions start when you verify a driver&apos;s entry OTP.</p>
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
                  className={`group bg-white/95 backdrop-blur-sm rounded-2xl border border-slate-200/90 p-5 min-h-[175px] flex flex-col items-start gap-2.5 text-left shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 ${
                    hasOverstaying ? 'hover:border-red-300' : 'hover:border-emerald-300'
                  }`}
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
                      <span className="text-amber-400">★</span>
                      <span>{Number(getDriverAverageRating(first.driverId)) > 0 ? getDriverAverageRating(first.driverId) : 'New'}</span>
                    </div>
                  </div>
                  <div className="mt-auto pt-3 border-t border-slate-100 w-full">
                    <p className="text-xs font-semibold text-slate-800 truncate">{getSlotName(first.slotId)}</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {slotCount} slot{slotCount === 1 ? '' : 's'} · Tap for exit OTP
                    </p>
                  </div>
                </button>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}

export default OwnerActivePage

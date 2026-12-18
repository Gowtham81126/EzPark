import { useState, useEffect } from 'react'
import { useStore } from '../store/useStore'
import { formatAvailability } from '../utils/availabilityFormatter'
import { getSlotAvailabilityText, isSlotAvailableForBooking } from '../utils/slotAvailabilityManager'
import { isParkingOpen, getRemainingOpenTime, formatCountdown } from '../utils/timeAvailability'
import ParkingCategoryBadge from './ParkingCategoryBadge'
import { getParkingCategory, getParkingCategoryMeta, getEvChargingLabel, getEvChargerTypeLabel } from '../utils/parkingCategories'

function SlotCard({ slot, view, onBook, calculatedDistance }) {
  const { toggleSlotAvailability, removeEntireLocation } = useStore()
  const [countdown, setCountdown] = useState(null)
  const [removeError, setRemoveError] = useState(null)
  const isAvailable = slot.isAvailable
  const isFull = slot.availableSlots === 0
  const isOpen = isParkingOpen(slot)
  const categoryMeta = getParkingCategoryMeta(getParkingCategory(slot))
  const evChargingLabel = getEvChargingLabel(slot)
  const evChargerTypeLabel = getEvChargerTypeLabel(slot)

  // Update countdown every minute
  useEffect(() => {
    const updateCountdown = () => {
      const remaining = getRemainingOpenTime(slot)
      setCountdown(formatCountdown(remaining))
    }

    updateCountdown()
    const interval = setInterval(updateCountdown, 60000) // Update every minute

    return () => clearInterval(interval)
  }, [slot])

  const statusBadgeClass = isFull || !isAvailable
    ? 'bg-red-50 text-red-700 ring-1 ring-red-200'
    : !isOpen
      ? 'bg-slate-100 text-slate-600 ring-1 ring-slate-200'
      : 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'

  const statusLabel = isFull ? 'FULL' : !isAvailable ? 'CLOSED' : !isOpen ? 'CLOSED' : 'OPEN'

  if (view === 'driver') {
    const isTimeClosed = !isOpen && !isFull
    const isOwnerClosed = !isAvailable
    const isDisabled = isFull || isTimeClosed || isOwnerClosed

    return (
      <div className={`bg-white/95 backdrop-blur-sm rounded-2xl shadow-sm border border-slate-200/90 border-l-4 ${categoryMeta.accentClass} p-5 flex flex-col justify-between transition-all duration-200 hover:shadow-md hover:-translate-y-0.5`}>
        <div>
          {/* Top Row: Slot Name + Status Badge */}
          <div className="flex items-start justify-between gap-3 mb-2.5">
            <h3 className="font-bold text-slate-900 text-base sm:text-lg leading-snug">{slot.name}</h3>
            <span className={`text-[11px] px-2.5 py-1 rounded-full font-semibold tracking-wide flex-shrink-0 ${statusBadgeClass}`}>
              {statusLabel}
            </span>
          </div>

          {/* Second Row: Distance + Rating */}
          <div className="flex flex-wrap items-center gap-3 mb-3.5 text-xs sm:text-sm text-slate-600">
            <div className="inline-flex items-center gap-1.5 bg-slate-50 border border-slate-200/80 px-2.5 py-1 rounded-lg">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5 text-blue-600 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              <span className="font-medium text-slate-700">{calculatedDistance || 'Distance unavailable'}</span>
            </div>
            <div className="inline-flex items-center gap-1 bg-amber-50/80 border border-amber-200/80 px-2.5 py-1 rounded-lg">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5 text-amber-500 flex-shrink-0" viewBox="0 0 20 20" fill="currentColor">
                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
              </svg>
              <span className="font-semibold text-slate-800">{Number(slot.ownerRating ?? 0).toFixed(1)}</span>
            </div>
          </div>

          {/* Category + Availability Badges */}
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <ParkingCategoryBadge slot={slot} />
            <span className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200/80 font-medium">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span>{formatAvailability(slot.availability)}</span>
            </span>
          </div>

          {evChargingLabel && (
            <div className="mb-3 flex flex-wrap items-center gap-2">
              {evChargerTypeLabel && (
                <span className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/80 font-medium">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                  {evChargerTypeLabel}
                </span>
              )}
              <span className="text-xs text-emerald-700 font-semibold">{evChargingLabel}</span>
            </div>
          )}

          {/* Countdown when closed due to time (not owner-closed) */}
          {isTimeClosed && countdown && !isOwnerClosed && (
            <div className="mb-3">
              <span className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 border border-slate-200 font-medium">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span>{countdown}</span>
              </span>
            </div>
          )}

          {/* Slot Availability */}
          <div className="mb-4 text-xs sm:text-sm">
            {isFull ? (
              <span className="text-red-600 font-semibold">Fully Booked / {slot.totalSlots} total</span>
            ) : (
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                <span className="text-emerald-700 font-semibold">{slot.availableSlots}</span>
                <span className="text-slate-500">slots available / {slot.totalSlots} total</span>
              </div>
            )}
          </div>
        </div>

        {/* Bottom Row: Price + Book Button */}
        <div className="pt-3.5 border-t border-slate-100 flex items-center justify-between gap-3">
          <div className="text-2xl font-bold text-slate-900">
            <span className="text-blue-600">₹</span>
            {slot.price}
            <span className="text-xs font-medium text-slate-500 ml-0.5">/hr</span>
          </div>
          <button
            disabled={isDisabled}
            onClick={() => !isDisabled && onBook?.(slot)}
            className={`px-4 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 inline-flex items-center gap-1.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
              isDisabled
                ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                : 'bg-blue-600 text-white shadow-sm hover:bg-blue-700 hover:shadow active:scale-95'
            }`}
          >
            {!isDisabled && (
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            )}
            {isFull ? 'Unavailable' : isOwnerClosed ? 'Closed' : isTimeClosed ? 'Closed' : 'Book Now'}
          </button>
        </div>
      </div>
    )
  }

  // Owner view (matching Find Parking design, without Edit/Delete)
  const isTimeClosed = !isOpen && !isFull
  const isOwnerClosed = !isAvailable
  const isDisabled = isFull || isTimeClosed
  const is247 = slot.availability?.type === '24/7'
  const hasBookedSlots = slot.availableSlots !== slot.totalSlots

  const handleToggleAvailability = async () => {
    await toggleSlotAvailability(slot.id)
  }

  const handleRemoveLocation = async () => {
    setRemoveError(null)
    const result = removeEntireLocation(slot.id)
    if (!result.success) {
      setRemoveError(result.message || 'Failed to remove location')
    }
  }

  return (
    <div className={`bg-white/95 backdrop-blur-sm rounded-2xl shadow-sm border border-slate-200/90 border-l-4 ${categoryMeta.accentClass} p-5 flex flex-col justify-between transition-all duration-200 hover:shadow-md hover:-translate-y-0.5`}>
      <div>
        {/* Top Row: Slot Name + Status Badge */}
        <div className="flex items-start justify-between gap-3 mb-2.5">
          <h3 className="font-bold text-slate-900 text-base sm:text-lg leading-snug">{slot.name}</h3>
          <span className={`text-[11px] px-2.5 py-1 rounded-full font-semibold tracking-wide flex-shrink-0 ${statusBadgeClass}`}>
            {statusLabel}
          </span>
        </div>

        {/* Second Row: Rating */}
        <div className="flex items-center gap-3 mb-3.5">
          <div className="inline-flex items-center gap-1 bg-amber-50/80 border border-amber-200/80 px-2.5 py-1 rounded-lg text-xs sm:text-sm">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5 text-amber-500 flex-shrink-0" viewBox="0 0 20 20" fill="currentColor">
              <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
            </svg>
            <span className="font-semibold text-slate-800">{Number(slot.ownerRating ?? 0).toFixed(1)}</span>
          </div>
        </div>

        {/* Category + Availability Badges */}
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <ParkingCategoryBadge slot={slot} />
          <span className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200/80 font-medium">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span>{formatAvailability(slot.availability)}</span>
          </span>
        </div>

        {evChargingLabel && (
          <div className="mb-3 flex flex-wrap items-center gap-2">
            {evChargerTypeLabel && (
              <span className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/80 font-medium">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
                {evChargerTypeLabel}
              </span>
            )}
            <span className="text-xs text-emerald-700 font-semibold">{evChargingLabel}</span>
          </div>
        )}

        {/* Countdown when closed due to time (not owner-closed) */}
        {isTimeClosed && countdown && !isOwnerClosed && (
          <div className="mb-3">
            <span className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 border border-slate-200 font-medium">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span>{countdown}</span>
            </span>
          </div>
        )}

        {/* Slot Availability */}
        <div className="mb-4 text-xs sm:text-sm">
          {isFull ? (
            <span className="text-red-600 font-semibold">Fully Booked / {slot.totalSlots} total</span>
          ) : (
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span className="text-emerald-700 font-semibold">{slot.availableSlots}</span>
              <span className="text-slate-500">slots available / {slot.totalSlots} total</span>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Row: Price + Toggle Button + Remove Button */}
      <div className="pt-3.5 border-t border-slate-100 flex items-center justify-between gap-2 flex-wrap">
        <div className="text-2xl font-bold text-slate-900">
          <span className="text-blue-600">₹</span>
          {slot.price}
          <span className="text-xs font-medium text-slate-500 ml-0.5">/hr</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleToggleAvailability}
            className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold shadow-sm transition-all duration-200 inline-flex items-center gap-1.5 focus:outline-none focus-visible:ring-2 ${
              isAvailable
                ? 'bg-red-600 text-white hover:bg-red-700 focus-visible:ring-red-500'
                : 'bg-emerald-600 text-white hover:bg-emerald-700 focus-visible:ring-emerald-500'
            }`}
          >
            {isAvailable ? (
              <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
            ) : (
              <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M8 11V7a4 4 0 118 0m-4 8v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2z" />
              </svg>
            )}
            {isAvailable ? 'Close' : 'Open'}
          </button>
          <button
            onClick={handleRemoveLocation}
            disabled={hasBookedSlots}
            className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all duration-200 inline-flex items-center gap-1.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500 ${
              hasBookedSlots
                ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                : 'bg-red-50 text-red-700 border border-red-200 hover:bg-red-600 hover:text-white hover:border-red-600'
            }`}
            title={hasBookedSlots ? 'Cannot remove location with booked slots' : 'Remove location'}
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
            Remove
          </button>
        </div>
      </div>

      {/* Remove error message */}
      {removeError && (
        <div className="mt-3 text-xs text-red-600 font-medium">
          {removeError}
        </div>
      )}
    </div>
  )
}

export default SlotCard

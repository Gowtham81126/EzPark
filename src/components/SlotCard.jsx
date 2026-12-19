import { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { useStore } from '../store/useStore'
import { formatAvailability } from '../utils/availabilityFormatter'
import { isParkingOpen, getRemainingOpenTime, formatCountdown } from '../utils/timeAvailability'
import ParkingCategoryBadge from './ParkingCategoryBadge'
import SlotPhotoGallery from './SlotPhotoGallery'
import EditSlotDialog from './EditSlotDialog'
import {
  getParkingCategory,
  getParkingCategoryMeta,
  getEvChargingLabel,
  getEvChargerTypeLabel,
  isEvChargingSlot,
} from '../utils/parkingCategories'

function SlotCard({ slot, view, onBook, calculatedDistance }) {
  const { toggleSlotAvailability, removeEntireLocation } = useStore()
  const [countdown, setCountdown] = useState(null)
  const [removeError, setRemoveError] = useState(null)
  const [showPhotos, setShowPhotos] = useState(false)
  const [editing, setEditing] = useState(false)
  const [confirmRemove, setConfirmRemove] = useState(false)

  const isAvailable = slot.isAvailable
  const isFull = slot.availableSlots === 0
  const isOpen = isParkingOpen(slot)
  const isEv = isEvChargingSlot(slot)
  const evRate = isEv ? slot.evCharging?.hourlyRate ?? 0 : 0
  const categoryMeta = getParkingCategoryMeta(getParkingCategory(slot))
  const evChargingLabel = getEvChargingLabel(slot)
  const evChargerTypeLabel = getEvChargerTypeLabel(slot)
  const photos = slot.photos ?? []
  const pct = slot.totalSlots > 0 ? (slot.availableSlots / slot.totalSlots) * 100 : 0

  useEffect(() => {
    const updateCountdown = () => {
      const remaining = getRemainingOpenTime(slot)
      setCountdown(formatCountdown(remaining))
    }

    updateCountdown()
    const interval = setInterval(updateCountdown, 60000)
    return () => clearInterval(interval)
  }, [slot])

  const statusBadgeClass = isFull || !isAvailable
    ? 'bg-red-600 text-white'
    : !isOpen
      ? 'bg-slate-800 text-white'
      : 'bg-emerald-600 text-white'

  const statusLabel = isFull ? 'Full' : !isAvailable || !isOpen ? 'Closed' : 'Open'

  const renderPhotoCover = () => (
    <div className="relative aspect-[16/9] overflow-hidden bg-slate-100 rounded-t-2xl">
      {photos[0] ? (
        <button
          type="button"
          onClick={() => setShowPhotos(true)}
          aria-label={`View ${photos.length} photos of ${slot.name}`}
          className="group block h-full w-full"
        >
          <img
            src={photos[0]}
            alt={slot.name}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
          <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 rounded-full bg-slate-900/75 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-sm">
            {photos.length} photos
          </span>
        </button>
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-blue-600 to-indigo-800 text-white/80">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-9 w-9" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
        </div>
      )}
      <span className={`absolute left-2.5 top-2.5 text-[11px] px-2.5 py-1 rounded-full font-semibold shadow-sm ${statusBadgeClass}`}>
        {statusLabel}
      </span>
    </div>
  )

  const renderBody = (showDistance) => (
    <div className="p-4 flex-1 flex flex-col gap-3">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
        <div className="min-w-0">
          <h3 className="font-bold text-slate-900 text-base truncate" title={slot.name}>{slot.name}</h3>
          {slot.address && slot.address !== slot.name && (
            <p className="truncate text-xs text-slate-500 mt-0.5">{slot.address}</p>
          )}
        </div>
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 bg-amber-50 border border-amber-200/80 px-2 py-0.5 rounded-md">
          <span className="text-amber-400">★</span> {Number(slot.ownerRating ?? 0) > 0 ? Number(slot.ownerRating).toFixed(1) : 'New'}
        </span>
      </div>

      {showDistance && (
        <p className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-slate-600">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-blue-600 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
          <span>{calculatedDistance || 'Distance unavailable'}</span>
        </p>
      )}

      <div className="flex flex-wrap items-center gap-1.5">
        <ParkingCategoryBadge slot={slot} />
        <span className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 font-medium">
          {formatAvailability(slot.availability)}
        </span>
        {evChargingLabel && evChargerTypeLabel && (
          <span className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/80 font-medium">
            {evChargerTypeLabel}
          </span>
        )}
      </div>

      {!isOpen && !isFull && countdown && isAvailable && (
        <p className="text-xs font-semibold text-amber-700">{countdown}</p>
      )}

      <div>
        <div className="mb-1.5 flex items-center justify-between text-xs">
          <span className={`font-semibold ${isFull ? 'text-red-600' : 'text-slate-800'}`}>
            {isFull ? 'Fully Booked' : `${slot.availableSlots} slot${slot.availableSlots === 1 ? '' : 's'} available`}
          </span>
          <span className="text-slate-500">{slot.totalSlots} total</span>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
          <div
            className={`h-full rounded-full transition-all ${isFull ? 'bg-red-500' : 'bg-emerald-500'}`}
            style={{ width: `${isFull ? 100 : pct}%` }}
          />
        </div>
      </div>

      <div className="mt-auto flex items-baseline gap-1 pt-1">
        <span className="text-2xl font-extrabold text-slate-900 tabular-nums">₹{slot.price}</span>
        <span className="text-sm text-slate-500">/hr</span>
        {isEv && evRate > 0 && (
          <span className="ml-1 text-xs font-semibold text-emerald-700 tabular-nums">+ ₹{evRate}/hr charging</span>
        )}
      </div>
    </div>
  )

  if (view === 'driver') {
    const isTimeClosed = !isOpen && !isFull
    const isOwnerClosed = !isAvailable
    const isDisabled = isFull || isTimeClosed || isOwnerClosed

    return (
      <article className={`bg-white/95 backdrop-blur-sm rounded-2xl shadow-sm border border-slate-200/90 border-l-4 ${categoryMeta.accentClass} flex flex-col overflow-hidden transition-all duration-200 hover:shadow-md hover:-translate-y-0.5`}>
        {renderPhotoCover()}
        {renderBody(true)}
        <div className="px-4 pb-4">
          <button
            disabled={isDisabled}
            onClick={() => !isDisabled && onBook?.(slot)}
            className={`w-full py-2.5 px-4 rounded-xl text-sm font-semibold transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
              isDisabled
                ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                : 'bg-blue-600 text-white shadow-sm hover:bg-blue-700 active:scale-[0.99]'
            }`}
          >
            {isFull ? 'Unavailable' : isOwnerClosed || isTimeClosed ? 'Closed' : 'Book Now'}
          </button>
        </div>
        {showPhotos && (
          <SlotPhotoGallery photos={photos} title={slot.name} onClose={() => setShowPhotos(false)} />
        )}
      </article>
    )
  }

  // Owner view
  const hasBookedSlots = slot.availableSlots !== slot.totalSlots

  const handleToggleAvailability = async () => {
    await toggleSlotAvailability(slot.id)
  }

  const handleRemoveLocation = () => {
    setRemoveError(null)
    setConfirmRemove(false)
    const result = removeEntireLocation(slot.id)
    if (!result.success) {
      setRemoveError(result.message || 'Failed to remove location')
    }
  }

  return (
    <article className={`bg-white/95 backdrop-blur-sm rounded-2xl shadow-sm border border-slate-200/90 border-l-4 ${categoryMeta.accentClass} flex flex-col overflow-hidden`}>
      {renderPhotoCover()}
      {renderBody(false)}

      <div className="space-y-2 px-4 pb-4">
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={handleToggleAvailability}
            aria-label={isAvailable ? `Close ${slot.name} to new bookings` : `Open ${slot.name} for bookings`}
            className={`px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
              isAvailable
                ? 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                : 'bg-blue-600 text-white hover:bg-blue-700'
            }`}
          >
            {isAvailable ? 'Close' : 'Open'}
          </button>
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 transition-all"
          >
            Edit
          </button>
          <button
            type="button"
            onClick={() => setConfirmRemove(true)}
            disabled={hasBookedSlots}
            title={hasBookedSlots ? 'Cannot remove location with booked slots' : 'Remove location'}
            className={`px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
              hasBookedSlots
                ? 'bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200'
                : 'border border-red-200 bg-red-50 text-red-700 hover:bg-red-600 hover:text-white'
            }`}
          >
            Remove
          </button>
        </div>

        {hasBookedSlots && (
          <p className="text-xs text-slate-500">Remove is available once every slot is free.</p>
        )}
        {removeError && (
          <div className="text-xs text-red-600 font-medium">{removeError}</div>
        )}
      </div>

      <EditSlotDialog slot={slot} open={editing} onClose={() => setEditing(false)} />

      {confirmRemove && createPortal(
        <div
          className="fixed inset-0 z-50 flex justify-center overflow-y-auto bg-slate-900/60 p-4 backdrop-blur-sm"
          onClick={() => setConfirmRemove(false)}
        >
          <div
            className="my-auto w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-bold text-slate-900">Remove this space?</h3>
            <p className="mt-1.5 text-sm text-slate-600">
              &ldquo;{slot.name}&rdquo; will be taken off EzPark. Past bookings stay in your history.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmRemove(false)}
                className="rounded-xl bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-200"
              >
                Keep space
              </button>
              <button
                type="button"
                onClick={handleRemoveLocation}
                className="rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
              >
                Remove space
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {showPhotos && (
        <SlotPhotoGallery photos={photos} title={slot.name} onClose={() => setShowPhotos(false)} />
      )}
    </article>
  )
}

export default SlotCard

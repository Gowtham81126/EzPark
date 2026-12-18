import { useState, useEffect } from 'react'
import { getMaxBookingDuration, isParkingOpen } from '../utils/timeAvailability'
import { userDatabase } from '../utils/userDatabase'
import ParkingCategoryBadge from './ParkingCategoryBadge'
import SlotPhotoGallery from './SlotPhotoGallery'
import { getEvChargingLabel, getEvChargerTypeLabel, isEvChargingSlot, resolveEffectiveHourlyRate } from '../utils/parkingCategories'

function BookingPanel({ slot, onConfirm, onCancel }) {
  const [step, setStep] = useState('details')
  const [slotCount, setSlotCount] = useState(1)
  const [selectedDuration, setSelectedDuration] = useState(1) // Default 1 hour
  const [customDuration, setCustomDuration] = useState({ days: 0, hours: 0, minutes: 15 }) // Default 15 minutes
  const [isCustom, setIsCustom] = useState(false)
  const [ownerName, setOwnerName] = useState(null)
  const [showPhotos, setShowPhotos] = useState(false)

  useEffect(() => {
    setStep('details')
    setSlotCount(1)
  }, [slot?.id])

  useEffect(() => {
    let cancelled = false
    if (slot?.ownerId) {
      userDatabase.getUserById(slot.ownerId).then((owner) => {
        if (!cancelled) setOwnerName(owner?.name || null)
      })
    }
    return () => { cancelled = true }
  }, [slot?.ownerId])

  // Minimum booking duration in minutes
  const MIN_DURATION = 15

  // Determine if parking is 24/7
  const is24x7 = slot?.availability?.type === '24/7'
  const isDetailsStep = step === 'details'
  const isEvSlot = slot ? isEvChargingSlot(slot) : false

  const maxDuration = is24x7 ? Infinity : getMaxBookingDuration(slot)
  // Effective hourly rate: parking + EV charging for EV slots, else base price
  const pricePerHour = slot ? resolveEffectiveHourlyRate(slot) : 0
  const parkingRate = slot?.price || 0
  const evChargingLabel = isEvSlot ? getEvChargingLabel(slot) : null
  const evRate = isEvSlot ? (slot?.evCharging?.hourlyRate || 0) : 0
  const evChargerTypeLabel = isEvSlot ? getEvChargerTypeLabel(slot) : null
  const canProceed = Boolean(slot) && slot.availableSlots > 0 && slot.isAvailable && isParkingOpen(slot)

  // Duration options in hours
  const durationOptions = [1, 2, 3, 5, 8]

  // Calculate which options are valid based on availability
  const getValidDurations = () => {
    const maxHours = Math.floor(maxDuration / 60)
    return durationOptions.filter(d => d * 60 <= maxDuration)
  }

  const validDurations = getValidDurations()

  // Calculate total duration in minutes
  const totalDurationMinutes = isCustom
    ? (customDuration.days * 24 * 60) + (customDuration.hours * 60) + customDuration.minutes
    : selectedDuration * 60

  const durationHours = isCustom ? totalDurationMinutes / 60 : selectedDuration
  const formatHours = (hours) => `${Math.round(hours * 100) / 100}h`

  // Calculate total price (per-slot rates × number of slots)
  const parkingAmount = durationHours * parkingRate * slotCount
  const evAmount = isEvSlot ? durationHours * evRate * slotCount : 0
  const totalPrice = durationHours * pricePerHour * slotCount

  const handleDurationChange = (hours) => {
    setIsCustom(false)
    setSelectedDuration(hours)
    setCustomDuration({ days: 0, hours: 0, minutes: 0 }) // Reset custom values
  }

  const handleCustomDurationChange = (field, value) => {
    setIsCustom(true)
    const numValue = parseInt(value) || 0
    if (numValue >= 0) {
      setCustomDuration(prev => ({ ...prev, [field]: numValue }))
    }
  }

  const handleConfirm = () => {
    onConfirm(totalDurationMinutes, slotCount)
  }

  const isConfirmDisabled = isCustom
    ? totalDurationMinutes <= 0 || totalDurationMinutes < MIN_DURATION || (!is24x7 && totalDurationMinutes > maxDuration)
    : !selectedDuration

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl border border-slate-200 p-6 w-full max-w-md max-h-[90vh] overflow-y-auto shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 pb-4 mb-5 border-b border-slate-100">
          <div>
            <span className="inline-block text-[11px] font-semibold text-blue-700 bg-blue-50 border border-blue-200/80 px-2.5 py-0.5 rounded-full">
              Step {isDetailsStep ? 1 : 2} of 2
            </span>
            <h3 className="text-xl font-bold text-slate-900 mt-1.5">
              {isDetailsStep ? 'Book Parking' : 'Select Duration'}
            </h3>
          </div>
          <button
            onClick={onCancel}
            aria-label="Close"
            className="w-8 h-8 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {isDetailsStep ? (
          <>
            {/* Slot Info */}
            <div className="bg-gradient-to-br from-blue-50/90 to-slate-50 border border-blue-200/70 rounded-xl p-4 mb-4">
              <p className="font-bold text-slate-900 text-base">{slot.name}</p>
              <p className="text-xs sm:text-sm text-slate-600 mt-0.5">{slot.address}</p>
              {ownerName && (
                <p className="text-xs sm:text-sm text-slate-600 mt-1.5">
                  <span className="text-slate-400">Owner:</span>{' '}
                  <span className="font-medium text-slate-800">{ownerName}</span>
                </p>
              )}
              {evChargingLabel && (
                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  {evChargerTypeLabel && (
                    <span className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-700 font-medium">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
                      </svg>
                      {evChargerTypeLabel}
                    </span>
                  )}
                  <span className="text-xs font-semibold text-emerald-700">{evChargingLabel}</span>
                </div>
              )}
              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                <ParkingCategoryBadge slot={slot} />
                <span className="text-xs font-medium text-blue-700 bg-white border border-blue-200 px-2.5 py-1 rounded-full">
                  {slot.availableSlots} / {slot.totalSlots} slots open
                </span>
              </div>
              {(slot.photos || []).length > 0 && (
                <button
                  onClick={() => setShowPhotos(true)}
                  className="mt-3 w-full py-2 px-3 rounded-lg bg-white border border-blue-200 text-xs sm:text-sm text-blue-700 font-medium hover:bg-blue-50 transition-colors inline-flex items-center justify-center gap-2"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                  See photos of the place ({slot.photos.length})
                </button>
              )}
            </div>

            {/* Availability Info */}
            <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-4 mb-4">
              <div className="flex items-center gap-2 text-sm text-slate-700">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-slate-500 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span>
                  <span className="font-medium text-slate-800">Availability:</span>{' '}
                  {slot.availability?.label || '24/7'}
                </span>
              </div>
              {maxDuration < 24 * 60 && (
                <p className="text-xs text-amber-700 mt-2 inline-flex items-center gap-1.5">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5 text-amber-600 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                  </svg>
                  Maximum booking: {Math.floor(maxDuration / 60)}h {maxDuration % 60}m
                </p>
              )}
              {!canProceed && (
                <p className="text-xs text-red-600 mt-2 font-medium">
                  This parking space is currently unavailable.
                </p>
              )}
            </div>

            {/* Number of Slots Selector */}
            {canProceed && (
              <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-4 mb-5">
                <p className="text-sm font-semibold text-slate-800 mb-3">Number of Slots</p>
                <div className="flex flex-wrap gap-2 mb-2.5">
                  {Array.from({ length: Math.min(slot.availableSlots, 6) }, (_, i) => i + 1).map((n) => (
                    <button
                      key={n}
                      onClick={() => setSlotCount(n)}
                      className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                        slotCount === n
                          ? 'bg-blue-600 text-white shadow-sm'
                          : 'bg-white text-slate-700 border border-slate-300 hover:border-blue-400'
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                  {slot.availableSlots > 6 && (
                    <input
                      type="number"
                      min="1"
                      max={slot.availableSlots}
                      value={slotCount > 6 ? slotCount : ''}
                      onChange={(e) => {
                        const v = parseInt(e.target.value)
                        if (!isNaN(v)) setSlotCount(Math.min(Math.max(v, 1), slot.availableSlots))
                      }}
                      placeholder="7+"
                      className="w-20 px-3 py-2 bg-white border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  )}
                </div>
                <p className="text-xs text-slate-500">
                  One booking &amp; one OTP covers all {slotCount} slot{slotCount === 1 ? '' : 's'}
                </p>
              </div>
            )}

            {/* Step 1 Actions */}
            <div className="flex gap-3">
              <button
                onClick={onCancel}
                className="flex-1 px-4 py-3 bg-slate-100 text-slate-700 rounded-xl hover:bg-slate-200 transition-colors font-semibold text-sm"
              >
                Cancel
              </button>
              <button
                onClick={() => setStep('duration')}
                disabled={!canProceed}
                className={`flex-1 px-4 py-3 rounded-xl font-semibold text-sm transition-all ${
                  canProceed
                    ? 'bg-blue-600 text-white hover:bg-blue-700 shadow-sm'
                    : 'bg-slate-200 text-slate-500 cursor-not-allowed'
                }`}
              >
                Next
              </button>
            </div>
          </>
        ) : (
          <>
            {/* Duration Selection */}
            <div className="mb-5">
              <p className="text-sm font-semibold text-slate-800 mb-3">Select Duration</p>

              <div className="grid grid-cols-3 gap-2 mb-2.5">
                {durationOptions.map((hours) => {
                  const isValid = hours * 60 <= maxDuration
                  return (
                    <button
                      key={hours}
                      onClick={() => isValid && handleDurationChange(hours)}
                      disabled={!isValid}
                      className={`px-4 py-2.5 rounded-xl text-sm font-semibold transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                        !isCustom && selectedDuration === hours
                          ? 'bg-blue-600 text-white shadow-sm'
                          : isValid
                            ? 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                            : 'bg-slate-50 text-slate-400 cursor-not-allowed'
                      }`}
                    >
                      {hours}h
                    </button>
                  )
                })}
              </div>

              {/* Custom Duration */}
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setIsCustom(true)}
                  className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                    isCustom
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  Custom
                </button>
              </div>

              {/* Custom Duration Inputs */}
              {isCustom && (
                <div className="mt-3 p-3.5 bg-slate-50 border border-slate-200 rounded-xl">
                  <div className="flex gap-2">
                    {/* Days - Only for 24/7 parking */}
                    {is24x7 && (
                      <div className="flex-1">
                        <label className="block text-xs font-medium text-slate-500 mb-1">Days</label>
                        <input
                          type="number"
                          min="0"
                          value={customDuration.days || ''}
                          onChange={(e) => handleCustomDurationChange('days', e.target.value)}
                          placeholder="0"
                          className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                    )}

                    {/* Hours */}
                    <div className="flex-1">
                      <label className="block text-xs font-medium text-slate-500 mb-1">Hours</label>
                      <input
                        type="number"
                        min="0"
                        max={is24x7 ? 23 : (maxDuration === Infinity ? 23 : Math.floor(maxDuration / 60))}
                        value={customDuration.hours || ''}
                        onChange={(e) => handleCustomDurationChange('hours', e.target.value)}
                        placeholder="0"
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>

                    {/* Minutes */}
                    <div className="flex-1">
                      <label className="block text-xs font-medium text-slate-500 mb-1">Minutes</label>
                      <input
                        type="number"
                        min="0"
                        max="59"
                        value={customDuration.minutes || ''}
                        onChange={(e) => handleCustomDurationChange('minutes', e.target.value)}
                        placeholder="0"
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  </div>

                  {/* Validation Error */}
                  {totalDurationMinutes > 0 && totalDurationMinutes < MIN_DURATION && (
                    <p className="text-xs text-red-600 mt-2.5 inline-flex items-center gap-1.5 font-medium">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                      </svg>
                      Minimum booking time is 15 minutes
                    </p>
                  )}
                  {!is24x7 && totalDurationMinutes > maxDuration && (
                    <p className="text-xs text-red-600 mt-2.5 inline-flex items-center gap-1.5 font-medium">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                      </svg>
                      Exceeds available time window (max: {Math.floor(maxDuration / 60)}h {maxDuration % 60}m)
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Price Estimate */}
            <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-4 mb-5">
              <div className="space-y-3 mb-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-slate-800">Parking</p>
                    <p className="text-xs text-slate-500">
                      ₹{parkingRate}/hr × {formatHours(durationHours)}{slotCount > 1 ? ` × ${slotCount} slots` : ''}
                    </p>
                  </div>
                  <p className="text-sm font-semibold text-slate-900">
                    ₹{parkingAmount.toFixed(2)}
                  </p>
                </div>

                {isEvSlot && evRate > 0 && (
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-medium text-slate-800">EV Charging</p>
                      <p className="text-xs text-slate-500">
                        ₹{evRate}/hr × {formatHours(durationHours)}{slotCount > 1 ? ` × ${slotCount} slots` : ''}
                      </p>
                    </div>
                    <p className="text-sm font-semibold text-slate-900">
                      ₹{evAmount.toFixed(2)}
                    </p>
                  </div>
                )}
              </div>

              <div className="border-t border-slate-200 pt-3 flex items-center justify-between">
                <span className="text-sm font-medium text-slate-600">Total Estimate</span>
                <span className="text-2xl font-bold text-slate-900">
                  ₹{totalPrice.toFixed(2)}
                </span>
              </div>
            </div>

            {/* Step 2 Actions */}
            <div className="flex gap-2.5">
              <button
                onClick={() => setStep('details')}
                className="px-4 py-3 bg-slate-100 text-slate-700 rounded-xl hover:bg-slate-200 transition-colors font-semibold text-sm"
              >
                Back
              </button>
              <button
                onClick={onCancel}
                className="flex-1 px-4 py-3 bg-slate-100 text-slate-700 rounded-xl hover:bg-slate-200 transition-colors font-semibold text-sm"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirm}
                disabled={isConfirmDisabled}
                className={`flex-1 px-4 py-3 rounded-xl font-semibold text-sm transition-all ${
                  isConfirmDisabled
                    ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                    : 'bg-blue-600 text-white hover:bg-blue-700 shadow-sm'
                }`}
              >
                Confirm Booking
              </button>
            </div>
          </>
        )}
      </div>

      {showPhotos && (
        <SlotPhotoGallery photos={slot.photos} title={slot.name} onClose={() => setShowPhotos(false)} />
      )}
    </div>
  )
}

export default BookingPanel

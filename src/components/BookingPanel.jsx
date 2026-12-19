import { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { getMaxBookingDuration, isParkingOpen } from '../utils/timeAvailability'
import { userDatabase } from '../utils/userDatabase'
import { useStore } from '../store/useStore'
import ParkingCategoryBadge from './ParkingCategoryBadge'
import SlotPhotoGallery from './SlotPhotoGallery'
import { getEvChargingLabel, getEvChargerTypeLabel, isEvChargingSlot, resolveEffectiveHourlyRate } from '../utils/parkingCategories'
import { normalizeVehicle, prettyVehicle } from '../utils/formatters'

const PAYMENT_OPTIONS = [
  { value: 'upi', label: 'UPI', hint: 'Charged at exit' },
  { value: 'card', label: 'Card', hint: 'Charged at exit' },
  { value: 'cash', label: 'Pay at exit', hint: 'Pay the owner' },
]

const PROCESSING_STEPS = [
  'Verifying vehicle number',
  'Checking slot availability',
  'Reserving your spot',
  'Finalizing booking',
]

function BookingPanel({ slot, onConfirm, onCancel }) {
  const currentUser = useStore((s) => s.currentUser)
  const getOwnerAverageRating = useStore((s) => s.getOwnerAverageRating)
  const [step, setStep] = useState('details')
  const [slotCount, setSlotCount] = useState(1)
  const [selectedDuration, setSelectedDuration] = useState(1)
  const [customDuration, setCustomDuration] = useState({ days: 0, hours: 0, minutes: 15 })
  const [isCustom, setIsCustom] = useState(false)
  const [vehicle, setVehicle] = useState('')
  const [paymentMethod, setPaymentMethod] = useState('upi')
  const [ownerName, setOwnerName] = useState(null)
  const [showPhotos, setShowPhotos] = useState(false)
  const [processing, setProcessing] = useState(false)
  const [processIndex, setProcessIndex] = useState(0)
  const savedVehicles = currentUser?.vehicles ?? []

  useEffect(() => {
    setStep('details')
    setSlotCount(1)
    setSelectedDuration(1)
    setIsCustom(false)
    setCustomDuration({ days: 0, hours: 0, minutes: 15 })
    setVehicle(currentUser?.vehicles?.[0] ?? '')
    setProcessing(false)
    setProcessIndex(0)
    // eslint-disable-next-line react-hooks/exhaustive-deps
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

  const MIN_DURATION = 15
  const is24x7 = slot?.availability?.type === '24/7'
  const isDetailsStep = step === 'details'
  const isEvSlot = slot ? isEvChargingSlot(slot) : false

  const maxDuration = is24x7 ? Infinity : getMaxBookingDuration(slot)
  const pricePerHour = slot ? resolveEffectiveHourlyRate(slot) : 0
  const parkingRate = slot?.price || 0
  const evChargingLabel = isEvSlot ? getEvChargingLabel(slot) : null
  const evRate = isEvSlot ? (slot?.evCharging?.hourlyRate || 0) : 0
  const evChargerTypeLabel = isEvSlot ? getEvChargerTypeLabel(slot) : null
  const canProceed = Boolean(slot) && slot.availableSlots > 0 && slot.isAvailable && isParkingOpen(slot)
  const hasVehicle = Boolean(normalizeVehicle(vehicle))

  const durationOptions = [1, 2, 3, 5, 8]

  const totalDurationMinutes = isCustom
    ? (customDuration.days * 24 * 60) + (customDuration.hours * 60) + customDuration.minutes
    : selectedDuration * 60

  const durationHours = isCustom ? totalDurationMinutes / 60 : selectedDuration
  const formatHours = (hours) => `${Math.round(hours * 100) / 100}h`

  const parkingAmount = durationHours * parkingRate * slotCount
  const evAmount = isEvSlot ? durationHours * evRate * slotCount : 0
  const totalPrice = durationHours * pricePerHour * slotCount

  const handleDurationChange = (hours) => {
    setIsCustom(false)
    setSelectedDuration(hours)
    setCustomDuration({ days: 0, hours: 0, minutes: 0 })
  }

  const handleCustomDurationChange = (field, value) => {
    setIsCustom(true)
    const numValue = parseInt(value) || 0
    if (numValue >= 0) {
      setCustomDuration(prev => ({ ...prev, [field]: numValue }))
    }
  }

  const handleConfirm = () => {
    if (processing) return
    setProcessing(true)
    setProcessIndex(0)
    PROCESSING_STEPS.forEach((_, i) => {
      setTimeout(() => setProcessIndex(i + 1), (i + 1) * 650)
    })
    setTimeout(() => {
      onConfirm(totalDurationMinutes, slotCount, {
        vehicleNumber: normalizeVehicle(vehicle) || null,
        paymentMethod,
      })
    }, PROCESSING_STEPS.length * 650 + 300)
  }

  const isConfirmDisabled = !hasVehicle || (isCustom
    ? totalDurationMinutes <= 0 || totalDurationMinutes < MIN_DURATION || (!is24x7 && totalDurationMinutes > maxDuration)
    : !selectedDuration || (!is24x7 && totalDurationMinutes > maxDuration))

  const photos = slot?.photos || []
  const ownerRating = slot?.ownerId ? getOwnerAverageRating(slot.ownerId) : '0.0'

  return createPortal(
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex justify-center overflow-y-auto p-4">
      <div className="relative my-auto bg-white rounded-2xl border border-slate-200 p-6 w-full max-w-lg max-h-[calc(100dvh-2rem)] overflow-y-auto shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 pb-4 mb-5 border-b border-slate-100">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              {[1, 2].map((n) => (
                <span
                  key={n}
                  className={`h-1.5 flex-1 rounded-full ${(isDetailsStep ? 1 : 2) >= n ? 'bg-blue-600' : 'bg-slate-200'}`}
                />
              ))}
            </div>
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
            {photos.length > 0 && (
              <button
                type="button"
                onClick={() => setShowPhotos(true)}
                className="group relative mb-4 block w-full overflow-hidden rounded-xl border border-slate-200"
              >
                <img src={photos[0]} alt={slot.name} className="h-40 w-full object-cover" />
                <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1.5 rounded-full bg-slate-900/75 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur-sm">
                  See photos of the place ({photos.length})
                </span>
              </button>
            )}

            {/* Slot Info */}
            <div className="bg-gradient-to-br from-blue-50/90 to-slate-50 border border-blue-200/70 rounded-xl p-4 mb-4">
              <div className="flex items-start justify-between gap-2">
                <p className="font-bold text-slate-900 text-base">{slot.name}</p>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md">
                  <span className="text-amber-400">★</span> {Number(ownerRating) > 0 ? ownerRating : 'New'}
                </span>
              </div>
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
            </div>

            {/* Availability Info */}
            <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-4 mb-4">
              <div className="flex items-center gap-2 text-sm text-slate-700">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-slate-500 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span>
                  <span className="font-medium text-slate-800">Availability:</span>{' '}
                  {slot.availability?.label || slot.availability?.display || '24/7'}
                </span>
              </div>
              {maxDuration < 24 * 60 && (
                <p className="text-xs text-amber-700 mt-2 inline-flex items-center gap-1.5">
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
                      type="button"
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
                type="button"
                onClick={onCancel}
                className="flex-1 px-4 py-3 bg-slate-100 text-slate-700 rounded-xl hover:bg-slate-200 transition-colors font-semibold text-sm"
              >
                Cancel
              </button>
              <button
                type="button"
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
          <div className="space-y-5">
            {/* Duration Selection */}
            <div>
              <p className="text-sm font-semibold text-slate-800 mb-3">Select Duration</p>

              <div className="flex flex-wrap gap-2 mb-2.5">
                {durationOptions.map((hours) => {
                  const isValid = hours * 60 <= maxDuration
                  return (
                    <button
                      key={hours}
                      type="button"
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
                <button
                  type="button"
                  onClick={() => setIsCustom(true)}
                  className={`px-4 py-2.5 rounded-xl text-sm font-semibold transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                    isCustom
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  Custom
                </button>
              </div>

              {isCustom && (
                <div className="mt-3 p-3.5 bg-slate-50 border border-slate-200 rounded-xl">
                  <div className="flex gap-2">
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

                  {totalDurationMinutes > 0 && totalDurationMinutes < MIN_DURATION && (
                    <p className="text-xs text-red-600 mt-2.5 font-medium">Minimum booking time is 15 minutes</p>
                  )}
                  {!is24x7 && totalDurationMinutes > maxDuration && (
                    <p className="text-xs text-red-600 mt-2.5 font-medium">
                      Exceeds available time window (max: {Math.floor(maxDuration / 60)}h {maxDuration % 60}m)
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Vehicle Number */}
            <div className="space-y-1.5">
              <label htmlFor="bk-vehicle" className="block text-sm font-semibold text-slate-800">
                Vehicle number <span className="text-red-500">*</span>
              </label>
              <input
                id="bk-vehicle"
                type="text"
                value={vehicle}
                onChange={(e) => setVehicle(e.target.value.toUpperCase())}
                placeholder="TN 09 AB 1234"
                maxLength={14}
                className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl font-mono text-sm uppercase focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              {savedVehicles.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {savedVehicles.map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setVehicle(v)}
                      className={`rounded-full border px-2.5 py-1 font-mono text-xs font-semibold transition-colors ${
                        normalizeVehicle(vehicle) === v
                          ? 'border-blue-500 bg-blue-50 text-blue-700'
                          : 'border-slate-200 text-slate-600 hover:border-slate-300'
                      }`}
                    >
                      {prettyVehicle(v)}
                    </button>
                  ))}
                </div>
              )}
              <p className="text-xs text-slate-500">Shown to the owner so they can recognise your vehicle.</p>
            </div>

            {/* Payment Method */}
            <div>
              <p className="text-sm font-semibold text-slate-800 mb-2">Payment method</p>
              <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Payment method">
                {PAYMENT_OPTIONS.map((o) => {
                  const selected = paymentMethod === o.value
                  return (
                    <button
                      key={o.value}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => setPaymentMethod(o.value)}
                      className={`flex flex-col items-center gap-1 rounded-xl border-2 px-2 py-2.5 text-center transition-all ${
                        selected ? 'border-blue-600 bg-blue-50' : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <span className={`text-sm font-semibold ${selected ? 'text-blue-700' : 'text-slate-900'}`}>
                        {o.label}
                      </span>
                      <span className="text-[11px] text-slate-500">{o.hint}</span>
                    </button>
                  )
                })}
              </div>
              <p className="mt-1.5 text-xs text-slate-500">
                Demo only. No real payment is taken; you are billed for the time actually used.
              </p>
            </div>

            {/* Price Estimate */}
            <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-4">
              <div className="space-y-2.5 mb-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-slate-800">Parking</p>
                    <p className="text-xs text-slate-500">
                      ₹{parkingRate}/hr × {formatHours(durationHours)}{slotCount > 1 ? ` × ${slotCount} slots` : ''}
                    </p>
                  </div>
                  <p className="text-sm font-semibold text-slate-900 tabular-nums">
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
                    <p className="text-sm font-semibold text-slate-900 tabular-nums">
                      ₹{evAmount.toFixed(2)}
                    </p>
                  </div>
                )}
              </div>

              <div className="border-t border-dashed border-slate-200 pt-3 flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-700">Total Estimate</span>
                <span className="text-2xl font-bold text-slate-900 tabular-nums">
                  ₹{totalPrice.toFixed(2)}
                </span>
              </div>
            </div>

            {!hasVehicle && (
              <p className="text-xs text-red-600 font-medium">Enter your vehicle number to confirm the booking.</p>
            )}

            {/* Step 2 Actions */}
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setStep('details')}
                className="px-4 py-3 bg-slate-100 text-slate-700 rounded-xl hover:bg-slate-200 transition-colors font-semibold text-sm"
              >
                Back
              </button>
              <button
                type="button"
                onClick={onCancel}
                className="px-4 py-3 bg-slate-100 text-slate-700 rounded-xl hover:bg-slate-200 transition-colors font-semibold text-sm"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirm}
                disabled={isConfirmDisabled || processing}
                className={`flex-1 px-4 py-3 rounded-xl font-semibold text-sm transition-all ${
                  isConfirmDisabled || processing
                    ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                    : 'bg-blue-600 text-white hover:bg-blue-700 shadow-sm'
                }`}
              >
                {processing ? 'Booking…' : 'Confirm Booking'}
              </button>
            </div>
          </div>
        )}
      </div>

      {processing && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-slate-950/85 px-4 backdrop-blur-md">
          <div className="w-full max-w-sm rounded-3xl border border-white/10 bg-gradient-to-b from-slate-900 via-blue-950 to-indigo-950 p-7 text-center shadow-2xl">
            {/* Glowing spinner */}
            <div className="relative mx-auto mb-5 h-16 w-16">
              <div className="absolute inset-0 rounded-full border border-white/10" />
              <div className="absolute inset-0 animate-spin rounded-full border-2 border-transparent border-t-blue-400 border-r-indigo-400 [animation-duration:1.1s]" />
              <div className="absolute inset-3 flex items-center justify-center rounded-full bg-blue-500/15">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-blue-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
              </div>
            </div>

            <h3 className="text-lg font-bold text-white">Reserving your spot</h3>
            <p className="mt-1 text-xs font-medium text-blue-200/80">
              {PROCESSING_STEPS[Math.min(processIndex, PROCESSING_STEPS.length - 1)]}…
            </p>

            {/* Progress bar */}
            <div className="mt-5 h-1.5 overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-blue-400 via-indigo-400 to-cyan-300 transition-all duration-500 ease-out"
                style={{ width: `${Math.max(8, (processIndex / PROCESSING_STEPS.length) * 100)}%` }}
              />
            </div>
            <p className="mt-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              {Math.round((processIndex / PROCESSING_STEPS.length) * 100)}% complete
            </p>

            {/* Steps */}
            <div className="mt-5 space-y-2 text-left">
              {PROCESSING_STEPS.map((s, i) => {
                const done = i < processIndex
                const active = i === processIndex
                return (
                  <div key={s} className="flex items-center gap-2.5">
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                        done
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : active
                            ? 'bg-blue-500/25 text-blue-200 ring-1 ring-blue-400/50'
                            : 'bg-white/5 text-slate-500'
                      }`}
                    >
                      {done ? '✓' : active ? (
                        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-blue-300" />
                      ) : (
                        '•'
                      )}
                    </span>
                    <span
                      className={`text-xs ${
                        done ? 'text-slate-300' : active ? 'font-semibold text-white' : 'text-slate-500'
                      }`}
                    >
                      {s}
                    </span>
                  </div>
                )
              })}
            </div>

            <p className="mt-6 text-[11px] text-slate-500">Please wait, do not close this window</p>
          </div>
        </div>
      )}

      {showPhotos && (
        <SlotPhotoGallery photos={photos} title={slot.name} onClose={() => setShowPhotos(false)} />
      )}
    </div>,
    document.body
  )
}

export default BookingPanel

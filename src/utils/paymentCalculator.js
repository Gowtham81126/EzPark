// ── Payment Calculation Utility ─────────────────────────────────────

import { calculateOvertimeRates } from './overstayCalculator.js'
import { resolveEffectiveHourlyRate, isEvChargingSlot } from './parkingCategories.js'

const GRACE_PERIOD_MINUTES = 5
const ARRIVAL_GRACE_MINUTES = 10 // 10 minutes grace for arrival

/**
 * Calculate payment breakdown for a booking
 * 
 * @param {Object} booking - The booking object
 * @param {Object} slot - The parking slot object
 * @returns {Object} Payment breakdown with base, extra, adjustments, and total
 */
export function calculatePaymentBreakdown(booking, slot) {
  const { startTime, plannedEndTime, actualArrivalTime, estimatedArrivalTime, durationMinutes } = booking
  const slotCount = booking.slotCount || 1
  
  if (!startTime || !plannedEndTime) {
    return {
      base: 0,
      extra: 0,
      adjustments: 0,
      adjustmentReason: null,
      total: 0,
      breakdown: []
    }
  }

  // Effective hourly rate: parking price + EV charging rate for EV slots,
  // otherwise the base parking price.
  const isEv = slot ? isEvChargingSlot(slot) : false
  const parkingHourlyRate = slot ? (slot.price || 0) : 0
  const evHourlyRate = isEv ? (slot.evCharging?.hourlyRate || 0) : 0
  const effectiveHourlyRate = slot ? resolveEffectiveHourlyRate(slot) : 30 // Default to ₹30/hr
  const pricePerMinute = effectiveHourlyRate / 60
  
  // Calculate actual duration used
  const actualEndTime = booking.endTime || new Date().toISOString()
  const start = new Date(startTime).getTime()
  const actualEnd = new Date(actualEndTime).getTime()
  const actualDurationMinutes = Math.ceil((actualEnd - start) / (60 * 1000))
  
  // Calculate base charge based on actual duration (not booked duration), scaled by slot count
  const baseCharge = actualDurationMinutes * pricePerMinute * slotCount
  const bookedCharge = durationMinutes * pricePerMinute * slotCount
  
  // Calculate extra time charges
  const plannedEnd = new Date(plannedEndTime).getTime()
  const gracePeriodEnd = plannedEnd + (GRACE_PERIOD_MINUTES * 60 * 1000)
  
  let extraCharge = 0
  let extraMinutes = 0
  
  if (actualEnd > gracePeriodEnd) {
    extraMinutes = Math.ceil((actualEnd - gracePeriodEnd) / (60 * 1000))
    // Use dynamic overtime rate based on the effective hourly rate
    const rates = calculateOvertimeRates(effectiveHourlyRate)
    extraCharge = extraMinutes * rates.overtime_rate_per_min * slotCount
  }
  
  // Apply fairness rule adjustments
  let adjustmentAmount = 0
  let adjustmentReason = null
  
  // Calculate early exit discount
  let earlyExitDiscount = 0
  let earlyExitReason = null
  
  if (booking.status === 'COMPLETED' && actualDurationMinutes < durationMinutes) {
    // Driver left early - calculate discount for unused time
    const unusedMinutes = durationMinutes - actualDurationMinutes
    earlyExitDiscount = unusedMinutes * pricePerMinute * slotCount
    earlyExitReason = `Early exit discount: ${unusedMinutes} minutes unused`
  }
  
  if (actualArrivalTime && booking.status === 'COMPLETED') {
    const estimatedArrival = new Date(estimatedArrivalTime).getTime()
    const actualArrival = new Date(actualArrivalTime).getTime()
    const arrivalGraceEnd = estimatedArrival + (ARRIVAL_GRACE_MINUTES * 60 * 1000)
    
    // Check if driver arrived on time (within grace period)
    const driverArrivedOnTime = actualArrival <= arrivalGraceEnd
    
    // Check if owner delayed entry (actual start time is significantly after arrival)
    const start = new Date(startTime).getTime()
    const entryDelayMinutes = (start - actualArrival) / (60 * 1000)
    const ownerDelayedEntry = entryDelayMinutes > 5 // Owner delayed by more than 5 minutes
    
    // Fairness rule: If driver arrived on time AND owner delayed entry,
    // remove extra charges caused by the delay
    if (driverArrivedOnTime && ownerDelayedEntry && extraCharge > 0) {
      // Calculate how much of the overstay was caused by owner's delay
      const delayMinutes = Math.min(entryDelayMinutes, extraMinutes)
      const rates = calculateOvertimeRates(effectiveHourlyRate)
      const adjustment = delayMinutes * rates.overtime_rate_per_min * slotCount
      
      // Cap adjustment at the extra charge amount
      adjustmentAmount = Math.min(adjustment, extraCharge)
      adjustmentReason = 'Fairness adjustment: Owner delayed entry after driver arrived on time'
    }
  }
  
  const total = baseCharge + extraCharge - adjustmentAmount
  
  // Split base charge into Parking + EV Charging line items for EV slots
  const parkingCharge = actualDurationMinutes * (parkingHourlyRate / 60) * slotCount
  const evCharge = isEv ? actualDurationMinutes * (evHourlyRate / 60) * slotCount : 0

  const slotSuffix = slotCount > 1 ? ` × ${slotCount} slots` : ''
  const breakdown = []
  if (isEv && evHourlyRate > 0) {
    breakdown.push(
      {
        label: 'Parking',
        amount: parkingCharge,
        description: `${actualDurationMinutes} min × ₹${(parkingHourlyRate / 60).toFixed(2)}/min (₹${parkingHourlyRate}/hr)`
      },
      {
        label: 'EV Charging',
        amount: evCharge,
        description: `${actualDurationMinutes} min × ₹${(evHourlyRate / 60).toFixed(2)}/min (₹${evHourlyRate}/hr)`
      }
    )
  } else {
    breakdown.push({
      label: 'Base Charge',
      amount: baseCharge,
      description: `${actualDurationMinutes} min × ₹${(effectiveHourlyRate / 60).toFixed(2)}/min (₹${effectiveHourlyRate}/hr)${slotSuffix}`
    })
  }
  breakdown.push(
    {
      label: 'Extra Time Charge',
      amount: extraCharge,
      description: extraMinutes > 0 ? `${extraMinutes} min × ₹${calculateOvertimeRates(effectiveHourlyRate).overtime_rate_per_min.toFixed(2)}/min (after grace)` : 'No extra time'
    },
    {
      label: 'Adjustments',
      amount: -adjustmentAmount,
      description: adjustmentReason || 'No adjustments'
    }
  )
  
  return {
    base: baseCharge,
    extra: extraCharge,
    adjustments: -adjustmentAmount,
    adjustmentReason,
    earlyExitReason,
    total,
    breakdown,
    extraMinutes,
    actualDurationMinutes,
    bookedDurationMinutes: durationMinutes,
    slotCount,
    driverArrivedOnTime: actualArrivalTime ? new Date(actualArrivalTime).getTime() <= new Date(estimatedArrivalTime).getTime() + (ARRIVAL_GRACE_MINUTES * 60 * 1000) : null
  }
}

/**
 * Format payment amount for display
 */
export function formatPaymentAmount(amount) {
  return `₹${Math.abs(amount).toFixed(2)}`
}

/**
 * Sum of final bills for completed bookings, using the same calculator as the invoice.
 */
export function sumBills(bookings, slots, sinceMs = 0) {
  return (bookings || [])
    .filter((b) => b.status === 'COMPLETED' && new Date(b.endTime ?? 0).getTime() >= sinceMs)
    .reduce((sum, b) => sum + calculatePaymentBreakdown(b, (slots || []).find((s) => s.id === b.slotId)).total, 0)
}

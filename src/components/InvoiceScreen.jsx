import { useNavigate } from 'react-router-dom'
import { useState, useEffect } from 'react'
import PaymentBreakdown from './PaymentBreakdown'
import ParkingCategoryBadge from './ParkingCategoryBadge'
import { userDatabase } from '../utils/userDatabase'
import { useStore } from '../store/useStore'
import { getEvChargingLabel, getEvChargerTypeLabel } from '../utils/parkingCategories'
import { PAYMENT_LABELS, formatDateTime, formatDuration, prettyVehicle } from '../utils/formatters'

function InvoiceScreen({ booking, breakdown, onClose, onContinue, userType, continueLabel }) {
  const navigate = useNavigate()
  const [otherUser, setOtherUser] = useState(null)
  const parkingSlots = useStore((s) => s.parkingSlots)
  const slot = booking ? parkingSlots.find((s) => s.id === booking.slotId) : null
  const evChargingLabel = slot ? getEvChargingLabel(slot) : null
  const evChargerTypeLabel = slot ? getEvChargerTypeLabel(slot) : null
  const method = PAYMENT_LABELS[booking?.paymentMethod ?? 'upi']

  useEffect(() => {
    const fetchOtherUser = async () => {
      if (!booking) return
      const userId = userType === 'owner' ? booking.driverId : booking.ownerId
      const user = await userDatabase.getUserById(userId)
      setOtherUser(user)
    }
    fetchOtherUser()
  }, [booking, userType])

  if (!booking || !breakdown) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-400 shadow-xl max-w-md w-full">
        No invoice data available
      </div>
    )
  }

  const handleContinue = () => {
    if (onContinue) {
      onContinue()
    } else if (onClose) {
      onClose()
    } else {
      navigate('/driver')
    }
  }

  return (
    <div className="print-area bg-white rounded-2xl border border-slate-200 max-w-2xl w-full max-h-[calc(100dvh-2rem)] overflow-y-auto shadow-2xl mx-auto">
      {/* Header */}
      <div className="bg-gradient-to-br from-blue-600 to-indigo-800 px-6 py-5 text-white rounded-t-2xl">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-100">EzPark receipt</p>
            <h2 className="mt-1 truncate text-xl font-bold">{slot?.name ?? 'Parking session'}</h2>
            <p className="text-xs text-blue-100/80 mt-0.5 font-mono">Booking ID: {booking.id}</p>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-white/15 text-white">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
              Completed
            </span>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close receipt"
                className="no-print w-8 h-8 rounded-lg text-white/80 hover:text-white hover:bg-white/15 flex items-center justify-center transition-colors"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="p-5 sm:p-6 space-y-5">
        {otherUser && (
          <div className="grid grid-cols-2 gap-4 rounded-xl bg-slate-50 border border-slate-200/80 p-4">
            <div>
              <p className="text-xs font-medium text-slate-500">{userType === 'owner' ? 'Driver' : 'Owner'}</p>
              <p className="text-sm font-semibold text-slate-900 mt-0.5">{otherUser.name || 'N/A'}</p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Phone</p>
              <p className="text-sm font-semibold text-slate-900 tabular-nums mt-0.5">+91 {otherUser.phoneNumber || 'N/A'}</p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-xs font-medium text-slate-500">Start</p>
            <p className="font-semibold text-slate-900 mt-0.5">{formatDateTime(booking.startTime)}</p>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">End</p>
            <p className="font-semibold text-slate-900 mt-0.5">{formatDateTime(booking.endTime)}</p>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Booked duration</p>
            <p className="font-semibold text-slate-900 mt-0.5">{formatDuration(booking.durationMinutes)}</p>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Slots</p>
            <p className="font-semibold text-slate-900 mt-0.5">{booking.slotCount || 1}</p>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Category</p>
            <ParkingCategoryBadge category={booking.parkingCategory} slot={slot} className="mt-1" />
          </div>
          {booking.vehicleNumber && (
            <div>
              <p className="text-xs font-medium text-slate-500">Vehicle</p>
              <p className="font-mono font-semibold text-slate-900 mt-0.5">{prettyVehicle(booking.vehicleNumber)}</p>
            </div>
          )}
          {evChargingLabel && (
            <div>
              <p className="text-xs font-medium text-slate-500">EV charging</p>
              <p className="font-semibold text-emerald-700 text-xs mt-1">
                {evChargerTypeLabel ? `${evChargerTypeLabel}, ` : ''}{evChargingLabel}
              </p>
            </div>
          )}
          <div>
            <p className="text-xs font-medium text-slate-500">Payment</p>
            <p className="font-semibold text-slate-900 mt-0.5">
              {booking.paymentMethod === 'cash' ? 'Paid at exit' : `Paid via ${method}`}
              <span className="ml-1 text-xs font-normal text-slate-500">(simulated)</span>
            </p>
          </div>
        </div>

        <PaymentBreakdown breakdown={breakdown} />

        {/* Actions */}
        <div className="no-print flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
          <button
            type="button"
            onClick={() => window.print()}
            className="px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 transition-colors font-semibold text-sm inline-flex items-center justify-center gap-2"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
            </svg>
            Print receipt
          </button>
          {(onContinue || !onClose) && (
            <button
              type="button"
              onClick={handleContinue}
              className="px-5 py-2.5 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors font-semibold text-sm shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              {continueLabel || 'Continue to Dashboard'}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

export default InvoiceScreen

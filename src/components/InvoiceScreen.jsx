import { useNavigate } from 'react-router-dom'
import { useState, useEffect } from 'react'
import PaymentBreakdown from './PaymentBreakdown'
import ParkingCategoryBadge from './ParkingCategoryBadge'
import { userDatabase } from '../utils/userDatabase'
import { useStore } from '../store/useStore'
import { getEvChargingLabel, getEvChargerTypeLabel } from '../utils/parkingCategories'

function InvoiceScreen({ booking, breakdown, onClose, onContinue, userType }) {
  const navigate = useNavigate()
  const [otherUser, setOtherUser] = useState(null)
  const parkingSlots = useStore((s) => s.parkingSlots)
  const slot = booking ? parkingSlots.find((s) => s.id === booking.slotId) : null
  const evChargingLabel = slot ? getEvChargingLabel(slot) : null
  const evChargerTypeLabel = slot ? getEvChargerTypeLabel(slot) : null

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
    <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 max-w-4xl w-full max-h-[90vh] overflow-y-auto shadow-2xl mx-auto">
      {/* Header */}
      <div className="border-b border-slate-200 pb-4 mb-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Parking Invoice</h2>
            <p className="text-xs text-slate-500 mt-1 font-mono">Booking ID: {booking.id}</p>
          </div>
          <div className="text-right">
            <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">Status</p>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200 mt-1">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
              COMPLETED
            </span>
          </div>
        </div>
      </div>

      {/* Responsive Layout */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-5">
        {/* Other Party Details */}
        {otherUser && (
          <div className="bg-blue-50/70 border border-blue-200/80 rounded-xl p-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-blue-800 mb-3">
              {userType === 'owner' ? 'Driver Details' : 'Owner Details'}
            </h3>
            <div className="text-xs space-y-2.5">
              <div>
                <p className="text-blue-600">Name</p>
                <p className="font-semibold text-slate-900 text-sm mt-0.5">{otherUser.name || 'N/A'}</p>
              </div>
              <div>
                <p className="text-blue-600">Phone</p>
                <p className="font-semibold text-slate-900 text-sm mt-0.5">{otherUser.phoneNumber || 'N/A'}</p>
              </div>
            </div>
          </div>
        )}

        {/* Booking Details */}
        <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-4">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700 mb-3">Session Details</h3>
          <div className="text-xs space-y-2">
            <div>
              <p className="text-slate-500">Start</p>
              <p className="font-medium text-slate-900 mt-0.5">
                {booking.startTime ? new Date(booking.startTime).toLocaleString() : 'N/A'}
              </p>
            </div>
            <div>
              <p className="text-slate-500">End</p>
              <p className="font-medium text-slate-900 mt-0.5">
                {booking.endTime ? new Date(booking.endTime).toLocaleString() : 'N/A'}
              </p>
            </div>
            <div>
              <p className="text-slate-500">Duration</p>
              <p className="font-medium text-slate-900 mt-0.5">{booking.durationMinutes} min</p>
            </div>
            <div>
              <p className="text-slate-500">Category</p>
              <ParkingCategoryBadge category={booking.parkingCategory} className="mt-1" />
            </div>
            {evChargingLabel && (
              <div>
                <p className="text-slate-500">EV Charging</p>
                <div className="mt-1 space-y-1">
                  {evChargerTypeLabel && (
                    <span className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-700 font-medium">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
                      </svg>
                      {evChargerTypeLabel}
                    </span>
                  )}
                  <p className="font-semibold text-emerald-700 text-xs">{evChargingLabel}</p>
                </div>
              </div>
            )}
            <div>
              <p className="text-slate-500">Slot ID</p>
              <p className="font-medium text-slate-900 font-mono mt-0.5">{booking.slotId}</p>
            </div>
          </div>
        </div>

        {/* Payment Breakdown */}
        <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-2">
          <PaymentBreakdown breakdown={breakdown} />
        </div>
      </div>

      {/* Actions */}
      <div className="flex gap-3">
        <button
          onClick={handleContinue}
          className="w-full py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors font-semibold text-sm shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
        >
          Continue to Dashboard
        </button>
      </div>
    </div>
  )
}

export default InvoiceScreen

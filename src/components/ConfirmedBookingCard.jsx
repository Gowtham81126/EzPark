import { useState, useEffect } from 'react'
import { useStore, BookingStatus } from '../store/useStore'
import CancelConfirmationModal from './CancelConfirmationModal'
import ParkingCategoryBadge from './ParkingCategoryBadge'
import { userDatabase } from '../utils/userDatabase'
import { bookingSlotCount } from '../utils/bookingGrouper'
import { PAYMENT_LABELS, formatDuration, formatTime, prettyVehicle } from '../utils/formatters'

function ConfirmedBookingCard({ bookings, onVerified }) {
  const parkingSlots = useStore((s) => s.parkingSlots)
  const cancelBooking = useStore((s) => s.cancelBooking)
  const ownerVerifyOTP = useStore((s) => s.ownerVerifyOTP)
  const getDriverAverageRating = useStore((s) => s.getDriverAverageRating)
  const [otpInputs, setOtpInputs] = useState({})
  const [otpErrors, setOtpErrors] = useState({})
  const [driver, setDriver] = useState(null)
  const [cancelBookingId, setCancelBookingId] = useState(null)

  const firstBooking = bookings[0]
  const driverId = firstBooking?.driverId
  const slotId = firstBooking?.slotId
  const totalSlots = bookings.reduce((sum, b) => sum + bookingSlotCount(b), 0)

  useEffect(() => {
    const fetchDriver = async () => {
      if (driverId) {
        const driverData = await userDatabase.getUserById(driverId)
        setDriver(driverData)
      }
    }
    fetchDriver()
  }, [driverId])

  const slot = parkingSlots.find((s) => s.id === slotId)
  const slotName = slot?.name || slotId

  const handleOpenCancelModal = (bookingId) => {
    setCancelBookingId(bookingId)
  }

  const handleConfirmCancel = async () => {
    const idToCancel = cancelBookingId
    setCancelBookingId(null)
    if (!idToCancel) return
    await cancelBooking(idToCancel, 'owner_no_show')
  }

  const handleVerifyOTP = async (bookingId) => {
    const otpInput = otpInputs[bookingId]
    if (!otpInput) {
      setOtpErrors((prev) => ({ ...prev, [bookingId]: 'Please enter the OTP' }))
      return
    }

    const result = await ownerVerifyOTP(bookingId, otpInput)
    if (result.success) {
      setOtpInputs((prev) => ({ ...prev, [bookingId]: '' }))
      setOtpErrors((prev) => ({ ...prev, [bookingId]: '' }))
      if (bookings.length === 1) {
        onVerified?.()
      }
    } else {
      if (result.error === 'INVALID_OTP') {
        setOtpErrors((prev) => ({ ...prev, [bookingId]: 'Invalid OTP. Please try again.' }))
      } else {
        setOtpErrors((prev) => ({ ...prev, [bookingId]: 'Something went wrong. Please try again.' }))
      }
    }
  }

  if (!firstBooking) return null

  return (
    <div className="bg-white/95 backdrop-blur-sm border border-slate-200/90 border-l-4 border-l-emerald-500 rounded-2xl p-5 sm:p-6 shadow-sm">
      <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-100">
        <div>
          <h3 className="font-bold text-slate-900 text-lg">{slotName}</h3>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            {driver?.name || 'Driver'} &middot; {totalSlots} slot{totalSlots === 1 ? '' : 's'}
          </p>
          <ParkingCategoryBadge slot={slot} className="mt-2.5" />
        </div>
        <span className="text-xs px-3 py-1 rounded-full font-semibold bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200 flex-shrink-0">
          {BookingStatus.CONFIRMED}
        </span>
      </div>

      <div className="flex flex-col gap-4 mt-5">
        {driver && (
          <div className="bg-blue-50/70 border border-blue-200/80 rounded-xl p-4">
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
                    {Number(getDriverAverageRating(driverId)) > 0 ? getDriverAverageRating(driverId) : 'New'}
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

        {bookings.map((b, idx) => (
          <div
            key={b.id}
            className={idx > 0 ? 'border-t border-slate-200 pt-5 mt-2 space-y-4' : 'space-y-4'}
          >
            <p className="text-xs text-slate-500">
              {bookings.length > 1 ? `Booking ${idx + 1} of ${bookings.length} · ` : ''}Confirmed at {formatTime(b.confirmedAt)}
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-xl border border-slate-200 bg-white p-3.5 text-sm">
              <div>
                <p className="text-xs text-slate-500">Booked for</p>
                <p className="font-semibold text-slate-900 mt-0.5">{formatDuration(b.durationMinutes)}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Slots</p>
                <p className="font-semibold text-slate-900 mt-0.5">{bookingSlotCount(b)}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Vehicle</p>
                <p className="font-semibold text-slate-900 mt-0.5 font-mono">
                  {b.vehicleNumber ? prettyVehicle(b.vehicleNumber) : 'Not added'}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Payment</p>
                <p className="font-semibold text-slate-900 mt-0.5">{PAYMENT_LABELS[b.paymentMethod ?? 'upi']}</p>
              </div>
            </div>

            {/* OTP Input - Owner enters driver's OTP */}
            <div className="bg-slate-50 rounded-xl p-4 border border-slate-200/90">
              <p className="text-sm font-medium text-slate-700 mb-2.5">Enter entry OTP from driver</p>
              <input
                type="text"
                placeholder="••••"
                value={otpInputs[b.id] || ''}
                onChange={(e) => {
                  setOtpInputs((prev) => ({ ...prev, [b.id]: e.target.value }))
                  setOtpErrors((prev) => ({ ...prev, [b.id]: '' }))
                }}
                className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-xl text-center text-lg font-mono font-bold tracking-[0.4em] text-slate-900 placeholder:text-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                maxLength={4}
              />
              {otpErrors[b.id] && (
                <p className="text-xs sm:text-sm text-red-600 mt-2 font-medium">{otpErrors[b.id]}</p>
              )}
              <button
                onClick={() => handleVerifyOTP(b.id)}
                className="mt-3 w-full py-2.5 bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 transition-colors font-semibold text-sm shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
              >
                Verify OTP
              </button>
            </div>

            <button
              onClick={() => handleOpenCancelModal(b.id)}
              className="w-full py-2.5 rounded-xl text-sm font-semibold bg-red-50 text-red-700 border border-red-200 hover:bg-red-600 hover:text-white hover:border-red-600 transition-colors"
            >
              Cancel Booking
            </button>
          </div>
        ))}
      </div>

      <CancelConfirmationModal
        isOpen={cancelBookingId !== null}
        onConfirm={handleConfirmCancel}
        onClose={() => setCancelBookingId(null)}
        userType="owner"
      />
    </div>
  )
}

export default ConfirmedBookingCard

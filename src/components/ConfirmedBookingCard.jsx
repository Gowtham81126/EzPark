import { useState, useEffect } from 'react'
import { useStore, BookingStatus } from '../store/useStore'
import CancelConfirmationModal from './CancelConfirmationModal'
import ParkingCategoryBadge from './ParkingCategoryBadge'
import { userDatabase } from '../utils/userDatabase'
import { bookingSlotCount } from '../utils/bookingGrouper'

function ConfirmedBookingCard({ bookings }) {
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
    console.log('Cancel confirmed for booking:', idToCancel, 'Status:', BookingStatus.CONFIRMED)
    const result = await cancelBooking(idToCancel, 'owner_no_show')
    if (!result.success) {
      console.error('Cancel failed:', result.error, result.message)
    } else {
      console.log('Cancel successful for booking:', idToCancel)
    }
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

      <div className="flex flex-col md:flex-row gap-4 mt-5">
        {/* Left Column: Booking Info */}
        <div className="flex-1">
          {/* Driver Details Card */}
          {driver && (
            <div className="bg-blue-50/70 border border-blue-200/80 rounded-xl p-4 mb-5">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-blue-800 mb-3">Driver Details</h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
                <div>
                  <p className="text-xs text-blue-600">Name</p>
                  <p className="font-semibold text-slate-900 mt-0.5">{driver.name || 'N/A'}</p>
                </div>
                <div>
                  <p className="text-xs text-blue-600">Phone Number</p>
                  <p className="font-semibold text-slate-900 mt-0.5">{driver.phoneNumber || 'N/A'}</p>
                </div>
                <div>
                  <p className="text-xs text-blue-600">Rating</p>
                  <p className="font-semibold text-slate-900 mt-0.5 inline-flex items-center gap-1">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-amber-400" viewBox="0 0 20 20" fill="currentColor">
                      <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                    </svg>
                    {getDriverAverageRating(driverId)}
                  </p>
                </div>
              </div>
            </div>
          )}

          {bookings.map((b, idx) => (
            <div
              key={b.id}
              className={idx > 0 ? 'border-t border-slate-200 pt-5 mt-5' : ''}
            >
              {bookings.length > 1 && (
                <p className="text-xs font-semibold text-emerald-700 mb-2.5">
                  Booking {idx + 1} of {bookings.length} · Confirmed{' '}
                  {new Date(b.confirmedAt).toLocaleTimeString()}
                </p>
              )}
              {bookings.length === 1 && (
                <p className="text-xs text-slate-500 mb-2.5">
                  Confirmed at {new Date(b.confirmedAt).toLocaleTimeString()}
                </p>
              )}

              {/* OTP Input - Owner enters driver's OTP */}
              <div className="bg-slate-50 rounded-xl p-4 mb-3 border border-slate-200/90">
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

              {/* Cancel Button */}
              <button
                onClick={() => handleOpenCancelModal(b.id)}
                className="w-full py-2.5 rounded-xl text-sm font-semibold bg-red-50 text-red-700 border border-red-200 hover:bg-red-600 hover:text-white hover:border-red-600 transition-colors"
              >
                Cancel Booking
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Cancellation Confirmation Modal */}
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

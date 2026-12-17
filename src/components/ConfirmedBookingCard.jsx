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

  const handleConfirmCancel = () => {
    setCancelBookingId(null)
    if (!cancelBookingId) return
    console.log('Cancel confirmed for booking:', cancelBookingId, 'Status:', BookingStatus.CONFIRMED)
    const result = cancelBooking(cancelBookingId, 'owner_no_show')
    if (!result.success) {
      console.error('Cancel failed:', result.error, result.message)
    } else {
      console.log('Cancel successful for booking:', cancelBookingId)
    }
  }

  const handleVerifyOTP = (bookingId) => {
    const otpInput = otpInputs[bookingId]
    if (!otpInput) {
      setOtpErrors((prev) => ({ ...prev, [bookingId]: 'Please enter the OTP' }))
      return
    }

    const result = ownerVerifyOTP(bookingId, otpInput)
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
    <div className="bg-green-50 border border-green-200 rounded-xl p-5 hover:shadow-md transition-shadow">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-semibold text-green-800">{slotName}</h3>
          <p className="text-xs text-green-600 mt-1">
            {driver?.name || 'Driver'} &middot; {totalSlots} slot{totalSlots === 1 ? '' : 's'}
          </p>
          <ParkingCategoryBadge slot={slot} className="mt-2" />
        </div>
        <span className="text-xs px-2 py-1 rounded-full font-medium bg-green-100 text-green-700">
          {BookingStatus.CONFIRMED}
        </span>
      </div>

      <div className="flex flex-col md:flex-row gap-4 mt-4">
        {/* Left Column: Booking Info */}
        <div className="flex-1">
          {/* Driver Details Card */}
          {driver && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
              <h4 className="font-semibold text-blue-800 mb-3">Driver Details</h4>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <p className="text-blue-600">Name</p>
                  <p className="font-medium text-gray-800">{driver.name || 'N/A'}</p>
                </div>
                <div>
                  <p className="text-blue-600">Phone Number</p>
                  <p className="font-medium text-gray-800">{driver.phoneNumber || 'N/A'}</p>
                </div>
                <div>
                  <p className="text-blue-600">Rating</p>
                  <p className="font-medium text-gray-800">⭐ {getDriverAverageRating(driverId)}</p>
                </div>
              </div>
            </div>
          )}

          {bookings.map((b, idx) => (
            <div
              key={b.id}
              className={idx > 0 ? 'border-t border-green-200 pt-4 mt-4' : ''}
            >
              {bookings.length > 1 && (
                <p className="text-xs font-medium text-green-700 mb-2">
                  Booking {idx + 1} of {bookings.length} · Confirmed{' '}
                  {new Date(b.confirmedAt).toLocaleTimeString()}
                </p>
              )}
              {bookings.length === 1 && (
                <p className="text-xs text-green-600 mb-2">
                  Confirmed {new Date(b.confirmedAt).toLocaleTimeString()}
                </p>
              )}

              {/* OTP Input - Owner enters driver's OTP */}
              <div className="bg-white rounded-lg p-3 mb-3 border border-gray-200">
                <p className="text-sm text-gray-600 mb-2">Enter OTP from driver:</p>
                <input
                  type="text"
                  placeholder="Enter OTP"
                  value={otpInputs[b.id] || ''}
                  onChange={(e) => {
                    setOtpInputs((prev) => ({ ...prev, [b.id]: e.target.value }))
                    setOtpErrors((prev) => ({ ...prev, [b.id]: '' }))
                  }}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                  maxLength={4}
                />
                {otpErrors[b.id] && (
                  <p className="text-sm text-red-600 mt-2">{otpErrors[b.id]}</p>
                )}
                <button
                  onClick={() => handleVerifyOTP(b.id)}
                  className="mt-3 w-full py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium"
                >
                  Verify OTP
                </button>
              </div>

              {/* Cancel Button */}
              <button
                onClick={() => handleOpenCancelModal(b.id)}
                className="w-full py-2 rounded-lg text-sm font-medium bg-red-600 text-white hover:bg-red-700 transition-colors"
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

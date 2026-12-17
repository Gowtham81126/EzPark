import { useState, useEffect, useMemo } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useStore, BookingStatus } from '../store/useStore'
import ConfirmedBookingCard from '../components/ConfirmedBookingCard'
import { userDatabase } from '../utils/userDatabase'
import { groupBookings, groupSlotCount } from '../utils/bookingGrouper'

const bookingGroupKey = (b) => `${b.slotId}:${b.driverId}`

function OwnerConfirmedPage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const selectedKey = searchParams.get('b')
  const currentUser = useStore((s) => s.currentUser)
  const parkingSlots = useStore((s) => s.parkingSlots)
  const bookings = useStore((s) => s.bookings)
  const getDriverAverageRating = useStore((s) => s.getDriverAverageRating)
  const [driverDetails, setDriverDetails] = useState({})

  const ownerBookings = useMemo(() => (bookings || []).filter((b) => b.ownerId === currentUser?.id), [bookings, currentUser?.id])
  const confirmedBookings = useMemo(() => ownerBookings.filter((b) => b.status === BookingStatus.CONFIRMED), [ownerBookings])
  const confirmedGroups = useMemo(() => groupBookings(confirmedBookings, bookingGroupKey), [confirmedBookings])

  const getSlotName = (slotId) => {
    const slot = parkingSlots.find((s) => s.id === slotId)
    return slot?.name || slotId
  }

  // Fetch driver details for confirmed bookings
  useEffect(() => {
    const fetchDriverDetails = async () => {
      const details = {}
      for (const booking of confirmedBookings) {
        if (booking.driverId && !details[booking.driverId]) {
          const driver = await userDatabase.getUserById(booking.driverId)
          details[booking.driverId] = driver
        }
      }
      setDriverDetails(details)
    }

    fetchDriverDetails()
  }, [confirmedBookings])

  // Detail page: full-page view of one confirmed booking group
  if (selectedKey) {
    const entry = confirmedGroups.find(([k]) => k === selectedKey)
    if (entry) {
      return (
        <div className="min-h-screen bg-cover bg-center bg-no-repeat relative" style={{ backgroundImage: "url('/images/bg.png')" }}>
          <div className="absolute inset-0 bg-white/30 pointer-events-none"></div>
          <div className="max-w-6xl mx-auto px-4 py-6 relative z-10">
            <button
              onClick={() => navigate('/owner-confirmed')}
              className="mb-4 px-4 py-2 rounded-lg text-sm font-medium bg-blue-600 text-white hover:bg-blue-700 transition-colors shadow-sm"
            >
              ← Back
            </button>
            <ConfirmedBookingCard bookings={entry[1]} />
          </div>
        </div>
      )
    }
  }

  return (
    <div className="min-h-screen bg-cover bg-center bg-no-repeat relative" style={{ backgroundImage: "url('/images/bg.png')" }}>
      <div className="absolute inset-0 bg-white/30 pointer-events-none"></div>
      <div className="max-w-6xl mx-auto px-4 py-6 relative z-10">
        <button
          onClick={() => navigate('/owner')}
          className="mb-3 px-4 py-2 rounded-lg text-sm font-medium bg-blue-600 text-white hover:bg-blue-700 transition-colors shadow-sm"
        >
          ← Back
        </button>
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-gray-800">Confirmed Bookings</h2>
          <p className="text-gray-500 text-sm mt-1">Drivers who have booked but not arrived yet</p>
        </div>

        {confirmedGroups.length === 0 ? (
          <p className="text-sm text-gray-400 text-center py-6">No confirmed bookings.</p>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {confirmedGroups.map(([key, group]) => {
              const first = group[0]
              const driver = driverDetails[first.driverId]
              const slotCount = groupSlotCount(group)
              return (
                <button
                  key={key}
                  onClick={() => setSearchParams({ b: key })}
                  className="bg-white rounded-xl border border-gray-200 p-4 min-h-[160px] flex flex-col items-start gap-2 text-left hover:shadow-md hover:border-green-300 transition-all"
                >
                  <div className="flex items-center justify-between w-full">
                    <span className="w-2.5 h-2.5 rounded-full bg-green-500" />
                    <span className="text-[10px] px-2 py-0.5 rounded-full font-medium bg-green-100 text-green-700">
                      {BookingStatus.CONFIRMED}
                    </span>
                  </div>
                  <div>
                    <p className="font-semibold text-gray-800 text-sm">{driver?.name || 'Driver'}</p>
                    <p className="text-xs text-gray-500 mt-0.5">{driver?.phoneNumber || 'No phone'}</p>
                    <p className="text-[11px] text-amber-500 mt-0.5">⭐ {getDriverAverageRating(first.driverId)}</p>
                  </div>
                  <div className="mt-auto w-full">
                    <p className="text-xs font-medium text-gray-700 truncate">{getSlotName(first.slotId)}</p>
                    <p className="text-[11px] text-gray-400 mt-0.5">
                      {slotCount} slot{slotCount === 1 ? '' : 's'} · Tap for OTP →
                    </p>
                  </div>
                </button>
              )
            })}
          </div>
        )}

      </div>
    </div>
  )
}

export default OwnerConfirmedPage

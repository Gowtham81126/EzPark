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
          <div className="absolute inset-0 bg-gradient-to-br from-blue-950/10 via-sky-900/5 to-indigo-950/15 pointer-events-none" />
          <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8 relative z-10">
            <button
              onClick={() => navigate('/owner-confirmed')}
              className="mb-5 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-medium bg-white/90 text-slate-700 border border-slate-200 hover:bg-white hover:border-slate-300 transition-all shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
              </svg>
              Back
            </button>
            <ConfirmedBookingCard
              bookings={entry[1]}
              onVerified={() => navigate(`/owner-active?b=${encodeURIComponent(entry[0])}`)}
            />
          </div>
        </div>
      )
    }
  }

  return (
    <div className="min-h-screen bg-cover bg-center bg-no-repeat relative" style={{ backgroundImage: "url('/images/bg.png')" }}>
      <div className="absolute inset-0 bg-gradient-to-br from-blue-950/10 via-sky-900/5 to-indigo-950/15 pointer-events-none" />
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 relative z-10">
        <button
          onClick={() => navigate('/owner')}
          className="mb-5 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-medium bg-white/90 text-slate-700 border border-slate-200 hover:bg-white hover:border-slate-300 transition-all shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
          Back
        </button>

        <div className="mb-6">
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">Confirmed Bookings</h2>
          <p className="text-slate-700 font-medium text-sm mt-1">Drivers who have booked but not arrived yet</p>
        </div>

        {confirmedGroups.length === 0 ? (
          <div className="bg-white/95 backdrop-blur-sm rounded-2xl border border-slate-200/90 text-center py-14 px-6 shadow-sm">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <p className="text-sm font-medium text-slate-700">No confirmed bookings.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {confirmedGroups.map(([key, group]) => {
              const first = group[0]
              const driver = driverDetails[first.driverId]
              const slotCount = groupSlotCount(group)
              return (
                <button
                  key={key}
                  onClick={() => setSearchParams({ b: key })}
                  className="group bg-white/95 backdrop-blur-sm rounded-2xl border border-slate-200/90 p-5 min-h-[175px] flex flex-col items-start gap-2.5 text-left shadow-sm hover:shadow-md hover:border-emerald-300 hover:-translate-y-0.5 transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                >
                  <div className="flex items-center justify-between w-full">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 ring-4 ring-emerald-50" />
                    <span className="text-[11px] px-2.5 py-0.5 rounded-full font-semibold bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200">
                      {BookingStatus.CONFIRMED}
                    </span>
                  </div>
                  <div className="w-full">
                    <p className="font-semibold text-slate-900 text-base truncate">{driver?.name || 'Driver'}</p>
                    <p className="text-xs text-slate-500 mt-0.5">{driver?.phoneNumber || 'No phone'}</p>
                    <div className="inline-flex items-center gap-1 text-xs font-medium text-amber-700 mt-1.5 bg-amber-50 border border-amber-200/80 px-2 py-0.5 rounded-md">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3 text-amber-400" viewBox="0 0 20 20" fill="currentColor">
                        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                      </svg>
                      <span>{Number(getDriverAverageRating(first.driverId)) > 0 ? getDriverAverageRating(first.driverId) : 'New'}</span>
                    </div>
                  </div>
                  <div className="mt-auto pt-3 border-t border-slate-100 w-full">
                    <p className="text-xs font-semibold text-slate-800 truncate">{getSlotName(first.slotId)}</p>
                    <p className="text-xs text-slate-500 mt-0.5 inline-flex items-center gap-1 group-hover:text-emerald-700 transition-colors">
                      <span>{slotCount} slot{slotCount === 1 ? '' : 's'} · Tap for OTP</span>
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                      </svg>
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

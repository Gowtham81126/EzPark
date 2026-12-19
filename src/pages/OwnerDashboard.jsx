import { useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useStore, BookingStatus } from '../store/useStore'
import { sumBills } from '../utils/paymentCalculator'
import { moneyShort } from '../utils/formatters'

function OwnerDashboard() {
  const navigate = useNavigate()
  const currentUser = useStore((s) => s.currentUser)
  const bookings = useStore((s) => s.bookings)
  const parkingSlots = useStore((s) => s.parkingSlots)
  const getOwnerAverageRating = useStore((s) => s.getOwnerAverageRating)

  const ownerBookings = useMemo(
    () => (bookings || []).filter((b) => b.ownerId === currentUser?.id),
    [bookings, currentUser?.id]
  )
  const mySlots = useMemo(
    () => (parkingSlots || []).filter((s) => s.ownerId === currentUser?.id),
    [parkingSlots, currentUser?.id]
  )

  const confirmedBookingCount = ownerBookings.filter((b) => b.status === BookingStatus.CONFIRMED).length
  const activeSessionCount = ownerBookings.filter((b) =>
    [BookingStatus.ACTIVE, BookingStatus.OVERSTAYING].includes(b.status)
  ).length
  const hasOverstaying = ownerBookings.some((b) => b.status === BookingStatus.OVERSTAYING)
  const earnedTotal = useMemo(() => sumBills(ownerBookings, parkingSlots), [ownerBookings, parkingSlots])
  const avgRating = getOwnerAverageRating(currentUser?.id)
  const slotsInUse = ownerBookings
    .filter((b) => [BookingStatus.ACTIVE, BookingStatus.OVERSTAYING].includes(b.status))
    .reduce((sum, b) => sum + (b.slotCount || 1), 0)
  const capacity = mySlots.reduce((sum, s) => sum + s.totalSlots, 0)

  const menuCards = [
    {
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
      ),
      iconBg: 'bg-blue-50 text-blue-600 ring-blue-100',
      title: 'Allocated Space',
      subtitle: 'Your parking locations',
      path: '/owner-locations',
    },
    {
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
      iconBg: 'bg-emerald-50 text-emerald-600 ring-emerald-100',
      title: 'Confirmed Bookings',
      subtitle: 'Drivers waiting for entry OTP',
      path: '/owner-confirmed',
      badgeCount: confirmedBookingCount,
      badgeClass: 'bg-emerald-600 text-white',
    },
    {
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
      iconBg: 'bg-sky-50 text-sky-600 ring-sky-100',
      title: 'Active Sessions',
      subtitle: 'Drivers currently parked',
      path: '/owner-active',
      badgeCount: activeSessionCount,
      badgeClass: hasOverstaying ? 'bg-red-600 text-white' : 'bg-blue-600 text-white',
    },
    {
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
        </svg>
      ),
      iconBg: 'bg-indigo-50 text-indigo-600 ring-indigo-100',
      title: 'Booking History',
      subtitle: 'Past and completed bookings',
      path: '/owner-booking-history',
    },
  ]

  return (
    <div className="min-h-screen bg-cover bg-center bg-no-repeat relative" style={{ backgroundImage: "url('/images/bg.png')" }}>
      <div className="absolute inset-0 bg-gradient-to-br from-blue-950/10 via-sky-900/5 to-indigo-950/15 pointer-events-none" />
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 relative z-10">
        <button
          onClick={() => navigate('/main')}
          className="mb-5 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-medium bg-white/90 text-slate-700 border border-slate-200 hover:bg-white hover:border-slate-300 transition-all shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
          Back
        </button>

        <div className="mb-6 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div>
            <span className="inline-block text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200/80 px-2.5 py-0.5 rounded-full uppercase tracking-wider mb-2">
              Owner Hub
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              Welcome, {currentUser?.name}
            </h2>
            <p className="text-slate-700 font-medium text-sm mt-1">
              Manage your parking locations and track bookings
            </p>
          </div>
          <Link
            to="/create-slot"
            className="self-start sm:self-auto px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 shadow-sm transition-all inline-flex items-center gap-2"
          >
            + List a Space
          </Link>
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-7">
          <div className="bg-white/95 backdrop-blur-sm rounded-2xl border border-slate-200/90 p-4 shadow-sm">
            <p className="text-xs font-medium text-slate-500">Active Sessions</p>
            <p className={`text-2xl font-bold mt-1 tabular-nums ${hasOverstaying ? 'text-red-600' : 'text-blue-600'}`}>
              {activeSessionCount}
            </p>
            <p className="text-xs text-slate-400">{slotsInUse} of {capacity} slots in use</p>
          </div>

          <div className="bg-white/95 backdrop-blur-sm rounded-2xl border border-slate-200/90 p-4 shadow-sm">
            <p className="text-xs font-medium text-slate-500">Confirmed bookings</p>
            <p className="text-2xl font-bold mt-1 tabular-nums text-emerald-600">
              {confirmedBookingCount}
            </p>
            <p className="text-xs text-slate-400">Awaiting entry OTP</p>
          </div>

          <div className="bg-white/95 backdrop-blur-sm rounded-2xl border border-slate-200/90 p-4 shadow-sm">
            <p className="text-xs font-medium text-slate-500">Avg rating</p>
            <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
              <span className="text-amber-400">★</span> {avgRating}
            </p>
            <p className="text-xs text-slate-400">Host score</p>
          </div>

          <div className="bg-white/95 backdrop-blur-sm rounded-2xl border border-slate-200/90 p-4 shadow-sm">
            <p className="text-xs font-medium text-slate-500">Total earned</p>
            <p className="text-2xl font-bold text-emerald-600 mt-1 tabular-nums">{moneyShort(earnedTotal)}</p>
          </div>
        </div>

        {/* Navigation Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {menuCards.map((card) => (
            <button
              key={card.path}
              onClick={() => navigate(card.path)}
              className="group bg-white/95 backdrop-blur-sm rounded-2xl border border-slate-200/90 px-5 py-4 sm:py-5 w-full flex items-center gap-4 text-left shadow-sm hover:shadow-md hover:border-blue-300 hover:-translate-y-0.5 transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              <div className={`w-12 h-12 rounded-xl ring-1 flex items-center justify-center flex-shrink-0 ${card.iconBg}`}>
                {card.icon}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="block font-semibold text-slate-900 text-base group-hover:text-blue-700 transition-colors">
                    {card.title}
                  </span>
                  {card.badgeCount > 0 && (
                    <span
                      className={`inline-flex items-center justify-center min-w-[22px] h-[22px] px-1.5 rounded-full text-xs font-bold shadow-sm tabular-nums ${card.badgeClass}`}
                    >
                      {card.badgeCount > 99 ? '99+' : card.badgeCount}
                    </span>
                  )}
                </div>
                <span className="block text-xs sm:text-sm text-slate-500 mt-0.5">
                  {card.subtitle}
                </span>
              </div>
              <div className="w-8 h-8 rounded-lg bg-slate-50 group-hover:bg-blue-50 flex items-center justify-center text-slate-400 group-hover:text-blue-600 transition-colors flex-shrink-0">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                </svg>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

export default OwnerDashboard

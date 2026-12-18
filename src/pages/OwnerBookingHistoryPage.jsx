import { useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { useStore, BookingStatus } from '../store/useStore'
import RatingForm from '../components/RatingForm'
import { groupBookings } from '../utils/bookingGrouper'

const bookingGroupKey = (b) => `${b.slotId}:${b.driverId}`

const STATUS_BADGE = {
  [BookingStatus.CONFIRMED]: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  [BookingStatus.ACTIVE]: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  [BookingStatus.OVERSTAYING]: 'bg-red-50 text-red-700 border-red-200',
  [BookingStatus.COMPLETED]: 'bg-slate-100 text-slate-700 border-slate-200',
  [BookingStatus.CANCELLED]: 'bg-red-50 text-red-700 border-red-200',
  [BookingStatus.EXPIRED]: 'bg-slate-100 text-slate-600 border-slate-200',
}

const renderStatusIcon = (status) => {
  switch (status) {
    case BookingStatus.CONFIRMED:
    case BookingStatus.COMPLETED:
      return (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
        </svg>
      )
    case BookingStatus.ACTIVE:
      return (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
        </svg>
      )
    case BookingStatus.OVERSTAYING:
      return (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
        </svg>
      )
    case BookingStatus.CANCELLED:
      return (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
        </svg>
      )
    case BookingStatus.EXPIRED:
      return (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      )
    default:
      return (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2" />
        </svg>
      )
  }
}

function OwnerBookingHistoryPage() {
  const navigate = useNavigate()
  const currentUser = useStore((s) => s.currentUser)
  const parkingSlots = useStore((s) => s.parkingSlots)
  const bookings = useStore((s) => s.bookings)
  const submitRating = useStore((s) => s.submitRating)
  const [historyFilter, setHistoryFilter] = useState('all')
  const [historySort, setHistorySort] = useState('newest')
  const [showAllHistory, setShowAllHistory] = useState(false)
  const [historyPlace, setHistoryPlace] = useState(null)
  const [showRatingModal, setShowRatingModal] = useState(false)
  const [ratingBooking, setRatingBooking] = useState(null)

  const ownerBookings = useMemo(() => (bookings || []).filter((b) => b.ownerId === currentUser?.id), [bookings, currentUser?.id])
  const otherBookings = useMemo(() => {
    const filtered = ownerBookings.filter((b) => ![BookingStatus.CONFIRMED, BookingStatus.ACTIVE, BookingStatus.OVERSTAYING].includes(b.status))
    return [...filtered].sort((a, b) => {
      const dateA = new Date(a.confirmedAt || a.requestedAt || 0).getTime()
      const dateB = new Date(b.confirmedAt || b.requestedAt || 0).getTime()
      return historySort === 'newest' ? dateB - dateA : dateA - dateB
    })
  }, [ownerBookings, historySort])

  const handleOpenRating = (booking) => {
    setRatingBooking(booking)
    setShowRatingModal(true)
  }

  const handleCloseRating = () => {
    setShowRatingModal(false)
    setRatingBooking(null)
  }

  const handleSubmitRating = (ratings) => {
    if (ratingBooking) {
      submitRating(ratingBooking.id, 'owner', ratings)
      handleCloseRating()
    }
  }

  const getSlotName = (slotId) => {
    const slot = parkingSlots.find((s) => s.id === slotId)
    return slot?.name || slotId
  }

  const HISTORY_FILTERS = [
    { key: 'all', label: 'All' },
    { key: BookingStatus.COMPLETED, label: 'Completed' },
    { key: BookingStatus.CANCELLED, label: 'Cancelled' },
  ]
  const PAGE_SIZE = 5
  const filteredHistory = historyFilter === 'all'
    ? otherBookings
    : otherBookings.filter((b) => b.status === historyFilter)
  const historyGroups = groupBookings(filteredHistory, bookingGroupKey)
  const visibleGroups = showAllHistory ? historyGroups : historyGroups.slice(0, PAGE_SIZE)
  const hasMore = !showAllHistory && historyGroups.length > PAGE_SIZE

  const renderHistoryBooking = (b) => (
    <div key={b.id} className="space-y-3">
      <div className="bg-white/95 backdrop-blur-sm rounded-2xl border border-slate-200/90 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm hover:shadow-md transition-shadow">
        <div>
          <p className="font-semibold text-slate-900">
            {getSlotName(b.slotId)}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Driver: {b.driverId} &middot;{' '}
            {b.confirmedAt || b.requestedAt
              ? new Date(b.confirmedAt || b.requestedAt).toLocaleString()
              : 'Date unavailable'}
          </p>
        </div>
        <span
          className={`self-start sm:self-auto text-xs px-3 py-1.5 rounded-full font-semibold border inline-flex items-center gap-1.5 flex-shrink-0 ${
            STATUS_BADGE[b.status] || 'bg-slate-100 text-slate-700 border-slate-200'
          }`}
        >
          {renderStatusIcon(b.status)}
          <span>{b.status.replace(/_/g, ' ')}</span>
        </span>
      </div>

      {/* Rating Prompt for Completed Bookings */}
      {b.status === BookingStatus.COMPLETED && !b.ownerHasRated && (
        <div className="bg-amber-50/95 border border-amber-200 rounded-2xl p-4 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="font-semibold text-amber-900 text-sm">Rate Your Experience</p>
              <p className="text-xs text-amber-700 mt-0.5">
                Please rate the driver for this booking
              </p>
            </div>
            <button
              onClick={() => handleOpenRating(b)}
              className="self-start sm:self-auto px-4 py-2 bg-amber-600 text-white rounded-xl hover:bg-amber-700 transition-colors text-xs sm:text-sm font-semibold shadow-sm"
            >
              Rate Now
            </button>
          </div>
        </div>
      )}
    </div>
  )

  // Drill-down view: bookings for a single place + driver
  if (historyPlace) {
    const placeBookings = otherBookings.filter((b) => bookingGroupKey(b) === historyPlace)
    const first = placeBookings[0]
    return (
      <div className="min-h-screen bg-cover bg-center bg-no-repeat relative" style={{ backgroundImage: "url('/images/bg.png')" }}>
        <div className="absolute inset-0 bg-gradient-to-br from-blue-950/10 via-sky-900/5 to-indigo-950/15 pointer-events-none" />
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8 relative z-10">
          <button
            onClick={() => setHistoryPlace(null)}
            className="mb-5 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-medium bg-white/90 text-slate-700 border border-slate-200 hover:bg-white hover:border-slate-300 transition-all shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
            Back
          </button>

          <div className="mb-6">
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">Booking History</h2>
            <p className="text-slate-700 font-medium text-sm mt-1">Your past parking bookings</p>
          </div>

          <div className="bg-white/95 backdrop-blur-sm rounded-2xl border border-slate-200/90 p-4 sm:p-5 mb-5 shadow-sm">
            <h4 className="text-lg font-bold text-slate-900">
              {first ? getSlotName(first.slotId) : 'Place'}
            </h4>
            <p className="text-xs text-slate-500 mt-1">
              {first ? `Driver: ${first.driverId} · ` : ''}
              {placeBookings.length} booking{placeBookings.length !== 1 ? 's' : ''}
            </p>
          </div>

          <div className="space-y-3">
            {placeBookings.map(renderHistoryBooking)}
          </div>

          {/* Rating Form Modal */}
          {showRatingModal && ratingBooking && (
            <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
              <RatingForm
                booking={ratingBooking}
                userType="owner"
                onSubmit={handleSubmitRating}
                onClose={handleCloseRating}
              />
            </div>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-cover bg-center bg-no-repeat relative" style={{ backgroundImage: "url('/images/bg.png')" }}>
      <div className="absolute inset-0 bg-gradient-to-br from-blue-950/10 via-sky-900/5 to-indigo-950/15 pointer-events-none" />
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8 relative z-10">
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
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">Booking History</h2>
          <p className="text-slate-700 font-medium text-sm mt-1">Your past parking bookings</p>
        </div>

        {/* Filter tabs */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
          <div className="inline-flex items-center gap-1.5 bg-white/90 backdrop-blur-sm p-1 rounded-xl border border-slate-200 shadow-sm self-start">
            {HISTORY_FILTERS.map(({ key, label }) => (
              <button
                key={key}
                onClick={() => { setHistoryFilter(key); setShowAllHistory(false) }}
                className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-all ${
                  historyFilter === key
                    ? 'bg-blue-600 text-white shadow-sm font-semibold'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/70'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Sort By */}
          <div className="self-start sm:self-auto">
            <select
              value={historySort}
              onChange={(e) => setHistorySort(e.target.value)}
              className="px-3.5 py-2 rounded-xl text-xs sm:text-sm font-medium bg-white/90 backdrop-blur-sm border border-slate-200 text-slate-700 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
            </select>
          </div>
        </div>

        {otherBookings.length === 0 ? (
          <div className="bg-white/95 backdrop-blur-sm rounded-2xl border border-slate-200/90 text-center py-14 px-6 shadow-sm">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
            </div>
            <p className="text-sm font-medium text-slate-700">No booking history yet.</p>
          </div>
        ) : filteredHistory.length === 0 ? (
          <div className="bg-white/95 backdrop-blur-sm rounded-2xl border border-slate-200/90 text-center py-14 px-6 shadow-sm">
            <p className="text-sm font-medium text-slate-700">No bookings match this filter.</p>
          </div>
        ) : (
          <>
            <div className="space-y-3">
              {visibleGroups.map(([key, group]) => {
                const latestDate = group.reduce((latest, b) => {
                  const t = new Date(b.confirmedAt || b.requestedAt || 0).getTime()
                  return t > latest ? t : latest
                }, 0)
                const first = group[0]
                return (
                  <button
                    key={key}
                    onClick={() => setHistoryPlace(key)}
                    className="group w-full bg-white/95 backdrop-blur-sm rounded-2xl border border-slate-200/90 p-4 sm:p-5 flex items-center justify-between gap-4 shadow-sm hover:shadow-md hover:border-blue-300 transition-all text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900 truncate group-hover:text-blue-700 transition-colors">
                        {getSlotName(first.slotId)}
                      </p>
                      <p className="text-xs text-slate-500 mt-1">
                        Driver: {first.driverId} &middot; {group.length} booking{group.length !== 1 ? 's' : ''} &middot;{' '}
                        {latestDate
                          ? new Date(latestDate).toLocaleString()
                          : 'Date unavailable'}
                      </p>
                    </div>
                    <div className="flex items-center gap-2.5 flex-shrink-0">
                      {group.length > 1 && (
                        <span className="text-xs px-2.5 py-1 rounded-full font-semibold border bg-blue-50 text-blue-700 border-blue-200">
                          ×{group.length}
                        </span>
                      )}
                      <div className="w-8 h-8 rounded-lg bg-slate-50 group-hover:bg-blue-50 flex items-center justify-center text-slate-400 group-hover:text-blue-600 transition-colors">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                        </svg>
                      </div>
                    </div>
                  </button>
                )
              })}
            </div>

            {/* Show More / Show Less */}
            {(hasMore || showAllHistory) && (
              <div className="mt-5 text-center">
                <button
                  onClick={() => setShowAllHistory((v) => !v)}
                  className="px-5 py-2.5 rounded-xl text-sm font-semibold border border-slate-200 text-slate-700 bg-white/95 hover:bg-white hover:border-blue-300 hover:text-blue-700 shadow-sm transition-all"
                >
                  {showAllHistory
                    ? 'Show Less'
                    : `Show More (${historyGroups.length - PAGE_SIZE} more)`}
                </button>
              </div>
            )}
          </>
        )}

        {/* Rating Form Modal */}
        {showRatingModal && ratingBooking && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <RatingForm
              booking={ratingBooking}
              userType="owner"
              onSubmit={handleSubmitRating}
              onClose={handleCloseRating}
            />
          </div>
        )}
      </div>
    </div>
  )
}

export default OwnerBookingHistoryPage

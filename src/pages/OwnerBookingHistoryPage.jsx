import { useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { useStore, BookingStatus } from '../store/useStore'
import RatingForm from '../components/RatingForm'
import { groupBookings } from '../utils/bookingGrouper'

const bookingGroupKey = (b) => `${b.slotId}:${b.driverId}`

const STATUS_BADGE = {
  [BookingStatus.CONFIRMED]: 'bg-green-100 text-green-700 border-green-300',
  [BookingStatus.ACTIVE]: 'bg-emerald-100 text-emerald-700 border-emerald-300',
  [BookingStatus.OVERSTAYING]: 'bg-red-100 text-red-700 border-red-300',
  [BookingStatus.COMPLETED]: 'bg-gray-100 text-gray-600 border-gray-300',
  [BookingStatus.CANCELLED]: 'bg-red-100 text-red-600 border-red-300',
  [BookingStatus.EXPIRED]: 'bg-gray-100 text-gray-500 border-gray-300',
}

const STATUS_ICON = {
  [BookingStatus.CONFIRMED]: '✅',
  [BookingStatus.ACTIVE]: '🚗',
  [BookingStatus.OVERSTAYING]: '⚠️',
  [BookingStatus.COMPLETED]: '✨',
  [BookingStatus.CANCELLED]: '❌',
  [BookingStatus.EXPIRED]: '⏰',
}

function OwnerBookingHistoryPage() {
  const navigate = useNavigate()
  const currentUser = useStore((s) => s.currentUser)
  const parkingSlots = useStore((s) => s.parkingSlots)
  const bookings = useStore((s) => s.bookings)
  const submitRating = useStore((s) => s.submitRating)
  const [historyFilter, setHistoryFilter] = useState('all')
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
      return dateB - dateA
    })
  }, [ownerBookings])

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
      <div className="bg-white rounded-xl border border-gray-200 p-4 flex items-center justify-between hover:shadow-md transition-shadow">
        <div>
          <p className="font-medium text-gray-800">
            {getSlotName(b.slotId)}
          </p>
          <p className="text-xs text-gray-400 mt-1">
            Driver: {b.driverId} &middot;{' '}
            {b.confirmedAt || b.requestedAt
              ? new Date(b.confirmedAt || b.requestedAt).toLocaleString()
              : 'Date unavailable'}
          </p>
        </div>
        <span
          className={`text-xs px-3 py-1.5 rounded-full font-medium border flex items-center gap-1.5 ${
            STATUS_BADGE[b.status] || 'bg-gray-100 text-gray-600 border-gray-300'
          }`}
        >
          <span>{STATUS_ICON[b.status] || '📋'}</span>
          <span>{b.status.replace(/_/g, ' ')}</span>
        </span>
      </div>

      {/* Rating Prompt for Completed Bookings */}
      {b.status === BookingStatus.COMPLETED && !b.ownerHasRated && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-amber-800">Rate Your Experience</p>
              <p className="text-xs text-amber-600 mt-1">
                Please rate the driver for this booking
              </p>
            </div>
            <button
              onClick={() => handleOpenRating(b)}
              className="px-4 py-2 bg-amber-600 text-white rounded-lg hover:bg-amber-700 transition-colors text-sm font-medium"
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
        <div className="absolute inset-0 bg-white/30 pointer-events-none"></div>
        <div className="max-w-6xl mx-auto px-4 py-6 relative z-10">
          <div className="mb-6">
            <h2 className="text-2xl font-bold text-gray-800">Booking History</h2>
            <p className="text-gray-500 text-sm mt-1">Your past parking bookings</p>
          </div>
          <button
            onClick={() => setHistoryPlace(null)}
            className="mb-4 px-4 py-2 rounded-lg text-sm font-medium bg-blue-600 text-white hover:bg-blue-700 transition-colors shadow-sm"
          >
            ← Back
          </button>
          <div className="mb-4">
            <h4 className="text-lg font-semibold text-gray-800">
              {first ? getSlotName(first.slotId) : 'Place'}
            </h4>
            <p className="text-xs text-gray-400 mt-1">
              {first ? `Driver: ${first.driverId} · ` : ''}
              {placeBookings.length} booking{placeBookings.length !== 1 ? 's' : ''}
            </p>
          </div>
          <div className="space-y-3">
            {placeBookings.map(renderHistoryBooking)}
          </div>

          {/* Rating Form Modal */}
          {showRatingModal && ratingBooking && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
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
      <div className="absolute inset-0 bg-white/30 pointer-events-none"></div>
      <div className="max-w-6xl mx-auto px-4 py-6 relative z-10">
        <button
          onClick={() => navigate('/owner')}
          className="mb-3 px-4 py-2 rounded-lg text-sm font-medium bg-blue-600 text-white hover:bg-blue-700 transition-colors shadow-sm"
        >
          ← Back
        </button>
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-gray-800">Booking History</h2>
          <p className="text-gray-500 text-sm mt-1">Your past parking bookings</p>
        </div>

        {/* Filter tabs */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            {HISTORY_FILTERS.map(({ key, label }) => (
              <button
                key={key}
                onClick={() => { setHistoryFilter(key); setShowAllHistory(false) }}
                className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                  historyFilter === key
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-white text-gray-600 border-gray-300 hover:border-blue-400 hover:text-blue-600'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {otherBookings.length === 0 ? (
          <p className="text-sm text-gray-400 text-center py-6">No booking history yet.</p>
        ) : filteredHistory.length === 0 ? (
          <p className="text-sm text-gray-400 text-center py-6">No bookings match this filter.</p>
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
                    className="w-full bg-white rounded-xl border border-gray-200 p-4 flex items-center justify-between hover:shadow-md hover:border-blue-300 transition-all text-left"
                  >
                    <div>
                      <p className="font-medium text-gray-800">
                        {getSlotName(first.slotId)}
                      </p>
                      <p className="text-xs text-gray-400 mt-1">
                        Driver: {first.driverId} &middot; {group.length} booking{group.length !== 1 ? 's' : ''} &middot;{' '}
                        {latestDate
                          ? new Date(latestDate).toLocaleString()
                          : 'Date unavailable'}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {group.length > 1 && (
                        <span className="text-xs px-3 py-1.5 rounded-full font-medium border bg-blue-50 text-blue-700 border-blue-200">
                          ×{group.length}
                        </span>
                      )}
                      <span className="text-xs text-gray-400">›</span>
                    </div>
                  </button>
                )
              })}
            </div>

            {/* Show More / Show Less */}
            {(hasMore || showAllHistory) && (
              <div className="mt-4 text-center">
                <button
                  onClick={() => setShowAllHistory((v) => !v)}
                  className="px-5 py-2 rounded-lg text-sm font-medium border border-gray-300 text-gray-600 bg-white hover:bg-gray-50 hover:border-blue-400 hover:text-blue-600 transition-colors"
                >
                  {showAllHistory
                    ? `Show Less`
                    : `Show More (${historyGroups.length - PAGE_SIZE} more)`}
                </button>
              </div>
            )}
          </>
        )}

        {/* Rating Form Modal */}
        {showRatingModal && ratingBooking && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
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

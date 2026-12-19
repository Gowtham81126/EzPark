import { useState, useEffect, useMemo } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { useStore, BookingStatus } from '../store/useStore'
import RatingForm from '../components/RatingForm'
import InvoiceScreen from '../components/InvoiceScreen'
import { groupBookings } from '../utils/bookingGrouper'
import { userDatabase } from '../utils/userDatabase'
import { calculatePaymentBreakdown } from '../utils/paymentCalculator'
import { formatDateTime, money } from '../utils/formatters'

const bookingGroupKey = (b) => `${b.slotId}:${b.driverId}`

const STATUS_BADGE = {
  [BookingStatus.CONFIRMED]: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  [BookingStatus.ACTIVE]: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  [BookingStatus.OVERSTAYING]: 'bg-red-50 text-red-700 border-red-200',
  [BookingStatus.COMPLETED]: 'bg-slate-100 text-slate-700 border-slate-200',
  [BookingStatus.CANCELLED]: 'bg-red-50 text-red-700 border-red-200',
  [BookingStatus.EXPIRED]: 'bg-slate-100 text-slate-600 border-slate-200',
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
  const [ratingBooking, setRatingBooking] = useState(null)
  const [receiptBooking, setReceiptBooking] = useState(null)
  const [driverNames, setDriverNames] = useState({})

  const ownerBookings = useMemo(
    () => (bookings || []).filter((b) => b.ownerId === currentUser?.id),
    [bookings, currentUser?.id]
  )
  const otherBookings = useMemo(() => {
    const filtered = ownerBookings.filter((b) =>
      [BookingStatus.COMPLETED, BookingStatus.CANCELLED, BookingStatus.EXPIRED].includes(b.status)
    )
    return [...filtered].sort((a, b) => {
      const dateA = new Date(a.confirmedAt || a.requestedAt || 0).getTime()
      const dateB = new Date(b.confirmedAt || b.requestedAt || 0).getTime()
      return historySort === 'newest' ? dateB - dateA : dateA - dateB
    })
  }, [ownerBookings, historySort])

  useEffect(() => {
    const ids = [...new Set(otherBookings.map((b) => b.driverId).filter(Boolean))]
    Promise.all(ids.map((id) => userDatabase.getUserById(id))).then((users) => {
      const map = {}
      users.forEach((u) => {
        if (u) map[u.id] = u.name
      })
      setDriverNames(map)
    })
  }, [otherBookings])

  const slotOf = (slotId) => parkingSlots.find((s) => s.id === slotId)
  const getSlotName = (slotId) => slotOf(slotId)?.name || slotId
  const driverName = (id) => driverNames[id] || 'Driver'
  const billOf = (b) => calculatePaymentBreakdown(b, slotOf(b.slotId)).total

  const totalEarned = useMemo(
    () =>
      otherBookings
        .filter((b) => b.status === BookingStatus.COMPLETED)
        .reduce((sum, b) => sum + billOf(b), 0),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [otherBookings, parkingSlots]
  )

  const handleSubmitRating = (ratings) => {
    if (ratingBooking) {
      submitRating(ratingBooking.id, 'owner', ratings)
      setRatingBooking(null)
    }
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

  const renderHistoryBooking = (b) => {
    const needsRating = b.status === BookingStatus.COMPLETED && !b.ownerHasRated
    const given = b.driverRating
    const review = b.ownerReview

    return (
      <div key={b.id} className="bg-white/95 backdrop-blur-sm rounded-2xl border border-slate-200/90 p-4 sm:p-5 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="font-semibold text-slate-900">{getSlotName(b.slotId)}</p>
            <p className="text-xs text-slate-500 mt-1">
              Driver: {driverName(b.driverId)} · {formatDateTime(b.confirmedAt || b.requestedAt)}
            </p>
          </div>
          <span
            className={`self-start sm:self-auto text-xs px-3 py-1 rounded-full font-semibold border ${
              STATUS_BADGE[b.status] || 'bg-slate-100 text-slate-700 border-slate-200'
            }`}
          >
            {b.status.replace(/_/g, ' ')}
          </span>
        </div>

        {b.status === BookingStatus.COMPLETED && (
          <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <span className="text-lg font-extrabold text-slate-900 tabular-nums">{money(billOf(b))}</span>
              {!needsRating && given > 0 && (
                <span className="text-xs font-semibold text-amber-700 bg-amber-50 border border-amber-200/80 px-2 py-0.5 rounded-full">
                  <span className="text-amber-400">★</span> You rated {Number(given).toFixed(1)}
                </span>
              )}
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setReceiptBooking(b)}
                className="px-3.5 py-1.5 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
              >
                View receipt
              </button>
              {needsRating && (
                <button
                  type="button"
                  onClick={() => setRatingBooking(b)}
                  className="px-3.5 py-1.5 rounded-xl bg-amber-600 text-white text-xs sm:text-sm font-semibold hover:bg-amber-700 transition-colors"
                >
                  Rate Now
                </button>
              )}
            </div>
          </div>
        )}

        {needsRating && (
          <p className="mt-2 text-xs text-slate-500">
            Rate Your Experience: please rate the driver for this booking
          </p>
        )}

        {review && (
          <p className="mt-2 rounded-xl bg-slate-50 px-3 py-2 text-xs sm:text-sm text-slate-700">
            &ldquo;{review}&rdquo;
          </p>
        )}
      </div>
    )
  }

  const modals = createPortal(
    <>
      {ratingBooking && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex justify-center overflow-y-auto z-50 p-4">
          <div className="my-auto w-full max-w-md">
            <RatingForm
              booking={ratingBooking}
              userType="owner"
              onSubmit={handleSubmitRating}
              onClose={() => setRatingBooking(null)}
            />
          </div>
        </div>
      )}
      {receiptBooking && (
        <div
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex justify-center overflow-y-auto z-50 p-4"
          onClick={() => setReceiptBooking(null)}
        >
          <div className="my-auto w-full max-w-2xl" onClick={(e) => e.stopPropagation()}>
            <InvoiceScreen
              booking={receiptBooking}
              breakdown={calculatePaymentBreakdown(receiptBooking, slotOf(receiptBooking.slotId))}
              userType="owner"
              onClose={() => setReceiptBooking(null)}
            />
          </div>
        </div>
      )}
    </>,
    document.body
  )

  if (historyPlace) {
    const placeBookings = otherBookings.filter((b) => bookingGroupKey(b) === historyPlace)
    const first = placeBookings[0]
    return (
      <div className="min-h-screen bg-cover bg-center bg-no-repeat relative" style={{ backgroundImage: "url('/images/bg.png')" }}>
        <div className="absolute inset-0 bg-gradient-to-br from-blue-950/10 via-sky-900/5 to-indigo-950/15 pointer-events-none" />
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8 relative z-10">
          <button
            onClick={() => setHistoryPlace(null)}
            className="mb-5 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-medium bg-white/90 text-slate-700 border border-slate-200 hover:bg-white hover:border-slate-300 transition-all shadow-sm"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
            Back
          </button>

          <div className="mb-6">
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              {first ? getSlotName(first.slotId) : 'Booking History'}
            </h2>
            <p className="text-slate-700 font-medium text-sm mt-1">
              {first ? `Driver: ${driverName(first.driverId)} · ` : ''}
              {placeBookings.length} booking{placeBookings.length !== 1 ? 's' : ''}
            </p>
          </div>

          <div className="space-y-3">{placeBookings.map(renderHistoryBooking)}</div>
          {modals}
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
          className="mb-5 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-medium bg-white/90 text-slate-700 border border-slate-200 hover:bg-white hover:border-slate-300 transition-all shadow-sm"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
          Back
        </button>

        <div className="mb-6">
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">Booking History</h2>
          <p className="text-slate-700 font-medium text-sm mt-1">Past bookings at your spaces</p>
        </div>

        {otherBookings.length > 0 && (
          <div className="bg-white/95 backdrop-blur-sm rounded-2xl border border-slate-200/90 p-4 mb-5 shadow-sm flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-slate-500">Total earned</p>
              <p className="text-2xl font-extrabold text-slate-900 tabular-nums">{money(totalEarned)}</p>
            </div>
            <span className="text-xs font-semibold bg-slate-100 text-slate-700 px-3 py-1 rounded-full">
              {otherBookings.length} booking{otherBookings.length === 1 ? '' : 's'}
            </span>
          </div>
        )}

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

          <select
            value={historySort}
            onChange={(e) => setHistorySort(e.target.value)}
            className="self-start sm:self-auto px-3.5 py-2 rounded-xl text-xs sm:text-sm font-medium bg-white/90 backdrop-blur-sm border border-slate-200 text-slate-700 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
          </select>
        </div>

        {otherBookings.length === 0 ? (
          <div className="bg-white/95 backdrop-blur-sm rounded-2xl border border-slate-200/90 text-center py-14 px-6 shadow-sm">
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
                const pending = group.filter((b) => b.status === BookingStatus.COMPLETED && !b.ownerHasRated).length
                return (
                  <button
                    key={key}
                    onClick={() => setHistoryPlace(key)}
                    className="group w-full bg-white/95 backdrop-blur-sm rounded-2xl border border-slate-200/90 p-4 sm:p-5 flex items-center justify-between gap-4 shadow-sm hover:shadow-md hover:border-blue-300 transition-all text-left"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900 truncate group-hover:text-blue-700 transition-colors">
                        {getSlotName(first.slotId)}
                      </p>
                      <p className="text-xs text-slate-500 mt-1">
                        Driver: {driverName(first.driverId)} · {group.length} booking{group.length !== 1 ? 's' : ''} · {latestDate ? formatDateTime(new Date(latestDate).toISOString()) : 'Date unavailable'}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      {pending > 0 && (
                        <span className="text-xs px-2.5 py-0.5 rounded-full font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                          Rate {pending}
                        </span>
                      )}
                      {group.length > 1 && (
                        <span className="text-xs px-2.5 py-0.5 rounded-full font-semibold border bg-blue-50 text-blue-700 border-blue-200">
                          ×{group.length}
                        </span>
                      )}
                      <span className="text-slate-400 group-hover:text-blue-600">›</span>
                    </div>
                  </button>
                )
              })}
            </div>

            {(hasMore || showAllHistory) && (
              <div className="mt-5 text-center">
                <button
                  onClick={() => setShowAllHistory((v) => !v)}
                  className="px-5 py-2.5 rounded-xl text-sm font-semibold border border-slate-200 text-slate-700 bg-white/95 hover:bg-white hover:border-blue-300 hover:text-blue-700 shadow-sm transition-all"
                >
                  {showAllHistory ? 'Show Less' : `Show More (${historyGroups.length - PAGE_SIZE} more)`}
                </button>
              </div>
            )}
          </>
        )}
        {modals}
      </div>
    </div>
  )
}

export default OwnerBookingHistoryPage

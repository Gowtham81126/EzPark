import { useState, useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { useStore, BookingStatus } from '../store/useStore'
import RatingForm from '../components/RatingForm'
import InvoiceScreen from '../components/InvoiceScreen'

function OwnerDashboard() {
  const navigate = useNavigate()
  const currentUser = useStore((s) => s.currentUser)
  const bookings = useStore((s) => s.bookings)
  const submitRating = useStore((s) => s.submitRating)
  const getOwnerAverageRating = useStore((s) => s.getOwnerAverageRating)
  const calculatePaymentBreakdown = useStore((s) => s.calculatePaymentBreakdown)
  const markInvoiceShownToOwner = useStore((s) => s.markInvoiceShownToOwner)
  const [showRatingModal, setShowRatingModal] = useState(false)
  const [ratingBooking, setRatingBooking] = useState(null)
  const [completedBooking, setCompletedBooking] = useState(null)
  const [invoiceBreakdown, setInvoiceBreakdown] = useState(null)

  const ownerBookings = useMemo(() => (bookings || []).filter((b) => b.ownerId === currentUser?.id), [bookings, currentUser?.id])
  const confirmedBookingCount = useMemo(
    () => ownerBookings.filter((b) => b.status === BookingStatus.CONFIRMED).length,
    [ownerBookings]
  )
  const activeSessionCount = useMemo(
    () => ownerBookings.filter((b) => [BookingStatus.ACTIVE, BookingStatus.OVERSTAYING].includes(b.status)).length,
    [ownerBookings]
  )
  const hasOverstaying = useMemo(
    () => ownerBookings.some((b) => b.status === BookingStatus.OVERSTAYING),
    [ownerBookings]
  )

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

  const handleCloseInvoice = () => {
    setCompletedBooking(null)
    setInvoiceBreakdown(null)
  }

  const handleContinueToRating = () => {
    const bookingToRate = completedBooking
    setCompletedBooking(null)
    setInvoiceBreakdown(null)
    setRatingBooking(bookingToRate)
    setShowRatingModal(true)
  }

  // Monitor for completed bookings to show invoice
  useEffect(() => {
    const justCompletedBooking = ownerBookings.find(
      b => b.status === BookingStatus.COMPLETED && !b.invoiceShownToOwner
    )
    if (justCompletedBooking) {
      setCompletedBooking(justCompletedBooking)
      setInvoiceBreakdown(calculatePaymentBreakdown(justCompletedBooking.id))
      markInvoiceShownToOwner(justCompletedBooking.id)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ownerBookings])

  const avgRating = getOwnerAverageRating(currentUser?.id)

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
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8 relative z-10">
        <button
          onClick={() => navigate('/main')}
          className="mb-5 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-medium bg-white/90 text-slate-700 border border-slate-200 hover:bg-white hover:border-slate-300 transition-all shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
          Back
        </button>

        <div className="mb-6">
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

        {/* Summary Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-7">
          <div className="bg-white/95 backdrop-blur-sm rounded-2xl border border-slate-200/90 p-5 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Active Bookings</p>
              <p className="text-3xl font-bold text-blue-600 mt-1 tabular-nums">{activeSessionCount}</p>
            </div>
            <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 ring-1 ring-blue-100 flex items-center justify-center">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
          </div>

          <div className="bg-white/95 backdrop-blur-sm rounded-2xl border border-slate-200/90 p-5 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Avg Rating</p>
              <div className="mt-1 flex items-center gap-2">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-amber-400" viewBox="0 0 20 20" fill="currentColor">
                  <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                </svg>
                <p className="text-3xl font-bold text-slate-900 tabular-nums">{avgRating}</p>
              </div>
            </div>
            <span className="text-xs font-medium text-amber-700 bg-amber-50 border border-amber-200/80 px-3 py-1 rounded-full">
              Host Score
            </span>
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

        {/* Invoice Screen Modal */}
        {completedBooking && invoiceBreakdown && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <InvoiceScreen
              booking={completedBooking}
              breakdown={invoiceBreakdown}
              onClose={handleCloseInvoice}
              onContinue={handleContinueToRating}
              userType="owner"
            />
          </div>
        )}
      </div>
    </div>
  )
}

export default OwnerDashboard

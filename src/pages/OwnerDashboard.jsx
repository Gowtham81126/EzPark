import { useState, useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { useStore, BookingStatus } from '../store/useStore'
import SlotCard from '../components/SlotCard'
import RatingForm from '../components/RatingForm'
import InvoiceScreen from '../components/InvoiceScreen'
import { PARKING_CATEGORIES, PARKING_CATEGORY_OPTIONS, getParkingCategory, getParkingCategoryMeta } from '../utils/parkingCategories'

function OwnerDashboard() {
  const navigate = useNavigate()
  const currentUser = useStore((s) => s.currentUser)
  const parkingSlots = useStore((s) => s.parkingSlots)
  const bookings = useStore((s) => s.bookings)
  const submitRating = useStore((s) => s.submitRating)
  const getOwnerAverageRating = useStore((s) => s.getOwnerAverageRating)
  const calculatePaymentBreakdown = useStore((s) => s.calculatePaymentBreakdown)
  const markInvoiceShownToOwner = useStore((s) => s.markInvoiceShownToOwner)
  const loadParkingSlotsByOwner = useStore((s) => s.loadParkingSlotsByOwner)
  const [showRatingModal, setShowRatingModal] = useState(false)
  const [ratingBooking, setRatingBooking] = useState(null)
  const [completedBooking, setCompletedBooking] = useState(null)
  const [invoiceBreakdown, setInvoiceBreakdown] = useState(null)
  const [locationCategory, setLocationCategory] = useState(PARKING_CATEGORIES.REGULAR)

  // Load parking slots for this owner on mount
  useEffect(() => {
    if (currentUser?.id) {
      loadParkingSlotsByOwner(currentUser.id)
    }
  }, [currentUser?.id, loadParkingSlotsByOwner])

  const ownerBookings = useMemo(() => (bookings || []).filter((b) => b.ownerId === currentUser?.id), [bookings, currentUser?.id])
  const activeSessionCount = useMemo(
    () => ownerBookings.filter((b) => [BookingStatus.ACTIVE, BookingStatus.OVERSTAYING].includes(b.status)).length,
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

  const visibleSlots = parkingSlots.filter((slot) => getParkingCategory(slot) === locationCategory)
  const locationCategoryMeta = getParkingCategoryMeta(locationCategory)

  return (
    <div className="min-h-screen bg-cover bg-center bg-no-repeat relative" style={{ backgroundImage: "url('/images/bg.png')" }}>
      <div className="absolute inset-0 bg-white/30 pointer-events-none"></div>
      <div className="max-w-6xl mx-auto px-4 py-6 relative z-10">
        <button
          onClick={() => navigate('/main')}
          className="mb-3 px-4 py-2 rounded-lg text-sm font-medium bg-blue-600 text-white hover:bg-blue-700 transition-colors shadow-sm"
        >
          ← Back
        </button>
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-gray-800">
              Welcome, {currentUser?.name} 👋
            </h2>
            <p className="text-gray-500 text-sm mt-1">
              Manage your parking locations and track bookings
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => navigate('/owner-confirmed')}
              className="px-4 py-2 rounded-lg text-sm font-medium bg-white border border-gray-300 text-gray-600 hover:border-green-400 hover:text-green-600 transition-colors shadow-sm"
            >
              ✅ Confirmed
            </button>
            <button
              onClick={() => navigate('/owner-active')}
              className="px-4 py-2 rounded-lg text-sm font-medium bg-white border border-gray-300 text-gray-600 hover:border-emerald-400 hover:text-emerald-600 transition-colors shadow-sm"
            >
              🚗 Active Sessions
            </button>
            <button
              onClick={() => navigate('/owner-booking-history')}
              className="px-4 py-2 rounded-lg text-sm font-medium bg-white border border-gray-300 text-gray-600 hover:border-blue-400 hover:text-blue-600 transition-colors shadow-sm"
            >
              📋 Booking History
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          <div className="bg-white rounded-xl border border-gray-200 p-4">
            <p className="text-sm text-gray-400">Active Bookings</p>
            <p className="text-2xl font-bold text-primary-600">{activeSessionCount}</p>
          </div>
          <div className="bg-white rounded-xl border border-gray-200 p-4">
            <p className="text-sm text-gray-400">Avg Rating</p>
            <p className="text-2xl font-bold text-amber-600">⭐ {avgRating}</p>
          </div>
        </div>

        <div className="mb-4">
          <h3 className="text-lg font-semibold text-gray-700 mb-4">Your Locations</h3>

          {/* Category Selector */}
          <div className="grid grid-cols-2 gap-3 mb-6">
            {PARKING_CATEGORY_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                aria-pressed={locationCategory === option.value}
                onClick={() => setLocationCategory(option.value)}
                className={`rounded-xl border-2 px-4 py-3 text-left transition-all ${
                  locationCategory === option.value ? option.selectedClass : option.unselectedClass
                }`}
              >
                <span className="block text-sm font-semibold">{option.label}</span>
                <span className="mt-1 block text-xs opacity-80">{option.description}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {visibleSlots.map((slot) => (
            <SlotCard 
              key={slot.id} 
              slot={slot} 
              view="owner" 
            />
          ))}
        </div>

        {visibleSlots.length === 0 && (
          <div className="text-center py-12 text-gray-400">
            {parkingSlots.length === 0
              ? 'No parking locations available.'
              : `No ${locationCategoryMeta.label} locations.`}
          </div>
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

        {/* Invoice Screen Modal */}
        {completedBooking && invoiceBreakdown && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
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

import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useStore, BookingStatus } from '../store/useStore'
import InvoiceScreen from './InvoiceScreen'
import RatingForm from './RatingForm'

/**
 * When a session completes, shows the invoice once to each party and then asks for a rating.
 * Mounted once for all authenticated pages so the receipt appears wherever the user is.
 */
function CompletionFlow() {
  const currentUser = useStore((s) => s.currentUser)
  const bookings = useStore((s) => s.bookings)
  const calculatePaymentBreakdown = useStore((s) => s.calculatePaymentBreakdown)
  const markInvoiceShown = useStore((s) => s.markInvoiceShown)
  const markInvoiceShownToOwner = useStore((s) => s.markInvoiceShownToOwner)
  const submitRating = useStore((s) => s.submitRating)

  const [invoice, setInvoice] = useState(null)
  const [rating, setRating] = useState(null)

  const userId = currentUser?.id

  useEffect(() => {
    if (!userId || invoice || rating) return
    const done = (bookings || []).find(
      (b) =>
        b.status === BookingStatus.COMPLETED &&
        ((b.driverId === userId && !b.invoiceShownToDriver) ||
          (b.ownerId === userId && !b.invoiceShownToOwner))
    )
    if (!done) return
    const userType = done.driverId === userId && !done.invoiceShownToDriver ? 'driver' : 'owner'
    const breakdown = calculatePaymentBreakdown(done.id)
    if (!breakdown) return
    setInvoice({ booking: done, breakdown, userType })
    if (userType === 'driver') markInvoiceShown(done.id)
    else markInvoiceShownToOwner(done.id)
  }, [bookings, userId, invoice, rating, calculatePaymentBreakdown, markInvoiceShown, markInvoiceShownToOwner])

  const handleContinueToRating = () => {
    if (!invoice) return
    setRating({ booking: invoice.booking, userType: invoice.userType })
    setInvoice(null)
  }

  const handleSubmitRating = (ratings) => {
    if (rating) {
      submitRating(rating.booking.id, rating.userType, ratings)
    }
    setRating(null)
  }

  return createPortal(
    <>
      {invoice && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex justify-center overflow-y-auto z-50 p-4">
          <div className="my-auto w-full max-w-2xl">
            <InvoiceScreen
              booking={invoice.booking}
              breakdown={invoice.breakdown}
              userType={invoice.userType}
              onClose={() => setInvoice(null)}
              onContinue={handleContinueToRating}
              continueLabel="Continue to Rating"
            />
          </div>
        </div>
      )}
      {rating && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex justify-center overflow-y-auto z-50 p-4">
          <div className="my-auto w-full max-w-md">
            <RatingForm
              booking={rating.booking}
              userType={rating.userType}
              onSubmit={handleSubmitRating}
              onClose={() => setRating(null)}
            />
          </div>
        </div>
      )}
    </>,
    document.body
  )
}

export default CompletionFlow

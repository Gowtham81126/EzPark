import { useState } from 'react'

function RatingForm({ booking, userType, onSubmit, onClose }) {
  const [rating, setRating] = useState(0)
  const [hovered, setHovered] = useState(0)
  const [comment, setComment] = useState('')

  const handleSubmit = () => {
    if (rating === 0) return
    onSubmit({
      overall: rating,
      punctuality: rating,
      behavior: rating,
      reliability: rating,
      ...(comment.trim() ? { comment: comment.trim() } : {}),
    })
  }

  return (
    <div className="relative bg-white rounded-2xl border border-slate-200 p-7 sm:p-8 max-w-md w-full text-center shadow-2xl">
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-4 top-4 w-8 h-8 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center transition-colors"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      )}

      <div className="w-14 h-14 rounded-2xl bg-amber-50 border border-amber-200/80 flex items-center justify-center mx-auto mb-4 text-amber-500">
        <svg xmlns="http://www.w3.org/2000/svg" className="h-7 w-7" viewBox="0 0 20 20" fill="currentColor">
          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
        </svg>
      </div>

      <h3 className="text-xl font-bold text-slate-900 mb-1">
        Rate {userType === 'driver' ? 'the Owner' : 'the Driver'}
      </h3>
      <p className="text-slate-500 text-sm mb-6">
        How was your overall experience?
      </p>

      {/* 5-star selector */}
      <div className="flex justify-center gap-2.5 mb-3">
        {[1, 2, 3, 4, 5].map((star) => {
          const active = (hovered || rating) >= star
          return (
            <button
              key={star}
              type="button"
              onClick={() => setRating(star)}
              onMouseEnter={() => setHovered(star)}
              onMouseLeave={() => setHovered(0)}
              aria-label={`Rate ${star} star${star > 1 ? 's' : ''}`}
              aria-pressed={rating === star}
              className="p-1 transition-transform hover:scale-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 rounded-lg"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className={`h-9 w-9 transition-colors ${active ? 'text-amber-400' : 'text-slate-200'}`}
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
              </svg>
            </button>
          )
        })}
      </div>

      <p className="text-sm font-medium text-slate-600 mb-4 h-5">
        {(hovered || rating) > 0 && ['', 'Poor', 'Fair', 'Good', 'Great', 'Excellent'][hovered || rating]}
      </p>

      <textarea
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        placeholder="Add a short note (optional)"
        maxLength={240}
        rows={3}
        aria-label="Review note"
        className="w-full mb-4 rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
      />

      <button
        onClick={handleSubmit}
        disabled={rating === 0}
        className={`w-full py-3 rounded-xl text-sm font-semibold transition-all ${
          rating > 0
            ? 'bg-blue-600 text-white hover:bg-blue-700 shadow-sm'
            : 'bg-slate-100 text-slate-400 cursor-not-allowed'
        }`}
      >
        Submit Rating
      </button>
    </div>
  )
}

export default RatingForm

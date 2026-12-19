import { BookingStatus } from '../store/useStore'

const STEPS = ['Booked', 'Checked in', 'Parked', 'Checked out']

/** Where a booking is in its journey: booked, entry OTP, parked, exit OTP. */
function BookingProgress({ booking }) {
  const current =
    booking.status === BookingStatus.CONFIRMED
      ? 1
      : booking.status === BookingStatus.ACTIVE || booking.status === BookingStatus.OVERSTAYING
        ? booking.exitOTP
          ? 3
          : 2
        : booking.status === BookingStatus.COMPLETED
          ? 4
          : 0
  const overstaying = booking.status === BookingStatus.OVERSTAYING

  return (
    <ol className="flex items-start py-1" aria-label="Booking progress">
      {STEPS.map((label, i) => {
        const done = i < current
        const active = i === current
        return (
          <li key={label} className="relative flex flex-1 flex-col items-center text-center">
            {i > 0 && (
              <span
                className={`absolute right-1/2 top-3.5 h-0.5 w-full -translate-y-1/2 ${
                  done || active ? 'bg-blue-600' : 'bg-slate-200'
                }`}
              />
            )}
            <span
              aria-current={active ? 'step' : undefined}
              className={`relative z-10 flex h-7 w-7 items-center justify-center rounded-full border-2 text-xs font-bold ${
                done
                  ? 'border-blue-600 bg-blue-600 text-white'
                  : active
                    ? overstaying
                      ? 'border-red-600 bg-white text-red-600'
                      : 'border-blue-600 bg-white text-blue-600'
                    : 'border-slate-200 bg-white text-slate-400'
              }`}
            >
              {done ? (
                <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
              ) : (
                i + 1
              )}
            </span>
            <span
              className={`mt-1.5 text-[11px] font-semibold sm:text-xs ${
                done || active ? 'text-slate-900' : 'text-slate-400'
              }`}
            >
              {label}
            </span>
          </li>
        )
      })}
    </ol>
  )
}

export default BookingProgress

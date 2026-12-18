import { formatPaymentAmount } from '../utils/paymentCalculator'

function PaymentBreakdown({ breakdown, isLoading = false }) {
  if (isLoading) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-4">
        <div className="animate-pulse space-y-3">
          <div className="h-4 bg-slate-200 rounded w-1/3"></div>
          <div className="space-y-2">
            <div className="h-3 bg-slate-200 rounded"></div>
            <div className="h-3 bg-slate-200 rounded"></div>
            <div className="h-3 bg-slate-200 rounded"></div>
          </div>
        </div>
      </div>
    )
  }

  if (!breakdown) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-4 text-center text-slate-400 text-sm">
        No payment breakdown available
      </div>
    )
  }

  const { base, extra, adjustments, total, adjustmentReason, earlyExitReason, breakdown: items } = breakdown

  // Filter out adjustments from display
  const displayItems = items.filter(item => item.label !== 'Adjustments')

  return (
    <div className="bg-white rounded-xl border border-slate-200/90 p-4 sm:p-5">
      <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-700 mb-3.5">Payment Breakdown</h3>

      {/* Breakdown Items */}
      <div className="space-y-3 mb-4">
        {displayItems.map((item, index) => (
          <div key={index} className="flex justify-between items-start gap-2">
            <div className="flex-1">
              <p className="text-xs sm:text-sm font-medium text-slate-800">{item.label}</p>
              <p className="text-xs text-slate-500">{item.description}</p>
            </div>
            <p className={`text-xs sm:text-sm font-semibold tabular-nums ${item.amount < 0 ? 'text-emerald-600' : 'text-slate-900'}`}>
              {formatPaymentAmount(item.amount)}
            </p>
          </div>
        ))}
      </div>

      {/* Divider */}
      <div className="border-t border-slate-200 my-3.5"></div>

      {/* Total */}
      <div className="flex justify-between items-center">
        <p className="text-sm font-semibold text-slate-700">Total</p>
        <p className="text-xl sm:text-2xl font-bold text-slate-900 tabular-nums">{formatPaymentAmount(total)}</p>
      </div>

      {/* Adjustment Notice */}
      {adjustmentReason && (
        <div className="mt-3.5 bg-emerald-50 border border-emerald-200 rounded-xl p-3">
          <div className="flex items-start gap-2">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-emerald-600 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
            <p className="text-xs text-emerald-800">{adjustmentReason}</p>
          </div>
        </div>
      )}

      {/* Early Exit Discount Notice */}
      {earlyExitReason && (
        <div className="mt-3.5 bg-blue-50 border border-blue-200 rounded-xl p-3">
          <div className="flex items-start gap-2">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-blue-600 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M19 14l-7 7m0 0l-7-7m7 7V3" />
            </svg>
            <p className="text-xs text-blue-800">{earlyExitReason}</p>
          </div>
        </div>
      )}

      {/* Fairness Indicator */}
      {breakdown.driverArrivedOnTime !== null && (
        <div className="mt-3 flex items-center gap-2">
          <div className={`w-2 h-2 rounded-full ${breakdown.driverArrivedOnTime ? 'bg-emerald-500' : 'bg-amber-500'}`}></div>
          <p className="text-xs text-slate-600">
            Driver {breakdown.driverArrivedOnTime ? 'arrived on time' : 'arrived late'}
          </p>
        </div>
      )}
    </div>
  )
}

export default PaymentBreakdown

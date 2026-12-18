import { getParkingCategory, getParkingCategoryMeta, PARKING_CATEGORIES } from '../utils/parkingCategories'

function ParkingCategoryBadge({ slot, category, className = '' }) {
  const resolvedCategory = category || getParkingCategory(slot)
  const meta = getParkingCategoryMeta(resolvedCategory)
  const isEv = resolvedCategory === PARKING_CATEGORIES.EV_CHARGING

  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold ${meta.badgeClass} ${className}`}>
      {isEv ? (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
        </svg>
      ) : (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 17V7h4a3 3 0 010 6H9" />
        </svg>
      )}
      {meta.label}
    </span>
  )
}

export default ParkingCategoryBadge

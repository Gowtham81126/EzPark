import { getParkingCategory, getParkingCategoryMeta } from '../utils/parkingCategories'

function ParkingCategoryBadge({ slot, category, className = '' }) {
  const resolvedCategory = category || getParkingCategory(slot)
  const meta = getParkingCategoryMeta(resolvedCategory)

  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold ${meta.badgeClass} ${className}`}>
      {meta.label}
    </span>
  )
}

export default ParkingCategoryBadge

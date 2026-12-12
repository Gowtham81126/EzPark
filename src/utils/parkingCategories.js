export const PARKING_CATEGORIES = {
  REGULAR: 'regular',
  EV_CHARGING: 'ev_charging',
}

export const PARKING_CATEGORY_OPTIONS = [
  {
    value: PARKING_CATEGORIES.REGULAR,
    label: 'Regular Parking',
    description: 'Standard parking space',
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
    accentClass: 'border-blue-500',
    titleClass: 'text-blue-700',
    selectedClass: 'border-blue-500 bg-blue-50 text-blue-700',
    unselectedClass: 'border-gray-200 bg-white text-gray-600 hover:border-gray-300',
  },
  {
    value: PARKING_CATEGORIES.EV_CHARGING,
    label: 'Parking + EV Charging',
    description: 'Parking space with EV charging access',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    accentClass: 'border-emerald-500',
    titleClass: 'text-emerald-700',
    selectedClass: 'border-emerald-500 bg-emerald-50 text-emerald-700',
    unselectedClass: 'border-gray-200 bg-white text-gray-600 hover:border-gray-300',
  },
]

export const getParkingCategory = (slot) => {
  return slot?.parkingCategory === PARKING_CATEGORIES.EV_CHARGING
    ? PARKING_CATEGORIES.EV_CHARGING
    : PARKING_CATEGORIES.REGULAR
}

export const getParkingCategoryMeta = (category) => {
  return PARKING_CATEGORY_OPTIONS.find((option) => option.value === category) || PARKING_CATEGORY_OPTIONS[0]
}

export const getEvChargingLabel = (slot) => {
  const pricePerKwh = slot?.evCharging?.pricePerKwh
  if (!pricePerKwh || pricePerKwh <= 0) return null
  return `₹${pricePerKwh}/kWh`
}

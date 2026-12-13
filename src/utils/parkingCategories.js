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

// Suggested hourly rate for regular (non-EV) parking
export const SUGGESTED_PARKING_RATE = 30

// ── EV Charger / Socket Types (Tier 1 hourly pricing) ─────────────────
export const CHARGER_TYPES = [
  {
    value: '15a_16a_socket',
    label: '15A / 16A 3-Pin Socket',
    kW: 3.3,
    suggestedRate: 30,
    description: 'Up to 3.3 kW',
  },
  {
    value: 'wallbox_3_3kw',
    label: '3.3 kW Wall Box',
    kW: 3.3,
    suggestedRate: 30,
    description: '3-Pin or Industrial Socket',
  },
  {
    value: 'ac_7_4kw',
    label: '7.4 kW Single-Phase AC',
    kW: 7.4,
    suggestedRate: 70,
    description: 'Type 2 Gun',
  },
  {
    value: 'ac_11_22kw',
    label: '11 kW – 22 kW Three-Phase AC',
    kW: 22,
    suggestedRate: 150,
    description: 'Type 2 Gun',
  },
]

export const getChargerTypeMeta = (chargerType) => {
  return CHARGER_TYPES.find((c) => c.value === chargerType) || null
}

export const getParkingCategory = (slot) => {
  return slot?.parkingCategory === PARKING_CATEGORIES.EV_CHARGING
    ? PARKING_CATEGORIES.EV_CHARGING
    : PARKING_CATEGORIES.REGULAR
}

export const getParkingCategoryMeta = (category) => {
  return PARKING_CATEGORY_OPTIONS.find((option) => option.value === category) || PARKING_CATEGORY_OPTIONS[0]
}

export const isEvChargingSlot = (slot) => {
  return getParkingCategory(slot) === PARKING_CATEGORIES.EV_CHARGING
}

// Effective hourly rate = parking price + EV charging rate (EV slots only).
// This is the single source of truth for billing.
export const resolveEffectiveHourlyRate = (slot) => {
  if (!slot) return 0
  const base = slot?.price || 0
  if (isEvChargingSlot(slot)) {
    const evRate = slot?.evCharging?.hourlyRate
    if (evRate && evRate > 0) return base + evRate
  }
  return base
}

// Human label for the socket/charger type, e.g. "7.4 kW Single-Phase AC"
export const getEvChargerTypeLabel = (slot) => {
  const chargerType = slot?.evCharging?.chargerType
  if (!chargerType) return null
  const meta = getChargerTypeMeta(chargerType)
  return meta ? meta.label : chargerType
}

// EV charging rate label, e.g. "₹X/hr charging"
export const getEvChargingLabel = (slot) => {
  const rate = slot?.evCharging?.hourlyRate
  if (!rate || rate <= 0) return null
  return `₹${rate}/hr charging`
}

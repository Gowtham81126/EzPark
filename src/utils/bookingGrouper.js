export function groupBookings(bookings, keyFn) {
  const map = new Map()
  for (const b of bookings) {
    const key = keyFn(b)
    if (!map.has(key)) map.set(key, [])
    map.get(key).push(b)
  }
  return [...map.entries()]
}

export const bookingSlotCount = (b) => b.slotCount || 1

export const groupSlotCount = (group) =>
  group.reduce((sum, b) => sum + bookingSlotCount(b), 0)

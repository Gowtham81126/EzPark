export const money = (n) => `₹${Math.abs(n || 0).toFixed(2)}`

export const moneyShort = (n) => `₹${Math.round(n || 0).toLocaleString('en-IN')}`

export function formatClock(ms) {
  const totalSec = Math.max(0, Math.floor(ms / 1000))
  const h = Math.floor(totalSec / 3600)
  const m = Math.floor((totalSec % 3600) / 60)
  const s = totalSec % 60
  return [h, m, s].map((v) => v.toString().padStart(2, '0')).join(':')
}

export function formatDuration(minutes) {
  const total = Math.max(0, Math.round(minutes || 0))
  const h = Math.floor(total / 60)
  const m = total % 60
  if (h && m) return `${h}h ${m}m`
  if (h) return `${h}h`
  return `${m}m`
}

export const formatTime = (iso) =>
  iso ? new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'N/A'

export const formatDateTime = (iso) =>
  iso
    ? new Date(iso).toLocaleString([], {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : 'Date unavailable'

export const normalizeVehicle = (v) => (v || '').toUpperCase().replace(/[^A-Z0-9]/g, '')

export const prettyVehicle = (v) => {
  if (!v) return ''
  const norm = normalizeVehicle(v)
  const m = /^([A-Z]{2})(\d{1,2})([A-Z]{1,3})(\d{1,4})$/.exec(norm)
  return m ? `${m[1]} ${m[2]} ${m[3]} ${m[4]}` : v.toUpperCase()
}

export const PAYMENT_LABELS = {
  upi: 'UPI',
  card: 'Card',
  cash: 'Pay at exit',
}

export const startOfToday = () => {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  return d.getTime()
}

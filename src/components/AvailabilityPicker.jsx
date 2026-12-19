const to24 = (t) => (t.period === 'AM' ? (t.hour === 12 ? 0 : t.hour) : t.hour === 12 ? 12 : t.hour + 12)
const minutesOf = (t) => to24(t) * 60 + t.minute
const pad = (n) => n.toString().padStart(2, '0')

export const DEFAULT_AVAILABILITY = {
  choice: '24/7',
  from: { hour: 9, minute: 0, period: 'AM' },
  to: { hour: 6, minute: 0, period: 'PM' },
}

export const formatTimePart = (t) =>
  t.minute === 0 ? `${t.hour} ${t.period}` : `${t.hour}:${pad(t.minute)} ${t.period}`

export const isCustomRangeValid = (d) => minutesOf(d.from) !== minutesOf(d.to)

export function windowHours(d) {
  let mins = minutesOf(d.to) - minutesOf(d.from)
  if (mins <= 0) mins += 24 * 60
  return mins / 60
}

export function buildAvailability(d) {
  if (d.choice === '24/7') return { type: '24/7', label: '24/7' }
  if (d.choice === '6 AM – 10 PM') {
    return { type: 'fixed', label: '6 AM – 10 PM', startTime: '06:00', endTime: '22:00' }
  }
  return {
    type: 'custom',
    from: d.from,
    to: d.to,
    display: `${formatTimePart(d.from)} – ${formatTimePart(d.to)}`,
    startTime: `${pad(to24(d.from))}:${pad(d.from.minute)}`,
    endTime: `${pad(to24(d.to))}:${pad(d.to.minute)}`,
  }
}

export function draftFromAvailability(a) {
  if (!a || a.type === '24/7') return DEFAULT_AVAILABILITY
  if (a.type === 'fixed') return { ...DEFAULT_AVAILABILITY, choice: '6 AM – 10 PM' }
  return {
    choice: 'custom',
    from: a.from || DEFAULT_AVAILABILITY.from,
    to: a.to || DEFAULT_AVAILABILITY.to,
  }
}

function TimeFields({ label, value, onChange }) {
  return (
    <div>
      <p className="mb-1.5 text-xs font-semibold text-slate-600">{label}</p>
      <div className="flex items-center gap-2">
        <select
          value={value.hour}
          aria-label={`${label} hour`}
          onChange={(e) => onChange({ ...value, hour: Number(e.target.value) })}
          className="h-10 rounded-xl border border-slate-300 bg-white px-2.5 text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          {Array.from({ length: 12 }, (_, i) => i + 1).map((h) => (
            <option key={h} value={h}>
              {h}
            </option>
          ))}
        </select>
        <span className="font-bold text-slate-400">:</span>
        <select
          value={value.minute}
          aria-label={`${label} minute`}
          onChange={(e) => onChange({ ...value, minute: Number(e.target.value) })}
          className="h-10 rounded-xl border border-slate-300 bg-white px-2.5 text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          {[0, 15, 30, 45].map((m) => (
            <option key={m} value={m}>
              {pad(m)}
            </option>
          ))}
        </select>
        <div className="inline-flex rounded-xl bg-slate-100 p-1" role="group" aria-label={`${label} AM or PM`}>
          {['AM', 'PM'].map((period) => (
            <button
              key={period}
              type="button"
              aria-pressed={value.period === period}
              onClick={() => onChange({ ...value, period })}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-all ${
                value.period === period
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              {period}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

function AvailabilityPicker({ value, onChange }) {
  const choices = [
    { key: '24/7', label: '24/7' },
    { key: '6 AM – 10 PM', label: '6 AM – 10 PM' },
    { key: 'custom', label: 'Custom time range' },
  ]
  const valid = isCustomRangeValid(value)
  const startPct = (minutesOf(value.from) / 1440) * 100
  const widthPct = (windowHours(value) / 24) * 100

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Availability hours">
        {choices.map((c) => (
          <button
            key={c.key}
            type="button"
            aria-pressed={value.choice === c.key}
            onClick={() => onChange({ ...value, choice: c.key })}
            className={`inline-flex items-center gap-1.5 rounded-xl border-2 px-3.5 py-2 text-xs sm:text-sm font-semibold transition-all ${
              value.choice === c.key
                ? 'border-blue-500 bg-blue-50 text-blue-700'
                : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
            }`}
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            {c.label}
          </button>
        ))}
      </div>

      {value.choice === 'custom' && (
        <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50/80 p-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <TimeFields label="From" value={value.from} onChange={(from) => onChange({ ...value, from })} />
            <TimeFields label="To" value={value.to} onChange={(to) => onChange({ ...value, to })} />
          </div>
          <div>
            <div className="mb-1 flex justify-between text-[10px] font-medium text-slate-500">
              <span>12 AM</span>
              <span>6 AM</span>
              <span>12 PM</span>
              <span>6 PM</span>
              <span>12 AM</span>
            </div>
            <div className="relative h-2.5 overflow-hidden rounded-full bg-slate-200">
              <div
                className="absolute inset-y-0 rounded-full bg-blue-600"
                style={{ left: `${startPct}%`, width: `${Math.min(widthPct, 100 - startPct)}%` }}
              />
              {startPct + widthPct > 100 && (
                <div
                  className="absolute inset-y-0 left-0 rounded-full bg-blue-600"
                  style={{ width: `${startPct + widthPct - 100}%` }}
                />
              )}
            </div>
          </div>
          <div className="flex items-center justify-between text-sm">
            <div>
              <p className="text-xs text-slate-500">Selected window</p>
              <p className="font-semibold text-slate-900">
                {formatTimePart(value.from)} – {formatTimePart(value.to)}
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs text-slate-500">Duration</p>
              <p className="font-semibold text-blue-700">{windowHours(value).toFixed(1)}h window</p>
            </div>
          </div>
          {!valid && <p className="text-xs font-medium text-red-600">To time must be different from From time</p>}
        </div>
      )}
    </div>
  )
}

export default AvailabilityPicker

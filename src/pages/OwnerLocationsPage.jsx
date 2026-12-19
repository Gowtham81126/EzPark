import { useState, useEffect, useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useStore } from '../store/useStore'
import SlotCard from '../components/SlotCard'
import { PARKING_CATEGORIES, PARKING_CATEGORY_OPTIONS, getParkingCategory, getParkingCategoryMeta } from '../utils/parkingCategories'

function OwnerLocationsPage() {
  const navigate = useNavigate()
  const currentUser = useStore((s) => s.currentUser)
  const parkingSlots = useStore((s) => s.parkingSlots)
  const initializeParkingSlots = useStore((s) => s.initializeParkingSlots)
  const [locationCategory, setLocationCategory] = useState(PARKING_CATEGORIES.REGULAR)

  useEffect(() => {
    initializeParkingSlots()
  }, [initializeParkingSlots])

  const mine = useMemo(
    () => (parkingSlots || []).filter((slot) => slot.ownerId === currentUser?.id),
    [parkingSlots, currentUser?.id]
  )
  const visibleSlots = useMemo(
    () => mine.filter((slot) => getParkingCategory(slot) === locationCategory),
    [mine, locationCategory]
  )
  const counts = useMemo(
    () => ({
      regular: mine.filter((s) => getParkingCategory(s) === PARKING_CATEGORIES.REGULAR).length,
      ev_charging: mine.filter((s) => getParkingCategory(s) === PARKING_CATEGORIES.EV_CHARGING).length,
    }),
    [mine]
  )
  const locationCategoryMeta = getParkingCategoryMeta(locationCategory)

  return (
    <div className="min-h-screen bg-cover bg-center bg-no-repeat relative" style={{ backgroundImage: "url('/images/bg.png')" }}>
      <div className="absolute inset-0 bg-gradient-to-br from-blue-950/10 via-sky-900/5 to-indigo-950/15 pointer-events-none" />
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 relative z-10">
        <button
          onClick={() => navigate('/owner')}
          className="mb-5 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-medium bg-white/90 text-slate-700 border border-slate-200 hover:bg-white hover:border-slate-300 transition-all shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
          Back
        </button>

        <div className="mb-6 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">Your Locations</h2>
            <p className="text-slate-700 font-medium text-sm mt-1">Manage your allocated parking spaces</p>
          </div>
        </div>

        {/* Category Selector */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6">
          {PARKING_CATEGORY_OPTIONS.map((option) => {
            const isSelected = locationCategory === option.value
            const isEv = option.value === PARKING_CATEGORIES.EV_CHARGING
            const count = counts[option.value]
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setLocationCategory(option.value)}
                className={`rounded-2xl border-2 px-4 py-3.5 text-left transition-all shadow-sm hover:shadow focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 flex items-center gap-3 ${
                  isSelected ? option.selectedClass : option.unselectedClass
                }`}
              >
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
                  isEv
                    ? (isSelected ? 'bg-emerald-600 text-white' : 'bg-emerald-50 text-emerald-600')
                    : (isSelected ? 'bg-blue-600 text-white' : 'bg-blue-50 text-blue-600')
                }`}>
                  {isEv ? (
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
                    </svg>
                  ) : (
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M9 17V7h4a3 3 0 010 6H9" />
                    </svg>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold">{option.label}</span>
                  <span className="mt-0.5 block text-xs opacity-80 truncate">{option.description}</span>
                </div>
                <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-bold text-slate-800 ring-1 ring-slate-200 tabular-nums">
                  {count}
                </span>
              </button>
            )
          })}
        </div>

        {visibleSlots.length === 0 ? (
          <div className="bg-white/95 backdrop-blur-sm rounded-2xl border border-slate-200/90 text-center py-14 px-6 shadow-sm">
            <p className="text-slate-700 font-medium text-sm">
              {mine.length === 0
                ? 'No parking locations available.'
                : `No ${locationCategoryMeta.label} locations.`}
            </p>
            <p className="text-xs text-slate-500 mt-1">List a space to start receiving bookings.</p>
            <Link
              to="/create-slot"
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
            >
              + List a Space
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {visibleSlots.map((slot) => (
              <SlotCard key={slot.id} slot={slot} view="owner" />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default OwnerLocationsPage

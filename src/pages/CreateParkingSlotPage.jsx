import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useStore } from '../store/useStore'
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import AvailabilityPicker, {
  DEFAULT_AVAILABILITY,
  buildAvailability,
  isCustomRangeValid,
} from '../components/AvailabilityPicker'
import {
  PARKING_CATEGORIES,
  PARKING_CATEGORY_OPTIONS,
  CHARGER_TYPES,
  SUGGESTED_PARKING_RATE,
  getChargerTypeMeta,
} from '../utils/parkingCategories'

delete L.Icon.Default.prototype._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
})

const MAX_PHOTOS = 7
const MIN_PHOTOS = 3

const fileToDataUrl = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const img = new Image()
      img.onload = () => {
        const MAX_DIM = 1280
        const scale = Math.min(1, MAX_DIM / Math.max(img.width, img.height))
        const canvas = document.createElement('canvas')
        canvas.width = Math.round(img.width * scale)
        canvas.height = Math.round(img.height * scale)
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height)
        resolve(canvas.toDataURL('image/jpeg', 0.8))
      }
      img.onerror = reject
      img.src = reader.result
    }
    reader.onerror = reject
    reader.readAsDataURL(file)
  })

function CreateParkingSlotPage() {
  const navigate = useNavigate()
  const createParkingSlot = useStore((s) => s.createParkingSlot)
  const currentUser = useStore((s) => s.currentUser)

  const [locationName, setLocationName] = useState('')
  const [parkingCategory, setParkingCategory] = useState(PARKING_CATEGORIES.REGULAR)
  const [price, setPrice] = useState('')
  const [evChargerType, setEvChargerType] = useState('')
  const [evHourlyRate, setEvHourlyRate] = useState('')
  const [slots, setSlots] = useState('')
  const [availability, setAvailability] = useState(DEFAULT_AVAILABILITY)
  const [errors, setErrors] = useState({})
  const [geoMessage, setGeoMessage] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [step, setStep] = useState(1)
  const [photos, setPhotos] = useState([])

  const [markerPosition, setMarkerPosition] = useState(null)
  const [coordinates, setCoordinates] = useState(null)
  const mapRef = useRef(null)
  const geocodeTimerRef = useRef(null)

  useEffect(() => {
    return () => {
      if (geocodeTimerRef.current) clearTimeout(geocodeTimerRef.current)
    }
  }, [])

  const reverseGeocode = async (lat, lng) => {
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`
      )
      const data = await response.json()
      if (data.display_name) setLocationName(data.display_name)
    } catch (error) {
      console.error('Reverse geocoding error:', error)
    }
  }

  const forwardGeocode = async (address) => {
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(address)}&limit=1`
      )
      const data = await response.json()
      if (data && data.length > 0) {
        const { lat, lon } = data[0]
        const position = [parseFloat(lat), parseFloat(lon)]
        setMarkerPosition(position)
        setCoordinates({ lat: parseFloat(lat), lng: parseFloat(lon) })
        if (mapRef.current) mapRef.current.setView(position, 16)
      }
    } catch (error) {
      console.error('Forward geocoding error:', error)
    }
  }

  const MapClickHandler = () => {
    useMapEvents({
      click(e) {
        const { lat, lng } = e.latlng
        setMarkerPosition([lat, lng])
        setCoordinates({ lat, lng })
        reverseGeocode(lat, lng)
      },
    })
    return null
  }

  const handleLocateMe = () => {
    setGeoMessage(null)
    if (!navigator.geolocation) {
      setGeoMessage('Geolocation is not supported by your browser.')
      return
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords
        setMarkerPosition([latitude, longitude])
        setCoordinates({ lat: latitude, lng: longitude })
        if (mapRef.current) mapRef.current.setView([latitude, longitude], 16)
        reverseGeocode(latitude, longitude)
      },
      () => {
        setGeoMessage('Unable to get your location. Please enable location services.')
      }
    )
  }

  const handleClearMarker = () => {
    setMarkerPosition(null)
    setCoordinates(null)
    setLocationName('')
  }

  const handleLocationNameChange = (e) => {
    const value = e.target.value
    setLocationName(value)
    setErrors((prev) => ({ ...prev, locationName: '' }))

    if (geocodeTimerRef.current) clearTimeout(geocodeTimerRef.current)
    if (value.trim()) {
      geocodeTimerRef.current = setTimeout(() => {
        forwardGeocode(value)
      }, 1000)
    }
  }

  const handlePhotoSelect = async (e) => {
    const files = Array.from(e.target.files || [])
    e.target.value = ''
    const remaining = MAX_PHOTOS - photos.length
    const accepted = files.filter((f) => f.type.startsWith('image/')).slice(0, remaining)
    const urls = await Promise.all(accepted.map(fileToDataUrl))
    setPhotos((prev) => [...prev, ...urls].slice(0, MAX_PHOTOS))
    setErrors((prev) => ({ ...prev, photos: '' }))
  }

  const removePhoto = (index) => {
    setPhotos((prev) => prev.filter((_, i) => i !== index))
  }

  const validateStep = (stepNum) => {
    const newErrors = {}
    const isEv = parkingCategory === PARKING_CATEGORIES.EV_CHARGING
    if (stepNum === 1) {
      if (!locationName.trim()) newErrors.locationName = 'Location name is required'
    } else if (stepNum === 2) {
      if (!price || parseFloat(price) <= 0) newErrors.price = 'Price must be greater than 0'
      if (!slots || parseInt(slots, 10) <= 0) newErrors.slots = 'Number of slots must be greater than 0'
      if (isEv) {
        if (!evChargerType) newErrors.evChargerType = 'Please select a charger / socket type'
        if (!evHourlyRate || parseFloat(evHourlyRate) <= 0) newErrors.evHourlyRate = 'EV charging rate must be greater than 0'
      }
    } else if (stepNum === 3) {
      if (photos.length < MIN_PHOTOS) {
        newErrors.photos = `At least ${MIN_PHOTOS} photos are required (${photos.length}/${MIN_PHOTOS} added)`
      }
      if (availability.choice === 'custom' && !isCustomRangeValid(availability)) {
        newErrors.availability = 'To time must be different from From time'
      }
    }
    return newErrors
  }

  const handleNext = () => {
    const stepErrors = validateStep(step)
    if (Object.keys(stepErrors).length > 0) {
      setErrors(stepErrors)
      return
    }
    setErrors({})
    setStep((s) => Math.min(3, s + 1))
  }

  const handleBack = () => {
    setErrors({})
    setStep((s) => Math.max(1, s - 1))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const allErrors = { ...validateStep(1), ...validateStep(2), ...validateStep(3) }
    if (Object.keys(allErrors).length > 0) {
      setErrors(allErrors)
      return
    }

    setSubmitting(true)
    const isEv = parkingCategory === PARKING_CATEGORIES.EV_CHARGING
    const chargerMeta = isEv ? getChargerTypeMeta(evChargerType) : null
    const evRate = isEv ? parseFloat(evHourlyRate) : null

    const result = await createParkingSlot({
      locationName: locationName.trim(),
      parkingCategory,
      evCharging: isEv
        ? { chargerType: evChargerType, kW: chargerMeta?.kW ?? null, hourlyRate: evRate }
        : null,
      price: parseFloat(price),
      photos,
      totalSlots: parseInt(slots, 10),
      availability: buildAvailability(availability),
      ownerId: currentUser?.id,
      coordinates,
    })
    setSubmitting(false)

    if (result.success) {
      navigate('/owner-locations')
    } else {
      setErrors({ submit: result.error || 'Failed to create parking slot' })
    }
  }

  return (
    <div className="min-h-screen bg-cover bg-center bg-no-repeat flex items-center justify-center p-4 sm:p-6 relative" style={{ backgroundImage: "url('/images/bg.png')" }}>
      <div className="absolute inset-0 bg-gradient-to-br from-blue-950/10 via-sky-900/5 to-indigo-950/15 pointer-events-none" />
      <div className="w-full max-w-xl relative z-10">
        <button
          onClick={() => navigate('/main')}
          className="mb-4 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-medium bg-white/90 text-slate-700 border border-slate-200 hover:bg-white hover:border-slate-300 transition-all shadow-sm"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
          Back
        </button>

        <div className="bg-white/95 backdrop-blur-sm rounded-2xl border border-slate-200/90 shadow-lg p-6 sm:p-8">
          <div className="text-center mb-7">
            <span className="inline-block text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200/80 px-3 py-1 rounded-full uppercase tracking-wider mb-2.5">
              List Your Space
            </span>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight mb-1.5">Space Details</h1>
            <p className="text-sm text-slate-500">
              Fill in the information below to start earning from your parking space.
            </p>

            <div className="mt-5 flex items-center justify-center gap-2">
              {[1, 2, 3].map((s) => (
                <div key={s} className="flex items-center gap-2">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                    step === s
                      ? 'bg-blue-600 text-white ring-4 ring-blue-100'
                      : step > s
                        ? 'bg-emerald-500 text-white'
                        : 'bg-slate-100 text-slate-500 border border-slate-200'
                  }`}>
                    {step > s ? '✓' : s}
                  </div>
                  {s < 3 && (
                    <div className={`w-10 h-0.5 rounded-full transition-colors ${step > s ? 'bg-emerald-500' : 'bg-slate-200'}`} />
                  )}
                </div>
              ))}
            </div>
            <p className="mt-2.5 text-xs font-medium text-slate-500">
              {step === 1 ? 'Step 1: Category & Location' : step === 2 ? 'Step 2: Pricing & Slots' : 'Step 3: Availability & Photos'}
            </p>
          </div>

          {step === 1 && (
            <div className="mb-6">
              <label className="block text-sm font-semibold text-slate-800 mb-2.5">
                Parking Category <span className="text-red-500">*</span>
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {PARKING_CATEGORY_OPTIONS.map((option) => {
                  const isSelected = parkingCategory === option.value
                  return (
                    <button
                      key={option.value}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => setParkingCategory(option.value)}
                      className={`rounded-xl border-2 px-4 py-3.5 text-left transition-all flex items-start gap-3 ${
                        isSelected ? option.selectedClass : option.unselectedClass
                      }`}
                    >
                      <div>
                        <span className="block text-sm font-semibold">{option.label}</span>
                        <span className="mt-0.5 block text-xs opacity-80">{option.description}</span>
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            {step === 1 && (
              <>
                <div>
                  <label className="block text-sm font-semibold text-slate-800 mb-2">
                    Location Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={locationName}
                    onChange={handleLocationNameChange}
                    placeholder="e.g. My Driveway, Downtown Garage"
                    className={`w-full px-4 py-3 bg-white border rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all text-sm text-slate-800 placeholder:text-slate-400 ${
                      errors.locationName ? 'border-red-300 ring-1 ring-red-200' : 'border-slate-300'
                    }`}
                  />
                  {errors.locationName && (
                    <p className="mt-1.5 text-xs text-red-600 font-medium">{errors.locationName}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-800 mb-2">Map Location</label>
                  <div className="flex gap-2 mb-3">
                    <button
                      type="button"
                      onClick={handleLocateMe}
                      className="flex-1 py-2.5 px-4 bg-blue-600 text-white rounded-xl text-sm font-semibold hover:bg-blue-700 transition-all shadow-sm"
                    >
                      Locate Me
                    </button>
                    <button
                      type="button"
                      onClick={handleClearMarker}
                      className="py-2.5 px-4 bg-slate-100 text-slate-700 border border-slate-200 rounded-xl text-sm font-semibold hover:bg-slate-200 transition-all"
                    >
                      Clear
                    </button>
                  </div>

                  <div className="relative rounded-xl overflow-hidden border border-slate-200 shadow-sm">
                    <MapContainer
                      center={[13.0827, 80.2707]}
                      zoom={12}
                      style={{ height: '300px', width: '100%', zIndex: 1 }}
                      ref={mapRef}
                    >
                      <TileLayer
                        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                      />
                      <MapClickHandler />
                      {markerPosition && <Marker position={markerPosition} />}
                    </MapContainer>
                  </div>

                  {geoMessage && (
                    <p className="mt-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                      {geoMessage}
                    </p>
                  )}

                  {coordinates && (
                    <div className="mt-3 p-3 bg-slate-50 rounded-xl border border-slate-200/80">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Selected Coordinates</p>
                      <p className="text-xs sm:text-sm font-medium text-slate-800 font-mono">
                        {coordinates.lat.toFixed(6)}, {coordinates.lng.toFixed(6)}
                      </p>
                    </div>
                  )}

                  <p className="mt-2 text-xs text-slate-500">
                    Click on the map to place a pin, or use &ldquo;Locate Me&rdquo; to detect your current location.
                  </p>
                </div>
              </>
            )}

            {step === 2 && (
              <>
                <div>
                  <label className="block text-sm font-semibold text-slate-800 mb-2">
                    Price per hour (₹) <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 font-medium">₹</span>
                    <input
                      type="number"
                      value={price}
                      onChange={(e) => {
                        setPrice(e.target.value)
                        setErrors((prev) => ({ ...prev, price: '' }))
                      }}
                      placeholder="e.g. 30.00"
                      step="0.01"
                      min="0"
                      className={`w-full pl-9 pr-14 py-3 bg-white border rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all text-sm text-slate-800 ${
                        errors.price ? 'border-red-300 ring-1 ring-red-200' : 'border-slate-300'
                      }`}
                    />
                    <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs font-medium">/hr</span>
                  </div>
                  {!errors.price && (
                    <p className="mt-1.5 text-xs text-blue-700">
                      Suggested: <span className="font-semibold">₹{SUGGESTED_PARKING_RATE}/hr</span>
                    </p>
                  )}
                  {errors.price && <p className="mt-1.5 text-xs text-red-600 font-medium">{errors.price}</p>}
                </div>

                {parkingCategory === PARKING_CATEGORIES.EV_CHARGING && (
                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 sm:p-5 space-y-4">
                    <div>
                      <label className="block text-sm font-semibold text-slate-800 mb-2">
                        Charger / Socket Type <span className="text-red-500">*</span>
                      </label>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {CHARGER_TYPES.map((c) => {
                          const selected = evChargerType === c.value
                          return (
                            <button
                              key={c.value}
                              type="button"
                              aria-pressed={selected}
                              onClick={() => {
                                setEvChargerType(c.value)
                                setErrors((prev) => ({ ...prev, evChargerType: '' }))
                              }}
                              className={`rounded-xl border-2 px-3.5 py-2.5 text-left transition-all ${
                                selected
                                  ? 'border-emerald-500 bg-emerald-100/80 text-emerald-900 shadow-sm'
                                  : 'border-slate-200 bg-white text-slate-700 hover:border-emerald-300'
                              }`}
                            >
                              <span className="block text-sm font-semibold">{c.label}</span>
                              <span className="mt-0.5 block text-xs opacity-80">{c.kW} kW</span>
                            </button>
                          )
                        })}
                      </div>
                      {errors.evChargerType && (
                        <p className="mt-1.5 text-xs text-red-600 font-medium">{errors.evChargerType}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-slate-800 mb-1">
                        EV Charging Rate (₹/hr) <span className="text-red-500">*</span>
                      </label>
                      <p className="text-xs text-slate-600 mb-2">
                        Charged per hour for EV charging, on top of the parking price above.
                      </p>
                      <div className="relative">
                        <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 font-medium">₹</span>
                        <input
                          type="number"
                          value={evHourlyRate}
                          onChange={(e) => {
                            setEvHourlyRate(e.target.value)
                            setErrors((prev) => ({ ...prev, evHourlyRate: '' }))
                          }}
                          placeholder="e.g. 85"
                          step="1"
                          min="0"
                          className={`w-full pl-9 pr-14 py-2.5 bg-white border rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none text-sm text-slate-800 ${
                            errors.evHourlyRate ? 'border-red-300 ring-1 ring-red-200' : 'border-slate-300'
                          }`}
                        />
                        <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs font-medium">/hr</span>
                      </div>
                      {(() => {
                        const meta = getChargerTypeMeta(evChargerType)
                        return meta ? (
                          <p className="mt-1.5 text-xs text-emerald-700">
                            Suggested for {meta.kW} kW: <span className="font-semibold">₹{meta.suggestedRate}/hr</span>
                          </p>
                        ) : null
                      })()}
                      {errors.evHourlyRate && (
                        <p className="mt-1.5 text-xs text-red-600 font-medium">{errors.evHourlyRate}</p>
                      )}
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-sm font-semibold text-slate-800 mb-2">
                    Number of Slots <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    value={slots}
                    onChange={(e) => {
                      setSlots(e.target.value)
                      setErrors((prev) => ({ ...prev, slots: '' }))
                    }}
                    placeholder="e.g. 3"
                    min="1"
                    className={`w-full px-4 py-3 bg-white border rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-sm text-slate-800 ${
                      errors.slots ? 'border-red-300 ring-1 ring-red-200' : 'border-slate-300'
                    }`}
                  />
                  {errors.slots && <p className="mt-1.5 text-xs text-red-600 font-medium">{errors.slots}</p>}
                </div>
              </>
            )}

            {step === 3 && (
              <>
                <div>
                  <label className="block text-sm font-semibold text-slate-800 mb-2">
                    Availability Hours <span className="text-red-500">*</span>
                  </label>
                  <AvailabilityPicker value={availability} onChange={setAvailability} />
                  {errors.availability && (
                    <p className="mt-1.5 text-xs text-red-600 font-medium">{errors.availability}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                    Parking Space Photos <span className="text-red-500">*</span>
                  </label>
                  <p className="text-xs text-slate-500 mb-3">
                    Add photos of the parking space{parkingCategory === PARKING_CATEGORIES.EV_CHARGING ? ', charging area, and building' : ' and surrounding area'} — minimum {MIN_PHOTOS}, up to {MAX_PHOTOS}.
                  </p>
                  <div className="mb-3.5 rounded-xl border border-blue-200/80 bg-blue-50/70 px-3.5 py-2.5">
                    <p className="text-xs font-semibold text-blue-800 mb-1">Suggested photos:</p>
                    <ol className="text-xs text-blue-700 list-decimal list-inside space-y-0.5">
                      <li>Parking environment</li>
                      <li>Entrance gate of the parking</li>
                      <li>Side view of the parking space or another angle of the parking area</li>
                    </ol>
                  </div>

                  <div className="grid grid-cols-3 gap-3 mb-3">
                    {photos.map((src, i) => (
                      <div key={i} className="relative group aspect-square rounded-xl overflow-hidden border border-slate-200 shadow-sm">
                        <img src={src} alt={`Parking photo ${i + 1}`} className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() => removePhoto(i)}
                          className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-slate-900/75 text-white flex items-center justify-center hover:bg-red-600"
                          aria-label={`Remove photo ${i + 1}`}
                        >
                          ×
                        </button>
                      </div>
                    ))}

                    {photos.length < MAX_PHOTOS && (
                      <label className="aspect-square rounded-xl border-2 border-dashed border-slate-300 bg-slate-50/70 flex flex-col items-center justify-center text-slate-500 hover:border-blue-400 hover:bg-blue-50/50 hover:text-blue-600 cursor-pointer transition-all">
                        <span className="text-xl font-bold">+</span>
                        <span className="text-xs font-semibold">Add Photo</span>
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          onChange={handlePhotoSelect}
                          className="hidden"
                        />
                      </label>
                    )}
                  </div>

                  <p className={`text-xs font-medium ${photos.length < MIN_PHOTOS ? 'text-red-600' : 'text-emerald-700'}`}>
                    {photos.length}/{MAX_PHOTOS} photos added — minimum {MIN_PHOTOS} required
                  </p>
                  {errors.photos && <p className="mt-1 text-xs text-red-600 font-medium">{errors.photos}</p>}
                </div>
              </>
            )}

            {errors.submit && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm font-medium">
                {errors.submit}
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-3 pt-2 border-t border-slate-100">
              {step > 1 && (
                <button
                  type="button"
                  onClick={handleBack}
                  className="px-5 py-3.5 bg-slate-100 text-slate-700 rounded-xl font-semibold text-sm hover:bg-slate-200 transition-all"
                >
                  Back
                </button>
              )}
              <button
                type="button"
                onClick={() => navigate('/main')}
                className="px-5 py-3.5 bg-slate-100 text-slate-700 rounded-xl font-semibold text-sm hover:bg-slate-200 transition-all"
              >
                Cancel
              </button>
              {step < 3 ? (
                <button
                  type="button"
                  onClick={handleNext}
                  className="flex-1 py-3.5 px-6 bg-blue-600 text-white rounded-xl font-semibold text-base shadow-sm hover:bg-blue-700 transition-all"
                >
                  Next
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 py-3.5 px-6 bg-blue-600 text-white rounded-xl font-semibold text-base shadow-sm hover:bg-blue-700 transition-all disabled:opacity-60"
                >
                  {submitting ? 'Listing…' : 'List Space Now'}
                </button>
              )}
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}

export default CreateParkingSlotPage

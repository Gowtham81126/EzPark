import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useStore } from '../store/useStore'
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { PARKING_CATEGORIES, PARKING_CATEGORY_OPTIONS, CHARGER_TYPES, SUGGESTED_PARKING_RATE, getChargerTypeMeta } from '../utils/parkingCategories'

// Fix for default marker icon in Leaflet with React
delete L.Icon.Default.prototype._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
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
  const [availability, setAvailability] = useState('24/7')
  const [showCustomTimePicker, setShowCustomTimePicker] = useState(false)
  const [customTimeRange, setCustomTimeRange] = useState({
    from: { hour: 9, minute: 0, period: 'AM' },
    to: { hour: 6, minute: 0, period: 'PM' }
  })
  const [errors, setErrors] = useState({})
  const [step, setStep] = useState(1)
  const [photos, setPhotos] = useState([])
  const MAX_PHOTOS = 7
  const MIN_PHOTOS = 3

  // Map state
  const [markerPosition, setMarkerPosition] = useState(null)
  const [coordinates, setCoordinates] = useState(null)
  const mapRef = useRef(null)

  // Reverse geocoding: Get address from coordinates
  const reverseGeocode = async (lat, lng) => {
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`
      )
      const data = await response.json()
      if (data.display_name) {
        setLocationName(data.display_name)
      }
    } catch (error) {
      console.error('Reverse geocoding error:', error)
    }
  }

  // Forward geocoding: Get coordinates from address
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
        if (mapRef.current) {
          mapRef.current.setView(position, 16)
        }
      }
    } catch (error) {
      console.error('Forward geocoding error:', error)
    }
  }

  // Handle map click for manual pin placement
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

  // Handle "Locate Me" button click
  const handleLocateMe = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords
          setMarkerPosition([latitude, longitude])
          setCoordinates({ lat: latitude, lng: longitude })
          if (mapRef.current) {
            mapRef.current.setView([latitude, longitude], 16)
          }
          reverseGeocode(latitude, longitude)
        },
        (error) => {
          console.error('Geolocation error:', error)
          alert('Unable to get your location. Please enable location services.')
        }
      )
    } else {
      alert('Geolocation is not supported by your browser.')
    }
  }

  // Handle clearing the marker
  const handleClearMarker = () => {
    setMarkerPosition(null)
    setCoordinates(null)
    setLocationName('')
  }

  // Handle location name input change with debounced geocoding
  let geocodeTimeout
  const handleLocationNameChange = (e) => {
    const value = e.target.value
    setLocationName(value)
    setErrors((prev) => ({ ...prev, locationName: '' }))

    // Debounced forward geocoding
    clearTimeout(geocodeTimeout)
    if (value.trim()) {
      geocodeTimeout = setTimeout(() => {
        forwardGeocode(value)
      }, 1000)
    }
  }

  // Helper function to convert 12-hour format to 24-hour format
  const to24Hour = (hour, minute, period) => {
    let hour24 = hour
    if (period === 'AM') {
      hour24 = hour === 12 ? 0 : hour
    } else {
      hour24 = hour === 12 ? 12 : hour + 12
    }
    return { hour: hour24, minute }
  }

  // Helper function to format time for display
  const formatTime = (hour, minute, period) => {
    if (minute === 0) {
      return `${hour} ${period}`
    }
    return `${hour}:${minute.toString().padStart(2, '0')} ${period}`
  }

  // Calculate duration in hours
  const calculateDuration = () => {
    const from24 = to24Hour(customTimeRange.from.hour, customTimeRange.from.minute, customTimeRange.from.period)
    const to24 = to24Hour(customTimeRange.to.hour, customTimeRange.to.minute, customTimeRange.to.period)
    const fromMinutes = from24.hour * 60 + from24.minute
    const toMinutes = to24.hour * 60 + to24.minute
    let durationMinutes = toMinutes - fromMinutes
    if (durationMinutes <= 0) durationMinutes += 24 * 60 // Handle overnight ranges
    return (durationMinutes / 60).toFixed(1)
  }

  // Validate custom time range
  const validateCustomTimeRange = () => {
    const from24 = to24Hour(customTimeRange.from.hour, customTimeRange.from.minute, customTimeRange.from.period)
    const to24 = to24Hour(customTimeRange.to.hour, customTimeRange.to.minute, customTimeRange.to.period)
    const fromMinutes = from24.hour * 60 + from24.minute
    const toMinutes = to24.hour * 60 + to24.minute
    return fromMinutes !== toMinutes // Allow overnight ranges (from > to)
  }

  // Handle custom time range selection
  const handleCustomTimeRangeClick = () => {
    if (availability === 'custom') {
      setShowCustomTimePicker(!showCustomTimePicker)
    } else {
      setAvailability('custom')
      setShowCustomTimePicker(true)
    }
  }

  // Compress an image file to a JPEG data URL (max 1280px) for localStorage storage
  const fileToDataUrl = (file) => new Promise((resolve, reject) => {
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

  // Per-step validation before moving to the next step
  const validateStep = (stepNum) => {
    const newErrors = {}
    const isEv = parkingCategory === PARKING_CATEGORIES.EV_CHARGING
    if (stepNum === 1) {
      if (!locationName.trim()) {
        newErrors.locationName = 'Location name is required'
      }
    } else if (stepNum === 2) {
      if (!price || parseFloat(price) <= 0) {
        newErrors.price = 'Price must be greater than 0'
      }
      if (!slots || parseInt(slots) <= 0) {
        newErrors.slots = 'Number of slots must be greater than 0'
      }
      if (isEv) {
        if (!evChargerType) {
          newErrors.evChargerType = 'Please select a charger / socket type'
        }
        if (!evHourlyRate || parseFloat(evHourlyRate) <= 0) {
          newErrors.evHourlyRate = 'EV charging rate must be greater than 0'
        }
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

  const handleCancel = () => {
    navigate('/main')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const newErrors = {}

    if (!locationName.trim()) {
      newErrors.locationName = 'Location name is required'
    }
    const isEv = parkingCategory === PARKING_CATEGORIES.EV_CHARGING
    if (!price || parseFloat(price) <= 0) {
      newErrors.price = 'Price must be greater than 0'
    }
    if (!slots || parseInt(slots) <= 0) {
      newErrors.slots = 'Number of slots must be greater than 0'
    }
    if (isEv) {
      if (!evChargerType) {
        newErrors.evChargerType = 'Please select a charger / socket type'
      }
      if (!evHourlyRate || parseFloat(evHourlyRate) <= 0) {
        newErrors.evHourlyRate = 'EV charging rate must be greater than 0'
      }
    }
    if (photos.length < MIN_PHOTOS) {
      newErrors.photos = `At least ${MIN_PHOTOS} photos are required (${photos.length}/${MIN_PHOTOS} added)`
    }

    // Validate custom time range
    if (availability === 'custom' && !validateCustomTimeRange()) {
      newErrors.availability = 'To time must be different from From time'
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors)
      return
    }

    // Prepare availability data with proper structure
    let availabilityData
    if (availability === '24/7') {
      availabilityData = {
        type: '24/7',
        label: '24/7'
      }
    } else if (availability === '6 AM – 10 PM') {
      availabilityData = {
        type: 'fixed',
        label: '6 AM – 10 PM',
        startTime: '06:00',
        endTime: '22:00'
      }
    } else if (availability === 'custom') {
      // Convert custom time range to 24-hour format
      const to24Hour = (hour, minute, period) => {
        let hour24 = hour
        if (period === 'AM') {
          hour24 = hour === 12 ? 0 : hour
        } else {
          hour24 = hour === 12 ? 12 : hour + 12
        }
        return { hour: hour24, minute }
      }

      const start24 = to24Hour(customTimeRange.from.hour, customTimeRange.from.minute, customTimeRange.from.period)
      const end24 = to24Hour(customTimeRange.to.hour, customTimeRange.to.minute, customTimeRange.to.period)

      availabilityData = {
        type: 'custom',
        from: customTimeRange.from,
        to: customTimeRange.to,
        display: `${formatTime(customTimeRange.from.hour, customTimeRange.from.minute, customTimeRange.from.period)} – ${formatTime(customTimeRange.to.hour, customTimeRange.to.minute, customTimeRange.to.period)}`,
        startTime: `${start24.hour.toString().padStart(2, '0')}:${start24.minute.toString().padStart(2, '0')}`,
        endTime: `${end24.hour.toString().padStart(2, '0')}:${end24.minute.toString().padStart(2, '0')}`
      }
    }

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
      totalSlots: parseInt(slots),
      availability: availabilityData,
      ownerId: currentUser?.id,
      coordinates: coordinates,
    })

    if (result.success) {
      navigate('/owner')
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
          className="mb-4 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-medium bg-white/90 text-slate-700 border border-slate-200 hover:bg-white hover:border-slate-300 transition-all shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
          Back
        </button>

        <div className="bg-white/95 backdrop-blur-sm rounded-2xl border border-slate-200/90 shadow-lg p-6 sm:p-8">
          {/* Page Title */}
          <div className="text-center mb-7">
            <span className="inline-block text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200/80 px-3 py-1 rounded-full uppercase tracking-wider mb-2.5">
              List Your Space
            </span>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight mb-1.5">Space Details</h1>
            <p className="text-sm text-slate-500">
              Fill in the information below to start earning from your parking space.
            </p>

            {/* Step indicator */}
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
                    {step > s ? (
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                    ) : s}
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

          {/* Parking Category — Step 1 */}
          {step === 1 && (
          <div className="mb-6">
            <label className="block text-sm font-semibold text-slate-800 mb-2.5">
              Parking Category <span className="text-red-500">*</span>
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {PARKING_CATEGORY_OPTIONS.map((option) => {
                const isSelected = parkingCategory === option.value
                const isEv = option.value === PARKING_CATEGORIES.EV_CHARGING
                return (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setParkingCategory(option.value)}
                    className={`rounded-xl border-2 px-4 py-3.5 text-left transition-all flex items-start gap-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                      isSelected ? option.selectedClass : option.unselectedClass
                    }`}
                  >
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5 ${
                      isEv
                        ? (isSelected ? 'bg-emerald-600 text-white' : 'bg-emerald-50 text-emerald-600')
                        : (isSelected ? 'bg-blue-600 text-white' : 'bg-blue-50 text-blue-600')
                    }`}>
                      {isEv ? (
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
                        </svg>
                      ) : (
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M9 17V7h4a3 3 0 010 6H9" />
                        </svg>
                      )}
                    </div>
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
            {/* Location Name + Map — Step 1 */}
            {step === 1 && (
            <>
            {/* Location Name */}
            <div>
              <label className="block text-sm font-semibold text-slate-800 mb-2">
                Location Name <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                </span>
                <input
                  type="text"
                  value={locationName}
                  onChange={handleLocationNameChange}
                  placeholder="e.g. My Driveway, Downtown Garage"
                  className={`w-full pl-10 pr-4 py-3 bg-white border rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all text-sm text-slate-800 placeholder:text-slate-400 ${
                    errors.locationName ? 'border-red-300 ring-1 ring-red-200' : 'border-slate-300'
                  }`}
                />
              </div>
              {errors.locationName && (
                <p className="mt-1.5 text-xs text-red-600 font-medium">{errors.locationName}</p>
              )}
            </div>

            {/* Map Section */}
            <div>
              <label className="block text-sm font-semibold text-slate-800 mb-2">
                Map Location
              </label>

              {/* Map Controls */}
              <div className="flex gap-2 mb-3">
                <button
                  type="button"
                  onClick={handleLocateMe}
                  className="flex-1 py-2.5 px-4 bg-blue-600 text-white rounded-xl text-sm font-semibold hover:bg-blue-700 transition-all shadow-sm inline-flex items-center justify-center gap-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <circle cx="12" cy="12" r="3" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 2v3m0 14v3m10-10h-3M5 12H2" />
                  </svg>
                  Locate Me
                </button>
                <button
                  type="button"
                  onClick={handleClearMarker}
                  className="py-2.5 px-4 bg-slate-100 text-slate-700 border border-slate-200 rounded-xl text-sm font-semibold hover:bg-slate-200 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
                >
                  Clear
                </button>
              </div>

              {/* Map Container */}
              <div className="relative rounded-xl overflow-hidden border border-slate-200 shadow-sm">
                <MapContainer
                  center={[13.0827, 80.2707]} // Chennai, India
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

              {/* Coordinates Display */}
              {coordinates && (
                <div className="mt-3 p-3 bg-slate-50 rounded-xl border border-slate-200/80 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-blue-600 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Selected Coordinates</p>
                      <p className="text-xs sm:text-sm font-medium text-slate-800 font-mono">
                        {coordinates.lat.toFixed(6)}, {coordinates.lng.toFixed(6)}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              <p className="mt-2 text-xs text-slate-500">
                Click on the map to place a pin, or use "Locate Me" to detect your current location.
              </p>
            </div>
            </>
            )}

            {/* Price, EV Charging + Slots — Step 2 */}
            {step === 2 && (
            <>
            {/* Price per Hour */}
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
                  className={`w-full pl-9 pr-14 py-3 bg-white border rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all text-sm text-slate-800 placeholder:text-slate-400 ${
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

            {/* EV Charging — charger type + EV charging rate (only for EV category) */}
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
                          className={`rounded-xl border-2 px-3.5 py-2.5 text-left transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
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
                      className={`w-full pl-9 pr-14 py-2.5 bg-white border rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all text-sm text-slate-800 placeholder:text-slate-400 ${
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

            {/* Number of Slots */}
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
                className={`w-full px-4 py-3 bg-white border rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all text-sm text-slate-800 placeholder:text-slate-400 ${
                  errors.slots ? 'border-red-300 ring-1 ring-red-200' : 'border-slate-300'
                }`}
              />
              {errors.slots && <p className="mt-1.5 text-xs text-red-600 font-medium">{errors.slots}</p>}
            </div>
            </>
            )}

            {/* Availability + Photos — Step 3 */}
            {step === 3 && (
            <>
            {/* Availability Hours */}
            <div>
              <label className="block text-sm font-semibold text-slate-800 mb-2">
                Availability Hours <span className="text-red-500">*</span>
              </label>

              <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200/90">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                  <span>Quick Select</span>
                </div>

                <div className="space-y-2.5">
                  {/* 24/7 Option */}
                  <button
                    type="button"
                    onClick={() => setAvailability('24/7')}
                    className={`w-full py-3 px-4 rounded-xl text-sm font-semibold transition-all ${
                      availability === '24/7'
                        ? 'bg-blue-50 border-2 border-blue-500 text-blue-700 shadow-sm'
                        : 'bg-white border-2 border-slate-200 text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    24/7
                  </button>

                  {/* 6 AM – 10 PM Option */}
                  <button
                    type="button"
                    onClick={() => setAvailability('6 AM – 10 PM')}
                    className={`w-full py-3 px-4 rounded-xl text-sm font-semibold transition-all ${
                      availability === '6 AM – 10 PM'
                        ? 'bg-blue-50 border-2 border-blue-500 text-blue-700 shadow-sm'
                        : 'bg-white border-2 border-slate-200 text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    6 AM – 10 PM
                  </button>

                  {/* Custom Time Range */}
                  <button
                    type="button"
                    onClick={handleCustomTimeRangeClick}
                    className={`w-full py-3 px-4 rounded-xl text-sm font-semibold transition-all inline-flex items-center justify-center gap-2 ${
                      availability === 'custom'
                        ? 'bg-blue-50 border-2 border-blue-500 text-blue-700 shadow-sm'
                        : 'bg-white border-2 border-slate-200 text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <span>Custom time range</span>
                    <svg xmlns="http://www.w3.org/2000/svg" className={`h-4 w-4 transition-transform ${showCustomTimePicker ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                    </svg>
                  </button>

                  {/* Expanded Time Picker */}
                  {showCustomTimePicker && availability === 'custom' && (
                    <div className="mt-3 p-4 bg-white rounded-xl border border-slate-200 shadow-sm space-y-5">
                      {/* FROM TIME */}
                      <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2.5">From</label>
                        <div className="flex flex-col sm:flex-row gap-3">
                          {/* Hour Grid */}
                          <div className="flex-1">
                            <div className="grid grid-cols-4 gap-1.5">
                              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((hour) => (
                                <button
                                  key={`from-${hour}`}
                                  type="button"
                                  onClick={() => setCustomTimeRange(prev => ({
                                    ...prev,
                                    from: { ...prev.from, hour }
                                  }))}
                                  className={`py-2 px-2.5 rounded-lg text-sm font-semibold transition-all ${
                                    customTimeRange.from.hour === hour
                                      ? 'bg-blue-600 text-white shadow-sm'
                                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                                  }`}
                                >
                                  {hour}
                                </button>
                              ))}
                            </div>
                          </div>

                          <div className="flex sm:flex-col gap-2">
                            {/* Minute Dropdown */}
                            <div className="flex-1 sm:w-20">
                              <select
                                value={customTimeRange.from.minute}
                                onChange={(e) => setCustomTimeRange(prev => ({
                                  ...prev,
                                  from: { ...prev.from, minute: parseInt(e.target.value) }
                                }))}
                                className="w-full py-2 px-3 rounded-lg text-sm font-semibold border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                              >
                                {[0, 15, 30, 45].map((minute) => (
                                  <option key={minute} value={minute}>
                                    {minute.toString().padStart(2, '0')}
                                  </option>
                                ))}
                              </select>
                            </div>

                            {/* AM/PM Toggle */}
                            <div className="flex sm:flex-col gap-1.5">
                              <button
                                type="button"
                                onClick={() => setCustomTimeRange(prev => ({
                                  ...prev,
                                  from: { ...prev.from, period: 'AM' }
                                }))}
                                className={`py-2 px-3.5 rounded-lg text-xs font-semibold transition-all ${
                                  customTimeRange.from.period === 'AM'
                                    ? 'bg-blue-600 text-white shadow-sm'
                                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                                }`}
                              >
                                AM
                              </button>
                              <button
                                type="button"
                                onClick={() => setCustomTimeRange(prev => ({
                                  ...prev,
                                  from: { ...prev.from, period: 'PM' }
                                }))}
                                className={`py-2 px-3.5 rounded-lg text-xs font-semibold transition-all ${
                                  customTimeRange.from.period === 'PM'
                                    ? 'bg-blue-600 text-white shadow-sm'
                                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                                }`}
                              >
                                PM
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* TO TIME */}
                      <div className="pt-4 border-t border-slate-100">
                        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2.5">To</label>
                        <div className="flex flex-col sm:flex-row gap-3">
                          {/* Hour Grid */}
                          <div className="flex-1">
                            <div className="grid grid-cols-4 gap-1.5">
                              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((hour) => (
                                <button
                                  key={`to-${hour}`}
                                  type="button"
                                  onClick={() => setCustomTimeRange(prev => ({
                                    ...prev,
                                    to: { ...prev.to, hour }
                                  }))}
                                  className={`py-2 px-2.5 rounded-lg text-sm font-semibold transition-all ${
                                    customTimeRange.to.hour === hour
                                      ? 'bg-blue-600 text-white shadow-sm'
                                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                                  }`}
                                >
                                  {hour}
                                </button>
                              ))}
                            </div>
                          </div>

                          <div className="flex sm:flex-col gap-2">
                            {/* Minute Dropdown */}
                            <div className="flex-1 sm:w-20">
                              <select
                                value={customTimeRange.to.minute}
                                onChange={(e) => setCustomTimeRange(prev => ({
                                  ...prev,
                                  to: { ...prev.to, minute: parseInt(e.target.value) }
                                }))}
                                className="w-full py-2 px-3 rounded-lg text-sm font-semibold border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                              >
                                {[0, 15, 30, 45].map((minute) => (
                                  <option key={minute} value={minute}>
                                    {minute.toString().padStart(2, '0')}
                                  </option>
                                ))}
                              </select>
                            </div>

                            {/* AM/PM Toggle */}
                            <div className="flex sm:flex-col gap-1.5">
                              <button
                                type="button"
                                onClick={() => setCustomTimeRange(prev => ({
                                  ...prev,
                                  to: { ...prev.to, period: 'AM' }
                                }))}
                                className={`py-2 px-3.5 rounded-lg text-xs font-semibold transition-all ${
                                  customTimeRange.to.period === 'AM'
                                    ? 'bg-blue-600 text-white shadow-sm'
                                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                                }`}
                              >
                                AM
                              </button>
                              <button
                                type="button"
                                onClick={() => setCustomTimeRange(prev => ({
                                  ...prev,
                                  to: { ...prev.to, period: 'PM' }
                                }))}
                                className={`py-2 px-3.5 rounded-lg text-xs font-semibold transition-all ${
                                  customTimeRange.to.period === 'PM'
                                    ? 'bg-blue-600 text-white shadow-sm'
                                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                                }`}
                              >
                                PM
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Time Range Slider */}
                      <div>
                        <div className="relative h-8 bg-slate-100 border border-slate-200 rounded-full overflow-hidden">
                          {/* Timeline bar */}
                          <div className="absolute inset-0 flex items-center justify-between px-3 text-[11px] font-medium text-slate-500 z-10">
                            <span>12 AM</span>
                            <span>6 AM</span>
                            <span>12 PM</span>
                            <span>6 PM</span>
                            <span>12 AM</span>
                          </div>
                          {/* Highlighted range */}
                          <div
                            className="absolute h-full bg-blue-500/30"
                            style={{
                              left: `${(to24Hour(customTimeRange.from.hour, customTimeRange.from.minute, customTimeRange.from.period).hour / 24) * 100}%`,
                              width: `${(calculateDuration() / 24) * 100}%`
                            }}
                          />
                        </div>
                      </div>

                      {/* Summary Section */}
                      <div className="flex justify-between items-center p-3 bg-slate-50 border border-slate-200/80 rounded-xl">
                        <div>
                          <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500">Selected window</p>
                          <p className="text-sm font-semibold text-slate-900 mt-0.5">
                            {formatTime(customTimeRange.from.hour, customTimeRange.from.minute, customTimeRange.from.period)} – {formatTime(customTimeRange.to.hour, customTimeRange.to.minute, customTimeRange.to.period)}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500">Duration</p>
                          <p className="text-sm font-semibold text-blue-700 mt-0.5">{calculateDuration()}h window</p>
                        </div>
                      </div>

                      {/* Validation Error */}
                      {!validateCustomTimeRange() && (
                        <p className="text-xs text-red-600 font-medium">To time must be different from From time</p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Parking Space Photos — Step 3 */}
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
                      className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-slate-900/75 text-white flex items-center justify-center opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity hover:bg-red-600"
                      aria-label="Remove photo"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                ))}

                {photos.length < MAX_PHOTOS && (
                  <label className="aspect-square rounded-xl border-2 border-dashed border-slate-300 bg-slate-50/70 flex flex-col items-center justify-center text-slate-500 hover:border-blue-400 hover:bg-blue-50/50 hover:text-blue-600 cursor-pointer transition-all">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 mb-1" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                    </svg>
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

            {/* Submit Error */}
            {errors.submit && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm font-medium">
                {errors.submit}
              </div>
            )}

            {/* Step Navigation */}
            <div className="flex flex-col sm:flex-row gap-3 pt-2 border-t border-slate-100">
              {step > 1 && (
                <button
                  type="button"
                  onClick={handleBack}
                  className="px-5 py-3.5 bg-slate-100 text-slate-700 rounded-xl font-semibold text-sm hover:bg-slate-200 transition-all w-full sm:w-auto inline-flex items-center justify-center gap-1.5"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                  </svg>
                  Back
                </button>
              )}
              <button
                type="button"
                onClick={handleCancel}
                className="px-5 py-3.5 bg-slate-100 text-slate-700 rounded-xl font-semibold text-sm hover:bg-slate-200 transition-all w-full sm:w-auto"
              >
                Cancel
              </button>
              {step < 3 ? (
                <button
                  type="button"
                  onClick={handleNext}
                  className="flex-1 py-3.5 px-6 bg-blue-600 text-white rounded-xl font-semibold text-base shadow-sm hover:bg-blue-700 hover:shadow transition-all w-full sm:w-auto inline-flex items-center justify-center gap-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                >
                  Next
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              ) : (
                <button
                  type="submit"
                  className="flex-1 py-3.5 px-6 bg-blue-600 text-white rounded-xl font-semibold text-base shadow-sm hover:bg-blue-700 hover:shadow transition-all w-full sm:w-auto inline-flex items-center justify-center gap-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                  List Space Now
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

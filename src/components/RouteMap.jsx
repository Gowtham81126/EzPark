import { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

// Fix for default marker icons in Leaflet
delete L.Icon.Default.prototype._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
})

function RouteMap({ destination, driverLocation }) {
  const mapRef = useRef(null)
  const mapInstanceRef = useRef(null)
  const driverMarkerRef = useRef(null)
  const fullscreenControlRef = useRef(null)
  const hasFittedBoundsRef = useRef(false)
  const [locationError, setLocationError] = useState(null)
  const [isRequestingLocation, setIsRequestingLocation] = useState(false)
  const [isFullscreenSupported, setIsFullscreenSupported] = useState(false)

  // Check for Fullscreen API support
  useEffect(() => {
    const supported = !!(
      document.fullscreenEnabled ||
      document.webkitFullscreenEnabled ||
      document.mozFullScreenEnabled ||
      document.msFullscreenEnabled
    )
    setIsFullscreenSupported(supported)
  }, [])

  useEffect(() => {
    // Initialize map
    if (!mapInstanceRef.current && mapRef.current) {
      driverMarkerRef.current = null
      hasFittedBoundsRef.current = false

      mapInstanceRef.current = L.map(mapRef.current).setView(
        [destination.lat, destination.lng],
        13
      )

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors'
      }).addTo(mapInstanceRef.current)

      // Add destination marker (red pin)
      const redPinIcon = L.divIcon({
        className: 'custom-red-pin-icon',
        html: '<div style="position: relative; width: 30px; height: 30px;"><div style="position: absolute; top: 0; left: 50%; transform: translateX(-50%); width: 20px; height: 20px; background-color: #ef4444; border-radius: 50% 50% 50% 0; transform: translateX(-50%) rotate(-45deg); border: 2px solid white; box-shadow: 0 2px 4px rgba(0,0,0,0.3);"></div><div style="position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); width: 8px; height: 8px; background-color: white; border-radius: 50%;"></div></div>',
        iconSize: [30, 30],
        iconAnchor: [15, 30]
      })
      L.marker([destination.lat, destination.lng], { icon: redPinIcon })
        .addTo(mapInstanceRef.current)
        .bindPopup('Parking Slot Location')

      // Add fullscreen control button if supported
      if (isFullscreenSupported) {
        const FullscreenControl = L.Control.extend({
          options: {
            position: 'bottomright'
          },
          onAdd: function(map) {
            const container = L.DomUtil.create('div', 'leaflet-bar leaflet-control')
            const button = L.DomUtil.create('button', '', container)

            button.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#334155" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/></svg>'
            button.style.cssText = `
              width: 36px;
              height: 36px;
              border: none;
              background: white;
              cursor: pointer;
              font-size: 18px;
              border-radius: 4px;
              box-shadow: 0 1px 3px rgba(0,0,0,0.3);
              display: flex;
              align-items: center;
              justify-content: center;
            `
            button.title = 'Toggle Fullscreen'

            L.DomEvent.disableClickPropagation(button)
            L.DomEvent.on(button, 'click', (e) => {
              e.preventDefault()
              const mapContainer = mapRef.current
              if (!document.fullscreenElement &&
                  !document.webkitFullscreenElement &&
                  !document.mozFullScreenElement &&
                  !document.msFullscreenElement) {
                // Enter fullscreen
                if (mapContainer.requestFullscreen) {
                  mapContainer.requestFullscreen()
                } else if (mapContainer.webkitRequestFullscreen) {
                  mapContainer.webkitRequestFullscreen()
                } else if (mapContainer.mozRequestFullScreen) {
                  mapContainer.mozRequestFullScreen()
                } else if (mapContainer.msRequestFullscreen) {
                  mapContainer.msRequestFullscreen()
                }
              } else {
                // Exit fullscreen
                if (document.exitFullscreen) {
                  document.exitFullscreen()
                } else if (document.webkitExitFullscreen) {
                  document.webkitExitFullscreen()
                } else if (document.mozCancelFullScreen) {
                  document.mozCancelFullScreen()
                } else if (document.msExitFullscreen) {
                  document.msExitFullscreen()
                }
              }
            })

            return container
          }
        })

        fullscreenControlRef.current = new FullscreenControl()
        fullscreenControlRef.current.addTo(mapInstanceRef.current)
      }
    }

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove()
        mapInstanceRef.current = null
        driverMarkerRef.current = null
      }
    }
  }, [destination, isFullscreenSupported])

  useEffect(() => {
    const map = mapInstanceRef.current
    if (!map) return

    if (!driverLocation) {
      if (driverMarkerRef.current) {
        map.removeLayer(driverMarkerRef.current)
        driverMarkerRef.current = null
      }
      hasFittedBoundsRef.current = false
      return
    }

    if (!driverMarkerRef.current) {
      driverMarkerRef.current = L.marker([driverLocation.lat, driverLocation.lng], {
        icon: L.divIcon({
          className: 'custom-driver-icon',
          html: '<div style="background-color: #3b82f6; width: 20px; height: 20px; border-radius: 50%; border: 3px solid white; box-shadow: 0 2px 4px rgba(0,0,0,0.3);"></div>',
          iconSize: [20, 20],
          iconAnchor: [10, 10]
        })
      }).addTo(map)
      driverMarkerRef.current.bindPopup('Your Location')
      driverMarkerRef.current.setZIndexOffset(1000)
    } else {
      driverMarkerRef.current.setLatLng([driverLocation.lat, driverLocation.lng])
    }

    if (!hasFittedBoundsRef.current) {
      const bounds = L.latLngBounds([
        [driverLocation.lat, driverLocation.lng],
        [destination.lat, destination.lng]
      ])
      map.fitBounds(bounds, { padding: [50, 50] })
      hasFittedBoundsRef.current = true
    }
  }, [driverLocation, destination])

  const getGoogleMapsUrl = (origin) => {
    return `https://www.google.com/maps/dir/?api=1&origin=${origin.lat},${origin.lng}&destination=${destination.lat},${destination.lng}&travelmode=driving`
  }

  const openGoogleMaps = (origin) => {
    window.open(getGoogleMapsUrl(origin), '_blank', 'noopener,noreferrer')
  }

  const handleOpenGoogleMaps = () => {
    if (driverLocation) {
      openGoogleMaps(driverLocation)
      return
    }

    if (!navigator.geolocation) {
      setLocationError('Location is not supported by this browser.')
      return
    }

    const mapsWindow = window.open('', '_blank')
    setIsRequestingLocation(true)
    setLocationError(null)

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setIsRequestingLocation(false)
        const origin = {
          lat: position.coords.latitude,
          lng: position.coords.longitude
        }
        if (mapsWindow) {
          mapsWindow.location.href = getGoogleMapsUrl(origin)
        } else {
          openGoogleMaps(origin)
        }
      },
      (error) => {
        setIsRequestingLocation(false)
        mapsWindow?.close()
        setLocationError('Location permission denied. Please allow location access to get directions.')
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0
      }
    )
  }

  const handleRecenter = () => {
    if (!mapInstanceRef.current || !driverLocation) return

    mapInstanceRef.current.panTo([driverLocation.lat, driverLocation.lng])
  }

  return (
    <div className="w-full">
      {/* Map Container */}
      <div
        ref={mapRef}
        className="w-full h-80 rounded-xl border border-slate-200 mb-3 overflow-hidden shadow-sm"
        style={{ zIndex: 1 }}
      />

      {/* Location Error Message */}
      {locationError && (
        <div className="bg-amber-50 border border-amber-200 text-amber-800 px-3 py-2 rounded-xl text-xs sm:text-sm mb-3">
          {locationError}
        </div>
      )}

      {/* Google Maps Directions */}
      <button
        onClick={handleOpenGoogleMaps}
        disabled={isRequestingLocation}
        className="w-full py-2.5 mb-2.5 bg-blue-600 text-white rounded-xl font-semibold text-sm hover:bg-blue-700 transition-all shadow-sm disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
      >
        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
        {isRequestingLocation ? 'Getting location…' : 'Open in Google Maps for Directions'}
      </button>

      {/* Recenter Button */}
      <button
        onClick={handleRecenter}
        disabled={!driverLocation}
        className="w-full py-2.5 bg-white text-slate-700 border border-slate-200 rounded-xl hover:bg-slate-50 hover:border-slate-300 transition-colors font-semibold text-sm disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
      >
        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <circle cx="12" cy="12" r="3" />
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 2v3m0 14v3m10-10h-3M5 12H2" />
        </svg>
        Recenter to My Location
      </button>
    </div>
  )
}

export default RouteMap

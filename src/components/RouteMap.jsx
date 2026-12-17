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

            button.innerHTML = '⛶'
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
        className="w-full h-80 rounded-lg border border-gray-200 mb-3"
        style={{ zIndex: 1 }}
      />

      {/* Location Error Message */}
      {locationError && (
        <div className="bg-amber-50 border border-amber-200 text-amber-700 px-3 py-2 rounded-lg text-sm mb-3">
          {locationError}
        </div>
      )}

      {/* Google Maps Directions */}
      <button
        onClick={handleOpenGoogleMaps}
        disabled={isRequestingLocation}
        className="w-full py-3 mb-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-all disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
      >
        <span>🧭</span>
        {isRequestingLocation ? 'Getting location…' : 'Open in Google Maps for Directions'}
      </button>

      {/* Recenter Button */}
      <button
        onClick={handleRecenter}
        disabled={!driverLocation}
        className="w-full py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors font-medium text-sm disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
      >
        <span>🎯</span> Recenter to My Location
      </button>
    </div>
  )
}

export default RouteMap

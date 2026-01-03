import React, { useEffect, useRef } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

// Fix for default marker icons in Leaflet with bundlers
delete L.Icon.Default.prototype._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
})

function MapView({ markers }) {
  const mapRef = useRef(null)
  const mapInstanceRef = useRef(null)
  const markersLayerRef = useRef([])

  useEffect(() => {
    // Initialize map only once
    if (!mapInstanceRef.current && mapRef.current) {
      mapInstanceRef.current = L.map(mapRef.current).setView([20, 0], 2)
      
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors'
      }).addTo(mapInstanceRef.current)
    }

    return () => {
      // Cleanup on unmount
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove()
        mapInstanceRef.current = null
      }
    }
  }, [])

  useEffect(() => {
    // Update markers when they change
    if (mapInstanceRef.current && markers.length > 0) {
      // Clear existing markers
      markersLayerRef.current.forEach(marker => marker.remove())
      markersLayerRef.current = []

      const allCoords = []

      // Add new markers
      markers.forEach(markerData => {
        const marker = L.marker([markerData.lat, markerData.lng])
          .addTo(mapInstanceRef.current)
          .bindPopup(`<b>${markerData.activity}</b><br>${markerData.time}`)
        
        markersLayerRef.current.push(marker)
        allCoords.push([markerData.lat, markerData.lng])
      })

      // Fit map to show all markers
      if (allCoords.length > 0) {
        const bounds = L.latLngBounds(allCoords)
        mapInstanceRef.current.fitBounds(bounds, { padding: [50, 50] })
      }
    }
  }, [markers])

  return (
    <div 
      ref={mapRef} 
      className="h-[400px] w-full rounded-xl mb-5 z-0"
    />
  )
}

export default MapView
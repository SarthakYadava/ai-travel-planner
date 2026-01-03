import React, { useState } from 'react'
import TripForm from './components/TripForm'
import MapView from './components/MapView'
import ItineraryDisplay from './components/ItineraryDisplay'
import SavedTrips from './components/SavedTrips'

function App() {
  const [currentTripId, setCurrentTripId] = useState(null)
  const [itinerary, setItinerary] = useState(null)
  const [markers, setMarkers] = useState([])
  const [refreshTrigger, setRefreshTrigger] = useState(0)

  const handleTripGenerated = (data) => {
    setCurrentTripId(data._id)
    setItinerary(data.itinerary)
    extractMarkers(data.itinerary)
    // Trigger refresh of saved trips
    setRefreshTrigger(prev => prev + 1)
  }

  const handleTripSelected = (trip) => {
    setCurrentTripId(trip._id)
    setItinerary(trip.itinerary)
    extractMarkers(trip.itinerary)
    // Scroll to map
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const extractMarkers = (itineraryData) => {
    const newMarkers = []
    
    if (itineraryData && itineraryData.days) {
      itineraryData.days.forEach(day => {
        if (day.activities) {
          day.activities.forEach(act => {
            if (act.location && act.location.lat && act.location.lng) {
              newMarkers.push({
                lat: act.location.lat,
                lng: act.location.lng,
                activity: act.activity,
                time: act.time
              })
            }
          })
        }
      })
    }
    
    setMarkers(newMarkers)
  }

  return (
    <div className="min-h-screen bg-slate-50 p-5">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center mb-6">
          <h1 className="text-4xl font-bold text-slate-800 mb-2">
            🌍 AI Travel Planner
          </h1>
          <p className="text-slate-600">Plan your perfect trip with AI-powered itineraries</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[350px_1fr] gap-5">
          {/* Sidebar */}
          <div className="space-y-5">
            <TripForm onTripGenerated={handleTripGenerated} />
            <SavedTrips 
              onTripSelected={handleTripSelected} 
              key={refreshTrigger}
            />
          </div>

          {/* Main Content */}
          <div>
            {markers.length > 0 && <MapView markers={markers} />}
            
            {itinerary ? (
              <ItineraryDisplay 
                itinerary={itinerary} 
                tripId={currentTripId}
              />
            ) : (
              <div className="bg-white p-10 rounded-xl shadow-md text-center">
                <div className="text-6xl mb-4">✈️</div>
                <h3 className="text-xl font-bold text-slate-700 mb-2">
                  No Trip Selected
                </h3>
                <p className="text-slate-500">
                  Create a new trip or select a saved trip to view the itinerary
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default App
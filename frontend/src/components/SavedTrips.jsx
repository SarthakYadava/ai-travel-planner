import React, { useState, useEffect } from 'react'

function SavedTrips({ onTripSelected }) {
  const [trips, setTrips] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [isExpanded, setIsExpanded] = useState(false)

  const fetchTrips = async () => {
    setLoading(true)
    setError(null)

    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/trips/all`)
      const data = await response.json()

      if (!data.success) {
        throw new Error(data.error || data.message || 'Failed to fetch trips')
      }

      setTrips(data.data)
    } catch (error) {
      console.error('Error fetching trips:', error)
      setError(error.message || "Unable to load saved trips")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchTrips()
  }, [])

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    })
  }

  const handleTripClick = (trip) => {
    onTripSelected(trip)
    setIsExpanded(false)
  }

  return (
    <div className="bg-white rounded-xl shadow-md overflow-hidden">
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full px-5 py-4 bg-slate-100 hover:bg-slate-200 transition-colors flex items-center justify-between"
      >
        <div className="flex items-center gap-2">
          <span className="text-xl">🗂️</span>
          <h2 className="text-lg font-bold text-slate-800">
            Saved Trips {trips.length > 0 && `(${trips.length})`}
          </h2>
        </div>
        <span className="text-slate-600">
          {isExpanded ? '▲' : '▼'}
        </span>
      </button>

      {isExpanded && (
        <div className="p-5">
          {loading && (
            <div className="text-center py-8">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mb-2"></div>
              <p className="text-slate-600">Loading trips...</p>
            </div>
          )}

          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md">
              <div className="flex items-start">
                <span className="text-red-600 mr-2">⚠️</span>
                <div className="flex-1">
                  <p className="text-sm text-red-700">{error}</p>
                </div>
                <button 
                  onClick={fetchTrips}
                  className="text-blue-600 hover:text-blue-800 text-sm font-medium"
                >
                  Retry
                </button>
              </div>
            </div>
          )}

          {!loading && !error && trips.length === 0 && (
            <div className="text-center py-8">
              <p className="text-slate-500 mb-2">No saved trips yet</p>
              <p className="text-sm text-slate-400">Create your first trip to see it here!</p>
            </div>
          )}

          {!loading && !error && trips.length > 0 && (
            <div className="space-y-3 max-h-[400px] overflow-y-auto">
              {trips.map((trip) => (
                <button
                  key={trip._id}
                  onClick={() => handleTripClick(trip)}
                  className="w-full text-left p-4 border border-slate-200 rounded-lg hover:border-blue-400 hover:bg-blue-50 transition-colors"
                >
                  <h3 className="font-bold text-slate-800 mb-1">
                    {trip.destination}
                  </h3>
                  <p className="text-sm text-slate-600 mb-2">
                    {formatDate(trip.startDate)} - {formatDate(trip.endDate)}
                  </p>
                  <div className="flex items-center gap-3 text-xs text-slate-500">
                    <span>👥 {trip.travelers} traveler{trip.travelers > 1 ? 's' : ''}</span>
                    <span>💰 {trip.budget}</span>
                    {trip.preferences && trip.preferences.length > 0 && (
                      <span>🎯 {trip.preferences.slice(0, 2).join(', ')}</span>
                    )}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default SavedTrips
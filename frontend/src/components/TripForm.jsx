import React, { useState } from 'react'

function TripForm({ onTripGenerated }) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [formData, setFormData] = useState({
    destination: '',
    startDate: '',
    endDate: '',
    travelers: 1,
    preferences: '',
    budget: 'Moderate',
    customInstructions: ''
  })

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))
    // Clear error when user starts typing
    if (error) setError(null)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    const tripData = {
      destination: formData.destination,
      startDate: formData.startDate,
      endDate: formData.endDate,
      travelers: parseInt(formData.travelers),
      preferences: formData.preferences.split(',').map(p => p.trim()).filter(p => p),
      budget: formData.budget,
      customInstructions: formData.customInstructions.trim()
    }

    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/trips/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(tripData)
      })

      const data = await response.json()

      if (!data.success) {
        // Handle backend validation or processing errors
        if (data.errors && Array.isArray(data.errors)) {
          setError(data.errors.join(', '))
        } else {
          setError(data.error || data.message || 'Failed to generate itinerary')
        }
        return
      }

      // Success - pass the trip data to parent
      onTripGenerated(data.data)

    } catch (error) {
      console.error('Network error:', error)
      setError("Unable to connect to server. Please check if the backend is running.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="bg-white p-5 rounded-xl shadow-md">
      <h2 className="text-2xl font-bold text-blue-600 mb-5">Plan Your Trip</h2>
      
      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md">
          <div className="flex items-start">
            <span className="text-red-600 mr-2">⚠️</span>
            <div className="flex-1">
              <p className="text-sm text-red-800 font-medium">Error</p>
              <p className="text-sm text-red-700 mt-1">{error}</p>
            </div>
            <button 
              onClick={() => setError(null)}
              className="text-red-400 hover:text-red-600"
            >
              ✕
            </button>
          </div>
        </div>
      )}
      
      <div className="space-y-4">
        <div>
          <label className="block font-semibold text-sm mb-1 text-slate-700">
            Destination *
          </label>
          <input
            type="text"
            name="destination"
            value={formData.destination}
            onChange={handleChange}
            placeholder="e.g. Tokyo, Japan"
            required
            className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div>
          <label className="block font-semibold text-sm mb-1 text-slate-700">
            Start Date *
          </label>
          <input
            type="date"
            name="startDate"
            value={formData.startDate}
            onChange={handleChange}
            required
            min={new Date().toISOString().split('T')[0]}
            className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div>
          <label className="block font-semibold text-sm mb-1 text-slate-700">
            End Date *
          </label>
          <input
            type="date"
            name="endDate"
            value={formData.endDate}
            onChange={handleChange}
            required
            min={formData.startDate || new Date().toISOString().split('T')[0]}
            className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div>
          <label className="block font-semibold text-sm mb-1 text-slate-700">
            Number of Travelers *
          </label>
          <input
            type="number"
            name="travelers"
            value={formData.travelers}
            onChange={handleChange}
            min="1"
            max="50"
            required
            className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div>
          <label className="block font-semibold text-sm mb-1 text-slate-700">
            Preferences (Comma separated)
          </label>
          <input
            type="text"
            name="preferences"
            value={formData.preferences}
            onChange={handleChange}
            placeholder="e.g. food, history, hiking"
            className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div>
          <label className="block font-semibold text-sm mb-1 text-slate-700">
            Budget
          </label>
          <select
            name="budget"
            value={formData.budget}
            onChange={handleChange}
            className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="Economy">Economy</option>
            <option value="Moderate">Moderate</option>
            <option value="Luxury">Luxury</option>
          </select>
        </div>

        <div>
          <label className="block font-semibold text-sm mb-1 text-slate-700">
            Custom Instructions (Optional)
          </label>
          <textarea
            name="customInstructions"
            value={formData.customInstructions}
            onChange={handleChange}
            placeholder="Tell the AI any special requirements...&#10;Example: 'Include vegetarian restaurants only' or 'I need wheelchair accessible locations'"
            maxLength="500"
            className="w-full px-3 py-2 border border-slate-300 rounded-md resize-y min-h-[80px] focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <p className="text-xs text-slate-500 italic mt-1">
            💡 Describe your trip in your own words - the AI will understand!
          </p>
        </div>

        <button
          onClick={handleSubmit}
          disabled={loading}
          className="w-full py-3 bg-blue-600 text-white font-bold rounded-md hover:bg-blue-700 disabled:bg-slate-400 disabled:cursor-not-allowed transition-colors"
        >
          {loading ? 'Generating...' : 'Generate Itinerary'}
        </button>

        {loading && (
          <div className="text-center">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mb-2"></div>
            <p className="font-bold text-blue-600">AI is crafting your trip... ⏳</p>
            <p className="text-xs text-slate-500 mt-1">This may take 30-60 seconds</p>
          </div>
        )}
      </div>
    </div>
  )
}

export default TripForm
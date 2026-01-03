import React, { useState } from 'react'

function ItineraryDisplay({ itinerary, tripId }) {
  const [downloadStatus, setDownloadStatus] = useState('idle')
  const [error, setError] = useState(null)

  const handleDownloadPdf = async () => {
    if (!tripId) {
        setError("No trip generated yet!")
        return
    }

    try {
        setDownloadStatus('loading')
        setError(null)

        const response = await fetch(`${import.meta.env.VITE_API_URL}/api/trips/${tripId}/download-pdf`)
        
        if (!response.ok) {
        // Try to parse error as JSON
        try {
            const errorData = await response.json()
            throw new Error(errorData.error || errorData.message || 'Failed to download PDF')
        } catch {
            // If JSON parsing fails, use generic error
            throw new Error('Failed to download PDF')
        }
        }

        // Check if response is actually a PDF (blob)
        const contentType = response.headers.get('content-type')
        if (contentType && contentType.includes('application/pdf')) {
        const blob = await response.blob()
        const url = window.URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `Trip-Itinerary-${itinerary.tripTitle || 'Trip'}.pdf`
        document.body.appendChild(a)
        a.click()
        document.body.removeChild(a)
        window.URL.revokeObjectURL(url)

        setDownloadStatus('success')
        setTimeout(() => {
            setDownloadStatus('idle')
        }, 2000)
        } else {
        throw new Error('Invalid response format')
        }

    } catch (error) {
        console.error('PDF download error:', error)
        setError(error.message || "Failed to download PDF. Please try again.")
        setDownloadStatus('idle')
    }
    }

  const getButtonText = () => {
    switch (downloadStatus) {
      case 'loading':
        return '⏳ Generating PDF...'
      case 'success':
        return '✅ Downloaded!'
      default:
        return '📄 Download PDF'
    }
  }

  const getButtonClass = () => {
    const base = "w-full py-3 font-bold rounded-md transition-colors disabled:cursor-not-allowed"
    switch (downloadStatus) {
      case 'success':
        return `${base} bg-green-600 text-white hover:bg-green-700`
      case 'loading':
        return `${base} bg-slate-400 text-white`
      default:
        return `${base} bg-green-600 text-white hover:bg-green-700`
    }
  }

  return (
    <div className="bg-white p-5 rounded-xl shadow-md">
      <h2 className="text-2xl font-bold text-slate-800 mb-2">
        {itinerary.tripTitle}
      </h2>
      <p className="mb-4">
        <strong>Total Cost:</strong> {itinerary.estimatedTotalCost}
      </p>

      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md">
          <div className="flex items-start">
            <span className="text-red-600 mr-2">⚠️</span>
            <div className="flex-1">
              <p className="text-sm text-red-700">{error}</p>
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

      <button
        onClick={handleDownloadPdf}
        disabled={downloadStatus === 'loading'}
        className={getButtonClass()}
      >
        {getButtonText()}
      </button>

      <div className="space-y-6 mt-5">
        {itinerary.days.map((day) => (
          <div 
            key={day.day} 
            className="border-l-4 border-blue-600 pl-4"
          >
            <h3 className="text-xl font-bold text-slate-800 mb-3">
              Day {day.day}
            </h3>

            <div className="space-y-3">
              {day.activities.map((activity, index) => (
                <div 
                  key={index} 
                  className="bg-slate-100 p-3 rounded-md"
                >
                  <div className="text-sm font-bold text-blue-600 mb-1">
                    {activity.time}
                  </div>
                  <strong className="text-slate-800">
                    {activity.activity}
                  </strong>
                  <p className="text-sm text-slate-600 mt-1">
                    {activity.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default ItineraryDisplay
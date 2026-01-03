# 🌍 AI Travel Planner

Generate personalized trip itineraries using AI. Built with React, Node.js, and Google Gemini AI.

## Features

- AI-powered trip planning
- Interactive maps with locations
- PDF export of itineraries
- Save and view past trips
- Budget options (Economy/Moderate/Luxury)

## Tech Stack

**Frontend:** React, Vite, Tailwind CSS, Leaflet  
**Backend:** Node.js, Express, MongoDB, Google Gemini AI

## Prerequisites

- Node.js (v16+)
- MongoDB (local or Atlas)
- Google AI API Key ([Get it here](https://makersuite.google.com/app/apikey))

## Installation

### 1. Clone Repository
```bash
git clone https://github.com/SarthakYadava/ai-travel-planner.git
cd ai-travel-planner
```

### 2. Backend Setup
```bash
cd backend
npm install
```

Create `.env` file in `backend/`:
```env
MONGO_URI=
GOOGLE_API_KEY=
PORT=
```

Start backend:
```bash
npm run dev
```
Backend runs on `http://localhost:{port}`

### 3. Frontend Setup
```bash
cd frontend
npm install
```

Create `.env` file in `frontend/`:
```env
VITE_API_URL=http://localhost:{port}
```

Start frontend:
```bash
npm run dev
```
Frontend runs on `http://localhost:5173`

## Usage

1. Fill in destination, dates, and preferences
2. Click "Generate Itinerary"
3. View your AI-generated trip plan with map
4. Download as PDF or save for later
5. Access saved trips anytime

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/trips/generate` | Generate new itinerary |
| GET | `/api/trips/all` | Get all saved trips |
| GET | `/api/trips/:id/download-pdf` | Download trip as PDF |
| GET | `/health` | Health check |

## Project Structure

```
ai-travel-planner/
├── backend/
│   ├── models/Trip.js
│   ├── routes/tripRoutes.js
│   ├── server.js
│   ├── .env
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── TripForm.jsx
│   │   │   ├── ItineraryDisplay.jsx
│   │   │   ├── MapView.jsx
│   │   │   └── SavedTrips.jsx
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env
│   └── package.json
└── README.md
```

## Troubleshooting

**Backend won't start:**
- Check MongoDB is running
- Verify `GOOGLE_API_KEY` in `.env`

**Frontend can't connect:**
- Ensure backend is running on port 5000
- Check `VITE_API_URL` in frontend `.env`

**AI generation fails:**
- Verify Google API key is valid
- Check API quota/limits
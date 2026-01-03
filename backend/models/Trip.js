const mongoose = require('mongoose');

const TripSchema = new mongoose.Schema({
    destination: { type: String, required: true },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    travelers: { type: Number, required: true },
    preferences: [String],
    budget: String,
    customInstructions: { type: String, default: '' }, // NEW: Optional user instructions
    itinerary: { type: Object, required: true }, 
    createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Trip', TripSchema);
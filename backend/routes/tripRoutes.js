const express = require('express');
const router = express.Router();
const Trip = require('../models/Trip');
const { ChatGoogleGenerativeAI } = require("@langchain/google-genai");
const { PromptTemplate } = require("@langchain/core/prompts");
const { StructuredOutputParser } = require("@langchain/core/output_parsers");
const { z } = require("zod");
const PDFDocument = require('pdfkit');

// Define Schema for AI Output
const itinerarySchema = z.object({
  tripTitle: z.string(),
  estimatedTotalCost: z.string(),
  days: z.array(
    z.object({
      day: z.number(),
      activities: z.array(
        z.object({
          time: z.string(),
          activity: z.string(),
          description: z.string(),
          location: z.object({ lat: z.number(), lng: z.number() })
        })
      )
    })
  )
});

const parser = StructuredOutputParser.fromZodSchema(itinerarySchema);

// Validation middleware for trip generation
const validateTripInput = (req, res, next) => {
    const { destination, startDate, endDate, travelers, budget } = req.body;
    const errors = [];

    if (!destination || destination.trim() === '') {
        errors.push('Destination is required');
    }

    if (!startDate) {
        errors.push('Start date is required');
    } else {
        const start = new Date(startDate);
        if (isNaN(start.getTime())) {
            errors.push('Invalid start date format');
        }
    }

    if (!endDate) {
        errors.push('End date is required');
    } else {
        const end = new Date(endDate);
        if (isNaN(end.getTime())) {
            errors.push('Invalid end date format');
        } else if (startDate && new Date(endDate) <= new Date(startDate)) {
            errors.push('End date must be after start date');
        }
    }

    if (!travelers) {
        errors.push('Number of travelers is required');
    } else if (isNaN(travelers) || travelers < 1 || travelers > 50) {
        errors.push('Number of travelers must be between 1 and 50');
    }

    if (errors.length > 0) {
        return res.status(400).json({ 
            success: false,
            message: 'Validation failed', 
            errors 
        });
    }

    next();
};

router.post('/generate', validateTripInput, async (req, res) => {
    try {
        const { destination, startDate, endDate, travelers, preferences, budget, customInstructions } = req.body;

        // Check API key
        const apiKey = process.env.GOOGLE_API_KEY?.trim();
        
        if (!apiKey) {
            return res.status(500).json({ 
                success: false,
                message: "Server configuration error", 
                error: "AI service is not configured properly. Please contact support."
            });
        }

        // Initialize AI model
        let model;
        try {
            model = new ChatGoogleGenerativeAI({
                model: "gemini-2.0-flash-exp",
                apiKey: apiKey,
                temperature: 0.7,
            });
        } catch (modelError) {
            console.error("Model initialization error:", modelError);
            return res.status(500).json({ 
                success: false,
                message: "Failed to initialize AI service",
                error: "Unable to connect to the AI provider. Please try again later."
            });
        }

        // Build prompt
        let basePrompt = "Plan a trip to {destination} from {startDate} to {endDate} for {travelers} people. Interests: {preferences}. Budget: {budget}.";
        
        if (customInstructions && customInstructions.trim()) {
            basePrompt += "\n\nAdditional Instructions: {customInstructions}";
        }
        
        basePrompt += "\n\n{format_instructions}";

        const prompt = new PromptTemplate({
            template: basePrompt,
            inputVariables: ["destination", "startDate", "endDate", "travelers", "preferences", "budget", "customInstructions"],
            partialVariables: { format_instructions: parser.getFormatInstructions() },
        });

        const input = await prompt.format({
            destination,
            startDate,
            endDate,
            travelers,
            preferences: Array.isArray(preferences) ? preferences.join(", ") : preferences || "General sightseeing",
            budget: budget || "Moderate",
            customInstructions: customInstructions || ""
        });

        // Call AI model with timeout
        let response;
        try {
            const timeoutPromise = new Promise((_, reject) => 
                setTimeout(() => reject(new Error('AI request timeout')), 60000)
            );
            
            response = await Promise.race([
                model.invoke(input),
                timeoutPromise
            ]);
        } catch (aiError) {
            console.error("AI invocation error:", aiError);
            
            if (aiError.message.includes('timeout')) {
                return res.status(504).json({ 
                    success: false,
                    message: "Request timeout",
                    error: "The AI service took too long to respond. Please try again."
                });
            }
            
            if (aiError.message.includes('quota') || aiError.message.includes('limit')) {
                return res.status(429).json({ 
                    success: false,
                    message: "Service limit reached",
                    error: "The AI service is currently at capacity. Please try again in a few moments."
                });
            }

            return res.status(500).json({ 
                success: false,
                message: "AI generation failed",
                error: "Unable to generate itinerary. Please try again or adjust your requirements."
            });
        }

        // Parse AI response
        let itineraryData;
        try {
            let cleanContent = response.content;
            if (typeof cleanContent === 'string') {
                cleanContent = cleanContent.replace(/```json/g, "").replace(/```/g, "").trim();
            }

            itineraryData = JSON.parse(cleanContent);

            // Validate parsed data against schema
            itinerarySchema.parse(itineraryData);
        } catch (parseError) {
            console.error("Parsing error:", parseError);
            return res.status(500).json({ 
                success: false,
                message: "Invalid itinerary format",
                error: "The generated itinerary couldn't be processed. Please try again."
            });
        }

        // Save to database
        let newTrip;
        try {
            newTrip = new Trip({
                destination,
                startDate,
                endDate,
                travelers,
                preferences: preferences || [],
                budget: budget || "Moderate",
                customInstructions: customInstructions || '',
                itinerary: itineraryData
            });

            await newTrip.save();
        } catch (dbError) {
            console.error("Database error:", dbError);
            
            if (dbError.name === 'ValidationError') {
                return res.status(400).json({ 
                    success: false,
                    message: "Data validation failed",
                    error: "Unable to save the trip. Please check your input."
                });
            }

            return res.status(500).json({ 
                success: false,
                message: "Database error",
                error: "Unable to save your trip. Please try again."
            });
        }

        res.status(201).json({ 
            success: true,
            message: "Itinerary generated successfully",
            data: newTrip 
        });

    } catch (error) {
        console.error("Unexpected error in /generate:", error);
        res.status(500).json({ 
            success: false,
            message: "Server error", 
            error: "An unexpected error occurred. Please try again later."
        });
    }
});

router.get('/all', async (req, res) => {
    try {
        const trips = await Trip.find().sort({ createdAt: -1 });
        
        res.json({ 
            success: true,
            count: trips.length,
            data: trips 
        });
    } catch (error) {
        console.error("Error fetching trips:", error);
        
        res.status(500).json({ 
            success: false,
            message: "Failed to fetch trips",
            error: "Unable to retrieve your trips. Please try again."
        });
    }
});

router.get('/:id/download-pdf', async (req, res) => {
    try {
        const { id } = req.params;

        // Validate MongoDB ObjectId
        if (!id.match(/^[0-9a-fA-F]{24}$/)) {
            return res.status(400).json({ 
                success: false,
                message: "Invalid trip ID",
                error: "The provided trip ID is not valid."
            });
        }

        const trip = await Trip.findById(id);
        
        if (!trip) {
            return res.status(404).json({ 
                success: false,
                message: "Trip not found",
                error: "The requested trip does not exist."
            });
        }

        // Validate trip data structure
        if (!trip.itinerary || !trip.itinerary.days || !Array.isArray(trip.itinerary.days)) {
            return res.status(500).json({ 
                success: false,
                message: "Invalid trip data",
                error: "This trip's data is corrupted and cannot be downloaded."
            });
        }

        // Create PDF document
        const doc = new PDFDocument({ 
            margin: 60, 
            size: 'A4'
        });
        
        // Set response headers
        const sanitizedDestination = trip.destination.replace(/[^a-zA-Z0-9]/g, '-');
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename=Trip-${sanitizedDestination}.pdf`);
        
        // Handle PDF errors
        doc.on('error', (err) => {
            console.error('PDF generation error:', err);
            if (!res.headersSent) {
                res.status(500).json({ 
                    success: false,
                    message: "PDF generation failed",
                    error: "Unable to create the PDF file."
                });
            }
        });

        // Pipe PDF to response
        doc.pipe(res);

        // COVER PAGE
        doc.fontSize(36)
           .fillColor('#1e293b')
           .font('Helvetica-Bold')
           .text('Travel Itinerary', { align: 'center' });
        
        doc.moveDown(0.5);
        
        doc.fontSize(22)
           .fillColor('#2563eb')
           .font('Helvetica')
           .text(trip.itinerary.tripTitle || trip.destination, { align: 'center' });
        
        doc.moveDown(3);

        // Trip Details Section
        doc.fontSize(11)
           .fillColor('#64748b')
           .font('Helvetica');

        const details = [
            ['Destination:', trip.destination],
            ['Travel Dates:', `${new Date(trip.startDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })} - ${new Date(trip.endDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`],
            ['Number of Travelers:', trip.travelers.toString()],
            ['Budget Category:', trip.budget || 'Not specified'],
            ['Estimated Total Cost:', trip.itinerary.estimatedTotalCost || 'N/A']
        ];

        if (trip.preferences && trip.preferences.length > 0) {
            details.push(['Travel Interests:', trip.preferences.join(', ')]);
        }

        const startY = doc.y;
        details.forEach((detail, index) => {
            const y = startY + (index * 25);
            doc.fontSize(10)
               .fillColor('#475569')
               .font('Helvetica-Bold')
               .text(detail[0], 80, y, { continued: true, width: 150 });
            
            doc.font('Helvetica')
               .fillColor('#1e293b')
               .text(' ' + detail[1], { width: 350 });
        });

        doc.y = startY + (details.length * 25) + 20;

        // Custom Instructions
        if (trip.customInstructions && trip.customInstructions.trim()) {
            doc.moveDown(1);
            doc.fontSize(10)
               .fillColor('#475569')
               .font('Helvetica-Bold')
               .text('Special Requirements:', 80);
            
            doc.moveDown(0.3);
            doc.fontSize(10)
               .fillColor('#1e293b')
               .font('Helvetica')
               .text(trip.customInstructions, 80, doc.y, { 
                   width: 435, 
                   align: 'left',
                   lineGap: 3
               });
        }

        doc.moveDown(3);

        // Separator line
        doc.moveTo(60, doc.y)
           .lineTo(535, doc.y)
           .strokeColor('#cbd5e1')
           .lineWidth(2)
           .stroke();

        // ITINERARY PAGES
        trip.itinerary.days.forEach((day, dayIndex) => {
            if (dayIndex > 0 && doc.y > 600) {
                doc.addPage();
            } else if (dayIndex > 0) {
                doc.moveDown(2);
            } else {
                doc.moveDown(2);
            }

            // Day Header
            doc.fontSize(24)
               .fillColor('#2563eb')
               .font('Helvetica-Bold')
               .text(`Day ${day.day}`, 60);
            
            doc.moveDown(1);

            // Activities
            if (day.activities && Array.isArray(day.activities)) {
                day.activities.forEach((activity, actIndex) => {
                    doc.fontSize(11)
                       .fillColor('#2563eb')
                       .font('Helvetica-Bold')
                       .text(activity.time ? activity.time.toUpperCase() : 'TIME TBD', 60);
                    
                    doc.moveDown(0.3);

                    doc.fontSize(14)
                       .fillColor('#1e293b')
                       .font('Helvetica-Bold')
                       .text(activity.activity || 'Activity', 60, doc.y, { width: 475 });
                    
                    doc.moveDown(0.4);

                    doc.fontSize(10)
                       .fillColor('#475569')
                       .font('Helvetica')
                       .text(activity.description || 'No description available', 60, doc.y, { 
                           width: 475,
                           align: 'left',
                           lineGap: 2
                       });
                    
                    doc.moveDown(1.5);

                    if (actIndex < day.activities.length - 1) {
                        doc.moveTo(60, doc.y)
                           .lineTo(535, doc.y)
                           .strokeColor('#f1f5f9')
                           .lineWidth(1)
                           .stroke();
                        
                        doc.moveDown(1);
                    }
                });
            }
        });

        // Finalize PDF
        doc.end();

    } catch (error) {
        console.error("PDF generation error:", error);
        
        if (!res.headersSent) {
            res.status(500).json({ 
                success: false,
                message: "Failed to generate PDF", 
                error: "An error occurred while creating the PDF file."
            });
        }
    }
});

module.exports = router;
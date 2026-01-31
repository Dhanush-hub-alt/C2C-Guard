require('dotenv').config();
const express = require('express');
const http = require('http');
const mongoose = require('mongoose');
const cors = require('cors');
const { Server } = require('socket.io');
const Accident = require('./models/Accident');

const app = express();
const server = http.createServer(app);

// Middleware
app.use(cors());
app.use(express.json());

// Socket.io Setup
const io = new Server(server, {
    cors: {
        origin: '*', // Allow all origins for simplicity in this demo, strict in prod
        methods: ['GET', 'POST']
    }
});

// MongoDB Connection
mongoose.connect(process.env.MONGO_URI)
    .then(() => console.log('MongoDB Connected'))
    .catch(err => console.error('MongoDB Connection Error:', err));

// Routes
app.get('/', (req, res) => {
    res.send('Car Accident Alert Backend Running');
});

// API: Report Accident
app.post('/api/accident', async (req, res) => {
    try {
        const { latitude, longitude, impactLevel, fogDensity, message } = req.body;

        const newAccident = new Accident({
            location: {
                type: 'Point',
                coordinates: [longitude, latitude] // GeoJSON expects [lng, lat]
            },
            impactLevel,
            fogDensity,
            message
        });

        await newAccident.save();

        // Broadcast to all connected clients (simplification: sending to all, frontend filters by distance often, 
        // but backend should filter ideally. For this requirement: "Vehicles... re-broadcast... loop", 
        // centralized broadcast + frontend distance check or backend room-based broadcasting is key.
        // Here we emit to everyone with coordinates, let clients filter or we filter here if we tracked user locations).

        // For a robust system, we would track user locations in socket. 
        // But for this "broadcast network" simulation:
        const alertData = {
            ...newAccident.toObject(),
            latitude, // Send flat lat/lng for easier frontend handling
            longitude
        };

        io.emit('new-alert', alertData);

        res.status(201).json({ success: true, alert: newAccident });
    } catch (error) {
        console.error('Error reporting accident:', error);
        res.status(500).json({ success: false, error: 'Server Error' });
    }
});

// API: Get Accidents near a location (Distance-based filtering)
app.get('/api/alerts', async (req, res) => {
    const { lat, lng, radius = 1000 } = req.query; // radius in meters

    if (!lat || !lng) {
        return res.status(400).json({ error: 'Latitude and Longitude required' });
    }

    try {
        const alerts = await Accident.find({
            location: {
                $near: {
                    $geometry: {
                        type: 'Point',
                        coordinates: [parseFloat(lng), parseFloat(lat)]
                    },
                    $maxDistance: parseInt(radius)
                }
            }
        });
        res.json(alerts);
    } catch (error) {
        console.error('Error fetching alerts:', error);
        res.status(500).json({ error: 'Server Error' });
    }
});

// Socket.io Logic
io.on('connection', (socket) => {
    console.log('New client connected:', socket.id);

    socket.on('disconnect', () => {
        console.log('Client disconnected:', socket.id);
    });

    // Handle re-broadcasting if implemented client-side
    socket.on('rebroadcast-alert', (data) => {
        // This supports the "looping propagation" requirement
        // If a client receives an alert and determines it should rebroadcast to others nearby...
        // In a pure P2P mesh this happens differently, but with a central server, 
        // the server just echoes it. 
        // ideally, we avoid echoes by checking IDs, but for now:
        socket.broadcast.emit('new-alert', data);
    });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => console.log(`Server running on port ${PORT}`));

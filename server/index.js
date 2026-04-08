const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const mongoose = require('mongoose');
const cors = require('cors');

const safetyService = require('./services/safetyService');
const osmService = require('./services/osmService');
const routeService = require('./services/routeService');
const heatmapService = require('./services/heatmapService');
const { Report, Contact, TrackingLog } = require('./models');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*' }
});

app.use(cors());
app.use(express.json());

// --- Database Connection ---
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/safra')
  .then(() => console.log('MongoDB connected'))
  .catch(err => console.error('MongoDB connection error:', err));

// --- API Routes ---

// Get safety score for specific location
app.get('/api/safety-score', async (req, res) => {
  const { lat, lng, time = 'day' } = req.query;
  try {
    const crowd = await osmService.estimateCrowdDensity(parseFloat(lat), parseFloat(lng));
    
    let reportsCount = 0;
    try {
      const { count, error } = await supabase
        .from('reports')
        .select('*', { count: 'exact', head: true })
        .gte('lat', parseFloat(lat) - 0.005)
        .lte('lat', parseFloat(lat) + 0.005)
        .gte('lng', parseFloat(lng) - 0.005)
        .lte('lng', parseFloat(lng) + 0.005);
      
      if (!error) reportsCount = count || 0;
    } catch (e) {
      console.error('Supabase count error:', e);
    }
    
    // Simulate lighting and crime for demo
    const lighting = time === 'day' ? 90 : 40;
    const crime = Math.floor(Math.random() * 30);
    
    const score = safetyService.calculateScore({ lighting, crowd, crime, reports: reportsCount, time });
    const grade = safetyService.getGrade(score);
    
    const isNight = time === 'night';
    const crowdLabel = crowd > 60 ? 'high' : crowd > 30 ? 'moderate' : 'low';
    const lightingLabel = lighting > 70 ? 'well_lit' : lighting > 40 ? 'moderate' : 'poor';
    
    res.json({
      score,
      grade,
      breakdown: {
        lighting_level: lighting,
        crowd_level: crowd,
        danger_zone_risk: crime,
        time_of_day_risk: isNight ? 70 : 20
      },
      factors: {
        nearby_risk_zones: [],
        crowd_density: crowdLabel,
        is_night: isNight,
        lighting_quality: lightingLabel
      },
      recommendations: score >= 70
        ? ['Area appears safe. Stay aware of surroundings.']
        : score >= 40
        ? ['Exercise caution in this area.', 'Stay in well-lit, populated areas.']
        : ['Avoid this area if possible.', 'Use main roads only.', 'Share your live location with a contact.']
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get route between two points (OpenRouteService)
app.post('/api/route', async (req, res) => {
  const { start, end } = req.body;
  // start/end should be [lng, lat]
  if (!start || !end) {
    return res.status(400).json({ error: 'start and end coordinates are required ([lng, lat])' });
  }
  try {
    const routes = await routeService.getRoutes(start, end);
    res.json({ routes });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get nearby safe havens (police stations + hospitals)
app.get('/api/safe-havens', async (req, res) => {
  const { lat, lng, radius = 2000 } = req.query;
  if (!lat || !lng) {
    return res.status(400).json({ error: 'lat and lng query parameters are required' });
  }
  try {
    const safeHavens = await osmService.getSafeHavens(parseFloat(lat), parseFloat(lng), parseInt(radius));
    res.json({ safeHavens, count: safeHavens.length });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Submit safety report
app.post('/api/reports', async (req, res) => {
  const { lat, lng, type, description, userId } = req.body;
  try {
    const { data, error } = await supabase
      .from('reports')
      .insert({
        user_id: userId,
        lat,
        lng,
        type,
        description
      })
      .select()
      .single();

    if (error) throw error;
    res.status(201).json(data);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Get heatmap data
app.get('/api/heatmap', async (req, res) => {
  const { lat, lng } = req.query;
  try {
    let reports = [];
    try { 
      const { data, error } = await supabase.from('reports').select('*');
      if (!error) reports = data.map(r => ({
        location: { lat: r.lat, lng: r.lng },
        type: r.type,
        timestamp: r.created_at
      }));
    } catch { /* Supabase may be down */ }
    const simulatedCrime = heatmapService.generateSimulatedCrime(parseFloat(lat), parseFloat(lng));
    const data = heatmapService.getHeatmapData(reports, simulatedCrime);
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const { supabase } = require('./lib/supabase');

// Trigger panic mode
app.post('/api/panic', async (req, res) => {
  const { lat, lng, userId } = req.body;
  try {
    // 1. Fetch nearby safe havens
    const safeHavens = await osmService.getSafeHavens(lat, lng);
    
    // 2. Alert contacts (Simulated SMS)
    let contacts = [];
    try { 
      const { data, error } = await supabase
        .from('emergency_mesh')
        .select('phone')
        .eq('user_id', userId)
        .eq('is_emergency_enabled', true);
      
      if (!error && data) {
        contacts = data;
      }
    } catch (e) {
      console.error('Supabase fetch error:', e);
    }
    
    console.log(`[ALARM] User ${userId} triggered Panic! Locations: ${lat}, ${lng}`);
    console.log(`[SMS Simulation] To: ${contacts.map(c => c.phone).join(', ')} - "EMERGENCY: Safra AI user in danger at https://maps.google.com/?q=${lat},${lng}"`);
    
    res.json({ message: 'Emergency mesh activated', nearest_safe_zones: safeHavens });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- Socket.io Real-time Monitoring ---
io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);
  
  socket.on('location_update', async (data) => {
    // console.log('Location Pulse:', data.userId, data.location);
    try {
        const { error } = await supabase
          .from('tracking_logs')
          .insert({
            user_id: data.userId,
            lat: data.location.lat,
            lng: data.location.lng
          });
        
        socket.broadcast.emit('tracking_pulse', data);
    } catch (err) {
        // Silent error for tracking pulses
    }
  });

  socket.on('disconnect', () => {
    console.log('Client disconnected');
  });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`Safra AI Backend listening on port ${PORT}`);
});

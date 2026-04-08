const mongoose = require('mongoose');

// --- Safety Report Model ---
const ReportSchema = new mongoose.Schema({
  location: {
    lat: { type: Number, required: true },
    lng: { type: Number, required: true }
  },
  type: { type: String, enum: ['lighting', 'crowd', 'crime', 'other'], required: true },
  description: String,
  timestamp: { type: Date, default: Date.now }
});

// --- Emergency Contact Model ---
const ContactSchema = new mongoose.Schema({
  userId: { type: String, required: true },
  name: { type: String, required: true },
  phone: { type: String, required: true },
  relationship: String,
  isTrackingActive: { type: Boolean, default: false }
});

// --- Tracking Log Model ---
const TrackingLogSchema = new mongoose.Schema({
  userId: { type: String, required: true },
  location: {
    lat: { type: Number, required: true },
    lng: { type: Number, required: true }
  },
  timestamp: { type: Date, default: Date.now }
});

module.exports = {
  Report: mongoose.model('Report', ReportSchema),
  Contact: mongoose.model('Contact', ContactSchema),
  TrackingLog: mongoose.model('TrackingLog', TrackingLogSchema)
};

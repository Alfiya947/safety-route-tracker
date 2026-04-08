# Safra AI – Quick Start Guide

Get the Safra AI prototype running in **5 minutes**.

---

## Prerequisites

- Node.js 18+ installed
- Supabase account (get one at [supabase.com](https://supabase.com) - free tier works)

---

## Step 1: Clone and Install

```bash
git clone <repository-url>
cd safra-ai
npm install
```

---

## Step 2: Get Supabase Credentials

1. Go to [app.supabase.com](https://app.supabase.com)
2. Create a new project (or use existing)
3. Go to **Settings** → **API**
4. Copy:
   - **Project URL** (e.g., `https://xxx.supabase.co`)
   - **anon/public** key (starts with `eyJhbG...`)

---

## Step 3: Configure Environment

Create `.env` file:

```bash
cp .env.example .env
```

Edit `.env` and paste your Supabase credentials:

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

# Optional: Add Mapbox for geocoding
# VITE_MAPBOX_TOKEN=pk.eyJ1...
```

---

## Step 4: Database & Edge Functions

**Good news**: The database is already set up with:
- ✅ PostGIS extension enabled
- ✅ 7 tables created (risk_zones, safe_zones, panic_events, etc.)
- ✅ Seed data populated (NYC demo data)
- ✅ 3 Edge Functions deployed (safety-score, panic, risk-zones)

**Verify it's working:**

```bash
# Test safety score API
curl -X POST https://your-project.supabase.co/functions/v1/safety-score \
  -H "Content-Type: application/json" \
  -d '{"location": {"lat": 40.7580, "lng": -73.9855}}'

# Should return: {"score": 68, "grade": "medium", ...}
```

---

## Step 5: Run the App

```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173)

---

## Step 6: Try It Out

### Test Voice Input
1. Click the microphone button
2. Say: **"Navigate to Times Square"**
3. Watch safety score update

### Test Text Input
1. Type in the input box: **"Central Park"**
2. Press Enter
3. View safety breakdown

### Test Panic Mode
1. Click and **hold** the red SOS button for 2 seconds
2. UI turns red
3. Emergency instructions appear
4. Click "Cancel Emergency" to deactivate

### Test Voice Commands
- **"Is this area safe?"** - Get safety assessment with voice response
- **"Find safest route"** - Recalculate safety score
- **"Help"** - Activate panic mode
- **"Cancel emergency"** - Deactivate panic mode

---

## Troubleshooting

### "Failed to load safety score"
- ✅ Check `.env` has correct `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`
- ✅ Restart dev server after editing `.env`
- ✅ Verify Edge Functions are deployed in Supabase dashboard

### Voice input not working
- ✅ Use Chrome or Edge browser (Safari/Firefox don't support Web Speech API)
- ✅ Allow microphone permissions when prompted
- ✅ Check console for errors

### "Geocoding not configured"
- This is normal without Mapbox token
- The app will still work with direct lat/lng
- To enable: Get free token at [mapbox.com](https://mapbox.com) and add to `.env`

---

## Demo Scenario

**Goal**: Test complete workflow from voice input to panic mode

1. **Start**: Open app, see default location (Times Square)
2. **Check Safety**: Say "Is this area safe?"
   - Expect: Safety score 60-80, voice response
3. **Navigate**: Type "Central Park" and Enter
   - Expect: Location updates, new safety score
4. **Emergency**: Hold SOS button
   - Expect: Red UI, safe zones displayed, voice alert
5. **Cancel**: Click "Cancel Emergency"
   - Expect: Return to normal mode

---

## What's Next?

### Production Deployment
See [DEPLOYMENT.md](./DEPLOYMENT.md) for:
- Vercel one-click deploy
- AWS production setup
- Docker self-hosting

### Customize
- **Add your city**: Update seed-data.json with local risk zones
- **Tune safety weights**: Edit Safety Score Engine weights in [SAFETY_SCORE_ENGINE.md](./SAFETY_SCORE_ENGINE.md)
- **Add real data**: Integrate crime APIs, replace simulated crowd density

### Learn More
- [ARCHITECTURE.md](./ARCHITECTURE.md) - System design and data flows
- [API_SPECIFICATION.md](./API_SPECIFICATION.md) - Full API reference
- [TESTING.md](./TESTING.md) - Test scenarios and coverage

---

## Quick Commands Reference

```bash
# Development
npm run dev              # Start dev server
npm run build            # Build for production
npm run preview          # Preview production build

# Testing
npm test                 # Run unit tests
npm run lint             # Check code quality

# Database
# All database operations managed through Supabase dashboard
```

---

## Support

- 📖 Full docs: See README.md
- 🐛 Issues: [GitHub Issues](https://github.com/your-org/safra-ai/issues)
- 💬 Questions: Open a discussion or reach out to the team

---

**You're all set!** 🎉

Safra AI is now running locally. Explore the voice commands, test panic mode, and check out the safety score breakdowns.

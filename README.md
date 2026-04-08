# Safra AI – Smart Safety Route Tracker

A production-ready safety-first navigation application that prioritizes personal safety over speed. Built with React, TypeScript, Supabase, and PostGIS.

![Safra AI](https://via.placeholder.com/800x400/6366F1/ffffff?text=Safra+AI+-+Smart+Safety+Route+Tracker)

## Overview

Safra AI helps users navigate urban environments safely by calculating real-time safety scores (0-100) based on multiple risk factors including crime zones, lighting, crowd density, and time of day. The app features voice and text input, panic mode with emergency contact alerts, and simulated location tracking.

### Key Features

- **Safety Score Engine**: 0-100 scoring with explainable risk breakdown
- **Dual Input**: Voice commands + text input with unified processing
- **Panic Mode**: Emergency SOS with location sharing and safe zone suggestions
- **Real-time Safety Analysis**: Dynamic scoring based on location and time
- **Voice UX**: Natural language understanding for hands-free operation
- **Simulated Data**: No real user PII required for prototype

---

## Tech Stack

### Frontend
- **React 18** + **TypeScript** - Type-safe component architecture
- **Tailwind CSS** - Utility-first styling with custom animations
- **Vite** - Fast build tool and dev server
- **Lucide React** - Icon library
- **Web Speech API** - Browser-native voice recognition and TTS

### Backend
- **Supabase**
  - PostgreSQL + PostGIS - Geospatial database
  - Edge Functions (Deno) - Serverless API endpoints
  - Realtime - WebSocket pub/sub for panic alerts
  - Row Level Security - Database-level access control

### Geospatial
- **PostGIS** - Spatial queries (point-in-polygon, distance calculations)
- **Mapbox** (optional) - Geocoding and map tiles

---

## Architecture

```
┌─────────────────┐
│   React App     │  ← Voice/Text Input, Safety UI, Panic Button
└────────┬────────┘
         │ HTTPS + WebSocket
┌────────▼────────┐
│  Supabase Edge  │  ← Safety Score, Panic, Risk Zones APIs
│   Functions     │
└────────┬────────┘
         │
┌────────▼────────┐
│  PostgreSQL +   │  ← Geospatial queries, risk data, safe zones
│    PostGIS      │
└─────────────────┘
```

See [ARCHITECTURE.md](./ARCHITECTURE.md) for detailed component diagrams and data flows.

---

## Getting Started

### Prerequisites

- Node.js 18+ and npm
- Supabase account (free tier works)
- Optional: Mapbox account for geocoding

### 1. Clone and Install

```bash
git clone <repository-url>
cd safra-ai
npm install
```

### 2. Configure Environment

Create `.env` file:

```bash
cp .env.example .env
```

Update `.env` with your Supabase credentials:

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key

# Optional: Enable geocoding
VITE_MAPBOX_TOKEN=your-mapbox-token
```

### 3. Database Setup

The database is already configured with:
- PostGIS extension enabled
- 7 tables created (risk_zones, safe_zones, panic_events, etc.)
- Seed data populated (NYC demo data)
- Row Level Security policies active

Verify with:
```sql
SELECT name, severity FROM risk_zones WHERE active = true;
```

### 4. Edge Functions

Three Edge Functions are deployed:
- `/safety-score` - Calculate safety score for location
- `/panic` - Activate emergency mode
- `/risk-zones` - Get GeoJSON risk zones

Test locally:
```bash
curl -X POST https://your-project.supabase.co/functions/v1/safety-score \
  -H "Content-Type: application/json" \
  -d '{"location": {"lat": 40.7580, "lng": -73.9855}}'
```

### 5. Run Development Server

```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173)

### 6. Build for Production

```bash
npm run build
npm run preview  # Test production build locally
```

---

## Usage Guide

### Voice Commands

- **"Navigate to Times Square"** - Geocode and load safety score
- **"Is this area safe?"** - Check current location safety
- **"Find safest route"** - Recalculate with safety priority
- **"Help"** - Activate panic mode
- **"Cancel emergency"** - Deactivate panic mode

### Text Input

Type any destination or command in the input box. The same NLU processor handles both voice and text.

### Panic Mode

**Activation:**
1. Click and hold the red SOS button for 2 seconds
2. Or say "Help" via voice

**What happens:**
- UI turns red
- Location shared with emergency contacts (simulated)
- Nearest safe zones displayed on map
- Voice alert: "Emergency mode activated"
- Panic event logged in database

**Deactivation:**
- Click "Cancel Emergency" button in header
- Or say "Cancel emergency"

---

## API Reference

See [API_SPECIFICATION.md](./API_SPECIFICATION.md) for full endpoint documentation.

### Quick Reference

```typescript
// Safety Score
POST /functions/v1/safety-score
Body: { location: { lat: number, lng: number }, time?: string }
Response: { score: number, grade: string, breakdown: {...} }

// Panic
POST /functions/v1/panic
Body: { location: {...}, trigger: string, user_id: string }
Response: { panic_id: string, nearest_safe_zones: [...] }

// Risk Zones
GET /functions/v1/risk-zones?severity_min=3
Response: GeoJSON FeatureCollection
```

---

## Safety Score Algorithm

The Safety Score Engine calculates a deterministic 0-100 score using weighted factors:

| Factor | Weight | Description |
|--------|--------|-------------|
| Danger Zone Risk | 35% | Proximity to high-crime areas |
| Crowd Density | 25% | Foot traffic (more people = safer) |
| Time of Day | 20% | Night hours increase risk |
| Lighting Quality | 15% | Street lighting infrastructure |
| Historical Incidents | 5% | Past events (weak signal to avoid overfitting) |

**Example Calculation:**

```
Location: Times Square, 2 PM, Tuesday
- Danger zones: None nearby → 1.0 (100% safe)
- Crowd: High daytime traffic → 1.0
- Time: Afternoon → 1.0
- Lighting: Excellent signage → 0.95
- Incidents: Low history → 0.9

Score = 0.35×1.0 + 0.25×1.0 + 0.20×1.0 + 0.15×0.95 + 0.05×0.9
      = 0.995 × 100 = 99 (SAFE)
```

See [SAFETY_SCORE_ENGINE.md](./SAFETY_SCORE_ENGINE.md) for formula details and implementation.

---

## Testing

### Manual Testing

1. **Voice Input**: Click mic button, say "Navigate to Central Park"
2. **Safety Score**: Verify score displays with breakdown bars
3. **Panic Mode**: Hold SOS button for 2 seconds, verify red UI and safe zones
4. **Text Input**: Type "Times Square" and press Enter

### Unit Tests

```bash
npm test
```

### E2E Tests

```bash
npm run test:e2e
```

See [TESTING.md](./TESTING.md) for full test plan and scenarios.

---

## Deployment

### Option 1: Vercel + Supabase (Recommended)

**Cost**: $0-25/month

```bash
npm run build
npx vercel --prod
```

Set environment variables in Vercel dashboard.

### Option 2: Netlify + Supabase

```bash
npm run build
npx netlify deploy --prod --dir=dist
```

### Option 3: Self-Hosted (Docker)

```bash
docker build -t safra-ai .
docker run -p 3000:3000 safra-ai
```

See [DEPLOYMENT.md](./DEPLOYMENT.md) for detailed instructions and cost estimates.

---

## Security & Privacy

### Data Protection

- Location data encrypted at rest (PostgreSQL encryption)
- Panic events expire after 24 hours (automatic cleanup)
- No persistent location tracking unless user explicitly shares
- JWT-based authentication with Supabase Auth

### RLS Policies

- Public read: `risk_zones`, `safe_zones` (safety-critical data)
- Authenticated read: `crowd_density`, `lighting_data`
- User-scoped: `panic_events` (users see only their own)

### Rate Limits

- Safety score: 120 req/min
- Panic: 5 req/min (abuse prevention)
- Geocoding: 60 req/min

See [SECURITY.md](./SECURITY.md) for compliance checklist.

---

## Roadmap

### Phase 1: MVP (Current)
- ✅ Safety score calculation
- ✅ Voice + text input
- ✅ Panic mode
- ✅ Simulated data

### Phase 2: Enhanced Data (Q2)
- [ ] Real crime statistics API integration
- [ ] ML model for incident prediction
- [ ] Real-time crowd density sensors
- [ ] User feedback loop for score tuning

### Phase 3: Production Features (Q3)
- [ ] Offline mode with cached scores
- [ ] Multi-language voice support
- [ ] Emergency services integration (911 auto-dial)
- [ ] Route optimization with Mapbox Directions

### Phase 4: Advanced (Q4)
- [ ] Community reporting (user-submitted incidents)
- [ ] Wearable device integration (Apple Watch SOS)
- [ ] Insurance partnerships (safe route discounts)

---

## Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md) for development guidelines.

---

## License

MIT License - see [LICENSE](./LICENSE)

---

## Support

- Documentation: [docs/](./docs/)
- Issues: [GitHub Issues](https://github.com/your-org/safra-ai/issues)
- Email: support@safra.ai

---

## Acknowledgments

- Crime data: Simulated based on public datasets
- Icons: [Lucide React](https://lucide.dev/)
- Maps: [Mapbox](https://www.mapbox.com/)
- Infrastructure: [Supabase](https://supabase.com/)

---

**Built with safety in mind. 🛡️**
#   s a f e t y - r o u t e - t r a c k e r  
 
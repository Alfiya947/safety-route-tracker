# Safra AI – System Architecture

## Architecture Summary

Safra AI is a three-tier safety-first navigation application built on **Supabase** (PostgreSQL + PostGIS + Edge Functions + Realtime) with a **React + TypeScript** frontend. The Safety Score Engine runs as an Edge Function that queries geospatial risk data (zones, crowd density, time-based multipliers) from PostGIS, calculates weighted safety scores (0–100) for route segments, and returns both fastest and safest routes via Mapbox Directions API. Voice and text inputs flow through a unified intent processor (Web Speech API + rule-based NLU) that triggers backend commands over REST and WebSocket channels. Panic mode immediately shares location via Supabase Realtime, switches UI to emergency state, and logs alerts.

---

## Component Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                         FRONTEND LAYER                           │
│  React + TypeScript + Tailwind + Mapbox GL JS + Web Speech API  │
│                                                                   │
│  Components:                                                      │
│  • MapView (Mapbox GL, route rendering, heatmap overlay)        │
│  • VoiceBar (mic input, states: idle/listening/panic)           │
│  • CommandInput (text input with unified command processing)     │
│  • SafetyScoreCard (0–100 score + risk breakdown)               │
│  • PanicButton (emergency trigger with confirmation)             │
│  • AlertBanner (warnings and notifications)                      │
│  • ContactsPanel (simulated emergency contact sharing)           │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         │ HTTPS + WebSocket
                         │
┌────────────────────────▼────────────────────────────────────────┐
│                      SUPABASE PLATFORM                           │
│                                                                   │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │  EDGE FUNCTIONS (Deno Runtime)                           │   │
│  │  • /route - Route calculation with safety scoring        │   │
│  │  • /safety-score - Safety score calculation              │   │
│  │  • /risk-zones - GeoJSON risk zone retrieval             │   │
│  │  • /crowd-level - Time-based crowd density               │   │
│  │  • /panic - Emergency mode activation                    │   │
│  └─────────────────────────────────────────────────────────┘   │
│                         │                                         │
│  ┌─────────────────────▼─────────────────────────────────────┐ │
│  │  POSTGRESQL + POSTGIS                                      │ │
│  │  Tables:                                                    │ │
│  │  • risk_zones (id, name, severity, geometry, active)      │ │
│  │  • crowd_density (id, location, time_range, level)        │ │
│  │  • time_multipliers (hour_start, hour_end, multiplier)    │ │
│  │  • panic_events (id, user_id, location, timestamp)        │ │
│  │  • routes_cache (source, dest, route_data, safety_score)  │ │
│  │                                                             │ │
│  │  Extensions: PostGIS for spatial queries                   │ │
│  └─────────────────────────────────────────────────────────────┘ │
│                         │                                         │
│  ┌─────────────────────▼─────────────────────────────────────┐ │
│  │  REALTIME (WebSocket pub/sub)                              │ │
│  │  Channels:                                                  │ │
│  │  • route:update - Live route/safety updates                │ │
│  │  • panic:alert - Emergency broadcasts                      │ │
│  └─────────────────────────────────────────────────────────────┘ │
└───────────────────────────────────────────────────────────────────┘
                         │
                         │ External HTTP
                         │
┌────────────────────────▼────────────────────────────────────────┐
│                    EXTERNAL SERVICES                             │
│  • Mapbox Directions API (route geometry)                       │
│  • Mapbox Geocoding API (address → lat/lng)                     │
│  • [Optional] Twilio (SMS/call alerts - simulated in prototype) │
└──────────────────────────────────────────────────────────────────┘
```

---

## Component Justifications

### 1. **Frontend: React + TypeScript + Tailwind CSS**
- **Why**: Already set up, type-safe, component-based architecture for complex UI states
- **Mapbox GL JS**: Industry-standard, performant WebGL maps with rich routing/geocoding APIs
- **Web Speech API**: Native browser voice recognition (no API costs) with fallback to cloud TTS

### 2. **Backend: Supabase Edge Functions (Deno)**
- **Why**: Serverless, auto-scaling, built-in auth, minimal devops overhead
- **Deno**: Modern TypeScript runtime, secure by default, npm package support
- **Eliminates**: Need for separate Node.js server, Docker orchestration for backend

### 3. **Database: PostgreSQL + PostGIS**
- **Why**: Supabase provides managed PostgreSQL with PostGIS extension for geospatial queries
- **PostGIS**: Spatial indexes (GIST), geometry operations (ST_Within, ST_Distance), polygon containment
- **Replaces**: Need for separate geospatial service like MongoDB + GeoJSON

### 4. **Real-time: Supabase Realtime**
- **Why**: Built-in WebSocket pub/sub with channels, auth integration, presence tracking
- **Use cases**: Panic alerts, live route updates, location sharing
- **Replaces**: Socket.io server, Redis pub/sub

### 5. **Caching: PostgreSQL Materialized Views**
- **Why**: Precompute expensive safety scores, cache route calculations
- **Alternative**: Could add Redis for hot-path caching (future optimization)

### 6. **DevOps: Supabase CLI + GitHub Actions**
- **Why**: Managed deployments, database migrations, Edge Function CI/CD
- **Docker**: Only needed for local development with PostGIS

---

## Data Flow Sequences

### Sequence 1: Route Calculation with Safety Scoring

```
User → "Navigate to Central Park"
  ↓
Frontend (Voice/Text Input)
  ↓ 1. Normalize intent
  ↓ 2. Geocode destination
  ↓ 3. POST /api/route { source, destination, preference: "safest" }
  ↓
Edge Function: /route
  ↓ 4. Call Mapbox Directions API → get 2-3 candidate routes
  ↓ 5. For each route:
  ↓     • Sample 10-20 points along path
  ↓     • Query risk_zones (ST_Within) for each point
  ↓     • Query crowd_density for current time
  ↓     • Query time_multipliers for time-of-day risk
  ↓     • Calculate aggregate safety score (weighted formula)
  ↓ 6. Rank routes by score (safest) or duration (fastest)
  ↓ 7. Return top 2 routes with safety breakdown
  ↓
Frontend
  ↓ 8. Render routes on map (color-coded by safety)
  ↓ 9. Display SafetyScoreCard with breakdown
  ↓ 10. TTS: "Safer route found, 12 minutes"
```

### Sequence 2: Panic Mode Activation

```
User → Presses Panic Button / Says "Help"
  ↓
Frontend
  ↓ 1. Get current location (Geolocation API)
  ↓ 2. POST /api/panic { location, user_id }
  ↓ 3. Publish to Realtime channel: panic:alert
  ↓ 4. Switch UI to RED theme + pulsing animation
  ↓ 5. TTS: "Emergency mode activated"
  ↓
Edge Function: /panic
  ↓ 6. Log panic_events table
  ↓ 7. Query nearest safe zones (ST_Distance)
  ↓ 8. [Simulated] Send alerts to emergency contacts
  ↓ 9. Return { status, safe_zones, shared_with }
  ↓
Frontend
  ↓ 10. Display safe zones on map
  ↓ 11. Show contact sharing status
  ↓ 12. Start live location broadcasting (Realtime)
```

---

## Geospatial Query Strategy

### Risk Zone Lookup (Point-in-Polygon)
```sql
SELECT id, name, severity
FROM risk_zones
WHERE ST_Within(
  ST_SetSRID(ST_MakePoint($lng, $lat), 4326),
  geometry
) AND active = true;
```

### Nearest Safe Zones (Distance-based)
```sql
SELECT id, name, ST_Distance(
  geometry::geography,
  ST_SetSRID(ST_MakePoint($lng, $lat), 4326)::geography
) AS distance_m
FROM risk_zones
WHERE severity <= 2
ORDER BY distance_m
LIMIT 5;
```

### Route Sampling for Safety Score
- Use Turf.js `along()` to sample points every 100-200m along route LineString
- Batch query all points against risk_zones in single SQL query (ST_DWithin for efficiency)

---

## Scalability Considerations

| Component | Current | Scale to 10K users | Scale to 100K users |
|-----------|---------|---------------------|---------------------|
| Edge Functions | Supabase free tier | Paid tier (auto-scale) | Dedicated compute |
| PostgreSQL | Shared | Dedicated Postgres | Read replicas + sharding |
| Realtime | WebSocket channels | Channel-per-region | Custom WebSocket cluster |
| Mapbox API | 50K requests/mo | Paid tier | Enterprise + caching |

---

## Security Architecture

### Authentication
- Supabase Auth with JWT tokens
- Row-level security (RLS) policies on all tables
- Edge Functions validate JWT on every request

### Location Privacy
- Location data encrypted at rest (PostgreSQL encryption)
- Panic events expire after 24 hours (TTL job)
- No location tracking unless user explicitly shares
- Contacts must pre-authorize to receive alerts

### Rate Limiting
- Edge Functions: 100 requests/min per user (Supabase built-in)
- Panic endpoint: 5 requests/min to prevent abuse

---

## Cost Estimation (Monthly)

### Prototype / MVP (< 100 users)
- Supabase Free Tier: $0
- Mapbox (50K requests): $0
- **Total: $0/month**

### Production (1,000 active users, 10K routes/day)
- Supabase Pro: $25/month
- Mapbox (300K requests): ~$15/month
- Edge Functions (1M invocations): ~$10/month
- **Total: ~$50/month**

### Scale (10K users, 100K routes/day)
- Supabase Team: $599/month (dedicated resources)
- Mapbox: ~$150/month
- Edge Functions: ~$80/month
- **Total: ~$830/month**

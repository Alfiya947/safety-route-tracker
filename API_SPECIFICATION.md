# Safra AI – API Specification

## Base URL
- **Local Development**: `http://localhost:54321/functions/v1`
- **Production**: `https://<project-id>.supabase.co/functions/v1`

## Authentication
All endpoints require JWT bearer token in header:
```
Authorization: Bearer <supabase_anon_key_or_user_jwt>
```

---

## Endpoints

### 1. POST `/route`
Calculate route with safety scoring.

**Request:**
```json
{
  "source": {
    "lat": 40.7580,
    "lng": -73.9855
  },
  "destination": {
    "lat": 40.7829,
    "lng": -73.9654
  },
  "preference": "safest",
  "time": "2024-01-15T20:30:00Z"
}
```

**Request Schema:**
```typescript
interface RouteRequest {
  source: {
    lat: number;    // -90 to 90
    lng: number;    // -180 to 180
  };
  destination: {
    lat: number;
    lng: number;
  };
  preference: "fastest" | "safest";
  time?: string;    // ISO8601, defaults to current time
}
```

**Response (200 OK):**
```json
{
  "routes": [
    {
      "id": "route_1",
      "geometry": {
        "type": "LineString",
        "coordinates": [
          [-73.9855, 40.7580],
          [-73.9845, 40.7590],
          [-73.9654, 40.7829]
        ]
      },
      "distance_m": 3420,
      "duration_s": 720,
      "safety_score": 87,
      "risk_breakdown": {
        "lighting_level": 75,
        "crowd_level": 90,
        "danger_zone_risk": 5,
        "time_of_day_risk": 35
      },
      "recommended": true,
      "warnings": [
        {
          "location": {
            "lat": 40.7650,
            "lng": -73.9750
          },
          "message": "Low lighting area ahead",
          "severity": "medium"
        }
      ]
    },
    {
      "id": "route_2",
      "geometry": {
        "type": "LineString",
        "coordinates": [
          [-73.9855, 40.7580],
          [-73.9800, 40.7700],
          [-73.9654, 40.7829]
        ]
      },
      "distance_m": 3180,
      "duration_s": 660,
      "safety_score": 72,
      "risk_breakdown": {
        "lighting_level": 60,
        "crowd_level": 70,
        "danger_zone_risk": 25,
        "time_of_day_risk": 40
      },
      "recommended": false,
      "warnings": [
        {
          "location": {
            "lat": 40.7700,
            "lng": -73.9800
          },
          "message": "High-risk zone within 100m",
          "severity": "high"
        }
      ]
    }
  ],
  "metadata": {
    "preference_applied": "safest",
    "calculation_time_ms": 342,
    "cached": false
  }
}
```

**Response Schema:**
```typescript
interface RouteResponse {
  routes: Route[];
  metadata: {
    preference_applied: "fastest" | "safest";
    calculation_time_ms: number;
    cached: boolean;
  };
}

interface Route {
  id: string;
  geometry: GeoJSON.LineString;
  distance_m: number;
  duration_s: number;
  safety_score: number;  // 0-100
  risk_breakdown: RiskBreakdown;
  recommended: boolean;
  warnings: Warning[];
}

interface RiskBreakdown {
  lighting_level: number;      // 0-100, higher = better lit
  crowd_level: number;          // 0-100, higher = more crowded/safer
  danger_zone_risk: number;     // 0-100, higher = more dangerous
  time_of_day_risk: number;     // 0-100, higher = riskier time
}

interface Warning {
  location: { lat: number; lng: number };
  message: string;
  severity: "low" | "medium" | "high";
}
```

**Error Response (400):**
```json
{
  "error": "invalid_coordinates",
  "message": "Destination coordinates out of bounds",
  "details": {
    "field": "destination.lat",
    "value": 95.0,
    "constraint": "must be between -90 and 90"
  }
}
```

---

### 2. POST `/safety-score`
Calculate safety score for a specific location and time.

**Request:**
```json
{
  "location": {
    "lat": 40.7580,
    "lng": -73.9855
  },
  "time": "2024-01-15T20:30:00Z"
}
```

**Response (200 OK):**
```json
{
  "score": 68,
  "grade": "medium",
  "breakdown": {
    "lighting_level": 45,
    "crowd_level": 60,
    "danger_zone_risk": 30,
    "time_of_day_risk": 40
  },
  "factors": {
    "nearby_risk_zones": [
      {
        "id": "zone_123",
        "name": "High Crime Area - 5th Ave",
        "severity": 4,
        "distance_m": 150
      }
    ],
    "crowd_density": "medium",
    "is_night": true,
    "lighting_quality": "poor"
  },
  "recommendations": [
    "Consider alternative route with better lighting",
    "Higher foot traffic area 200m north"
  ]
}
```

**Response Schema:**
```typescript
interface SafetyScoreResponse {
  score: number;  // 0-100
  grade: "safe" | "medium" | "dangerous";
  breakdown: RiskBreakdown;
  factors: {
    nearby_risk_zones: Array<{
      id: string;
      name: string;
      severity: number;  // 1-5
      distance_m: number;
    }>;
    crowd_density: "low" | "medium" | "high";
    is_night: boolean;
    lighting_quality: "excellent" | "good" | "fair" | "poor";
  };
  recommendations: string[];
}
```

---

### 3. GET `/risk-zones`
Retrieve all active risk zones as GeoJSON.

**Query Parameters:**
- `bbox` (optional): Bounding box as `minLng,minLat,maxLng,maxLat`
- `severity_min` (optional): Minimum severity (1-5)

**Request:**
```
GET /risk-zones?bbox=-74.0,40.7,-73.9,40.8&severity_min=3
```

**Response (200 OK):**
```json
{
  "type": "FeatureCollection",
  "features": [
    {
      "type": "Feature",
      "id": "zone_001",
      "geometry": {
        "type": "Polygon",
        "coordinates": [
          [
            [-73.9855, 40.7580],
            [-73.9845, 40.7580],
            [-73.9845, 40.7590],
            [-73.9855, 40.7590],
            [-73.9855, 40.7580]
          ]
        ]
      },
      "properties": {
        "name": "Times Square - High Pickpocket Area",
        "severity": 3,
        "risk_type": "theft",
        "active": true,
        "time_specific": false,
        "notes": "Elevated pickpocket activity, especially evenings"
      }
    }
  ]
}
```

---

### 4. GET `/crowd-level`
Get real-time crowd density for a location.

**Query Parameters:**
- `lat`: Latitude
- `lng`: Longitude
- `time` (optional): ISO8601 timestamp

**Request:**
```
GET /crowd-level?lat=40.7580&lng=-73.9855&time=2024-01-15T20:30:00Z
```

**Response (200 OK):**
```json
{
  "level": "medium",
  "value": 65,
  "description": "Moderate foot traffic",
  "safety_impact": "positive",
  "sources": ["historical_data", "time_of_day_model"],
  "confidence": 0.82
}
```

**Response Schema:**
```typescript
interface CrowdLevelResponse {
  level: "low" | "medium" | "high";
  value: number;  // 0-100
  description: string;
  safety_impact: "positive" | "neutral" | "negative";
  sources: string[];
  confidence: number;  // 0-1
}
```

---

### 5. POST `/panic`
Activate emergency panic mode.

**Request:**
```json
{
  "location": {
    "lat": 40.7580,
    "lng": -73.9855,
    "accuracy_m": 12
  },
  "trigger": "panic_button",
  "user_id": "user_abc123",
  "additional_info": {
    "battery_level": 45,
    "network_type": "cellular"
  }
}
```

**Request Schema:**
```typescript
interface PanicRequest {
  location: {
    lat: number;
    lng: number;
    accuracy_m?: number;
  };
  trigger: "panic_button" | "voice_command" | "shake_gesture";
  user_id: string;
  additional_info?: {
    battery_level?: number;
    network_type?: "wifi" | "cellular" | "offline";
    [key: string]: any;
  };
}
```

**Response (200 OK):**
```json
{
  "status": "active",
  "panic_id": "panic_xyz789",
  "timestamp": "2024-01-15T20:30:45Z",
  "location_shared_with": [
    {
      "contact_id": "contact_001",
      "name": "John Doe",
      "method": "sms",
      "status": "sent"
    },
    {
      "contact_id": "contact_002",
      "name": "Jane Smith",
      "method": "app_notification",
      "status": "delivered"
    }
  ],
  "nearest_safe_zones": [
    {
      "id": "safe_zone_01",
      "name": "Police Station - 5th Precinct",
      "type": "police_station",
      "distance_m": 320,
      "direction": "northeast",
      "location": {
        "lat": 40.7610,
        "lng": -73.9830
      },
      "contact": "911"
    },
    {
      "id": "safe_zone_02",
      "name": "24/7 Pharmacy - Well Lit",
      "type": "public_space",
      "distance_m": 450,
      "direction": "south",
      "location": {
        "lat": 40.7550,
        "lng": -73.9860
      }
    }
  ],
  "emergency_instructions": [
    "Stay in well-lit areas",
    "Move toward nearest safe zone (320m NE)",
    "Keep app open for continuous location sharing",
    "Call 911 if immediate danger"
  ],
  "simulated_alerts": [
    {
      "type": "sms",
      "to": "+1234567890",
      "message": "EMERGENCY: Sarah has activated panic mode at 40.7580, -73.9855. Track: https://safra.ai/track/panic_xyz789",
      "sent_at": "2024-01-15T20:30:46Z"
    }
  ]
}
```

**Response Schema:**
```typescript
interface PanicResponse {
  status: "active" | "cancelled" | "resolved";
  panic_id: string;
  timestamp: string;
  location_shared_with: Array<{
    contact_id: string;
    name: string;
    method: "sms" | "call" | "app_notification";
    status: "sent" | "delivered" | "failed";
  }>;
  nearest_safe_zones: SafeZone[];
  emergency_instructions: string[];
  simulated_alerts: Array<{
    type: string;
    to: string;
    message: string;
    sent_at: string;
  }>;
}

interface SafeZone {
  id: string;
  name: string;
  type: "police_station" | "hospital" | "fire_station" | "public_space";
  distance_m: number;
  direction: string;
  location: { lat: number; lng: number };
  contact?: string;
}
```

---

### 6. POST `/geocode`
Convert address to coordinates or reverse geocode.

**Request (Forward):**
```json
{
  "address": "Times Square, New York, NY"
}
```

**Request (Reverse):**
```json
{
  "lat": 40.7580,
  "lng": -73.9855
}
```

**Response (200 OK):**
```json
{
  "results": [
    {
      "formatted_address": "Times Square, Manhattan, NY 10036, USA",
      "location": {
        "lat": 40.758,
        "lng": -73.9855
      },
      "confidence": 0.95,
      "place_type": "poi"
    }
  ]
}
```

---

## WebSocket / Realtime Channels

### Channel: `route:updates`
Subscribe to live route recalculations and safety updates.

**Subscribe:**
```typescript
const channel = supabase
  .channel('route:updates')
  .on('broadcast', { event: 'route_update' }, (payload) => {
    console.log(payload);
  })
  .subscribe();
```

**Message Format:**
```json
{
  "event": "route_update",
  "payload": {
    "route_id": "route_1",
    "safety_score": 82,
    "change_reason": "risk_zone_deactivated",
    "updated_at": "2024-01-15T20:35:00Z",
    "recommendation": "Continue on current route"
  }
}
```

### Channel: `panic:alert`
Broadcast panic events to emergency contacts.

**Message Format:**
```json
{
  "event": "panic_alert",
  "payload": {
    "panic_id": "panic_xyz789",
    "user_id": "user_abc123",
    "user_name": "Sarah Johnson",
    "location": {
      "lat": 40.7580,
      "lng": -73.9855,
      "accuracy_m": 12
    },
    "timestamp": "2024-01-15T20:30:45Z",
    "status": "active",
    "tracking_url": "https://safra.ai/track/panic_xyz789"
  }
}
```

---

## Error Responses

All endpoints return consistent error format:

**Schema:**
```typescript
interface ErrorResponse {
  error: string;           // Machine-readable error code
  message: string;         // Human-readable message
  details?: any;           // Additional context
  request_id?: string;     // For support debugging
}
```

**Common Error Codes:**
- `invalid_coordinates` - Lat/lng out of bounds
- `geocoding_failed` - Address not found
- `route_not_found` - No valid route between points
- `rate_limit_exceeded` - Too many requests
- `unauthorized` - Invalid or missing JWT
- `internal_error` - Server error (500)

**Example:**
```json
{
  "error": "rate_limit_exceeded",
  "message": "Maximum 100 requests per minute exceeded",
  "details": {
    "limit": 100,
    "reset_at": "2024-01-15T20:31:00Z"
  },
  "request_id": "req_abc123xyz"
}
```

---

## Rate Limits

| Endpoint | Limit | Window |
|----------|-------|--------|
| `/route` | 60 | per minute |
| `/safety-score` | 120 | per minute |
| `/risk-zones` | 30 | per minute |
| `/crowd-level` | 120 | per minute |
| `/panic` | 5 | per minute |
| `/geocode` | 60 | per minute |

Exceeded limits return `429 Too Many Requests` with `Retry-After` header.

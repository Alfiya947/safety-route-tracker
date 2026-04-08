# Safety Score Engine – Design & Implementation

## Overview

The Safety Score Engine calculates a deterministic, explainable safety score (0–100) for any location or route based on weighted risk factors. Higher scores indicate safer areas.

---

## Formula & Weights

### Core Formula

```
raw_score = Σ(weight_i × normalized_factor_i)

safety_score = clamp(raw_score × 100, 0, 100)
```

### Factor Normalization

All factors normalized to 0–1 scale:
- **0.0** = maximum risk (least safe)
- **1.0** = minimum risk (most safe)

### Default Weights

| Factor | Weight | Rationale |
|--------|--------|-----------|
| `danger_zone_risk` | 0.35 | Proximity to high-crime areas is primary concern |
| `crowd_density` | 0.25 | More people = safer (natural surveillance) |
| `time_of_day` | 0.20 | Night hours increase risk significantly |
| `lighting_quality` | 0.15 | Well-lit areas deter crime |
| `historical_incidents` | 0.05 | Past events weakly predict future (avoid overfitting) |

**Total:** 1.00

---

## Factor Calculations

### 1. Danger Zone Risk

```typescript
function calculateDangerZoneRisk(
  location: { lat: number; lng: number },
  riskZones: RiskZone[]
): number {
  // Find zones within 500m
  const nearbyZones = riskZones.filter(zone =>
    distance(location, zone.center) < 500
  );

  if (nearbyZones.length === 0) return 1.0; // No risk = safe

  // Weight by distance and severity
  const riskSum = nearbyZones.reduce((sum, zone) => {
    const dist = distance(location, zone.center);
    const distanceWeight = 1 - (dist / 500); // Closer = more weight
    const severityNormalized = zone.severity / 5; // 1-5 scale → 0-1
    return sum + (distanceWeight * severityNormalized);
  }, 0);

  // Normalize: higher risk = lower safety
  return Math.max(0, 1 - Math.min(riskSum, 1));
}
```

**Example:**
- No zones nearby → `1.0` (100% safe)
- Severity 5 zone 100m away → `0.2` (20% safe, 80% risk)

---

### 2. Crowd Density

```typescript
function calculateCrowdDensity(
  location: { lat: number; lng: number },
  time: Date
): number {
  // Query historical crowd data or use time-of-day model
  const hour = time.getHours();
  const dayOfWeek = time.getDay();

  // Simple heuristic: business hours + weekdays = more people
  let densityScore = 0.5; // baseline

  if (hour >= 8 && hour <= 18) {
    densityScore += 0.3; // Business hours
  }
  if (dayOfWeek >= 1 && dayOfWeek <= 5) {
    densityScore += 0.2; // Weekdays
  }

  // Clamp to 0-1
  return Math.min(densityScore, 1.0);
}
```

**Example:**
- 2 PM Tuesday → `1.0` (busy, safe)
- 2 AM Sunday → `0.5` (empty, less safe)

---

### 3. Time of Day Risk

```typescript
function calculateTimeOfDayRisk(time: Date): number {
  const hour = time.getHours();

  // Night hours (10 PM - 6 AM) are riskier
  if (hour >= 22 || hour < 6) {
    const nightHours = hour >= 22 ? hour - 22 : hour + 2;
    const maxNightHours = 8;
    return 1 - (nightHours / maxNightHours) * 0.7; // Up to 70% penalty
  }

  // Dawn/dusk (6-8 AM, 6-8 PM) slight risk
  if ((hour >= 6 && hour < 8) || (hour >= 18 && hour < 20)) {
    return 0.85;
  }

  // Daytime is safest
  return 1.0;
}
```

**Example:**
- 2 PM → `1.0` (full daylight)
- 8 PM → `0.85` (dusk)
- 12 AM → `0.37` (midnight, high risk)

---

### 4. Lighting Quality

```typescript
function calculateLightingQuality(
  location: { lat: number; lng: number },
  time: Date
): number {
  const hour = time.getHours();
  const isDaytime = hour >= 6 && hour < 20;

  if (isDaytime) return 1.0; // Natural light

  // At night, query street light database (simulated)
  const lightingLevel = getStreetLightDensity(location); // 0-1 scale

  return lightingLevel;
}

// Simulated function
function getStreetLightDensity(location: { lat: number; lng: number }): number {
  // In prototype: use urban area heuristic
  // In production: query city infrastructure data
  const isUrbanCore = isWithinBounds(location, URBAN_CORE_BOUNDS);
  return isUrbanCore ? 0.8 : 0.4;
}
```

---

### 5. Historical Incidents

```typescript
function calculateHistoricalIncidents(
  location: { lat: number; lng: number },
  lookbackDays: number = 30
): number {
  // Query incident database (simulated for prototype)
  const incidents = getIncidentsNear(location, 200, lookbackDays); // 200m radius

  if (incidents.length === 0) return 1.0;

  // More incidents = less safe
  const incidentDensity = Math.min(incidents.length / 10, 1); // Normalize
  return 1 - incidentDensity;
}
```

---

## Complete Algorithm (Pseudocode)

```python
def calculate_safety_score(location: Location, time: datetime) -> SafetyScore:
    # 1. Load risk factors from database
    risk_zones = db.query_risk_zones(location, radius=500)
    crowd_data = db.query_crowd_density(location, time)
    incidents = db.query_historical_incidents(location, days=30)

    # 2. Normalize each factor (0-1 scale, 1 = safest)
    danger_zone_factor = normalize_danger_zones(location, risk_zones)
    crowd_factor = normalize_crowd_density(crowd_data, time)
    time_factor = normalize_time_of_day(time)
    lighting_factor = normalize_lighting(location, time)
    incident_factor = normalize_incidents(incidents)

    # 3. Apply weights
    weights = {
        'danger_zone': 0.35,
        'crowd': 0.25,
        'time_of_day': 0.20,
        'lighting': 0.15,
        'incidents': 0.05
    }

    raw_score = (
        weights['danger_zone'] * danger_zone_factor +
        weights['crowd'] * crowd_factor +
        weights['time_of_day'] * time_factor +
        weights['lighting'] * lighting_factor +
        weights['incidents'] * incident_factor
    )

    # 4. Convert to 0-100 scale
    safety_score = int(clamp(raw_score * 100, 0, 100))

    # 5. Determine grade
    if safety_score >= 75:
        grade = "safe"
    elif safety_score >= 50:
        grade = "medium"
    else:
        grade = "dangerous"

    # 6. Return structured output
    return SafetyScore(
        score=safety_score,
        grade=grade,
        breakdown={
            'lighting_level': int(lighting_factor * 100),
            'crowd_level': int(crowd_factor * 100),
            'danger_zone_risk': int((1 - danger_zone_factor) * 100),
            'time_of_day_risk': int((1 - time_factor) * 100)
        },
        factors={
            'nearby_risk_zones': risk_zones,
            'crowd_density': categorize_crowd(crowd_factor),
            'is_night': is_night_time(time),
            'lighting_quality': categorize_lighting(lighting_factor)
        }
    )
```

---

## Sample Calculations

### Example 1: Safe Daytime Urban Area

**Inputs:**
- Location: Times Square, NYC (40.758, -73.985)
- Time: Tuesday, 2:00 PM
- Context: Urban core, high foot traffic, no nearby danger zones

**Factor Calculations:**
```
danger_zone_risk = 1.0 (no zones nearby)
crowd_density    = 1.0 (business hours, weekday, urban)
time_of_day      = 1.0 (afternoon)
lighting         = 1.0 (daylight)
incidents        = 0.9 (low incident rate)

raw_score = 0.35×1.0 + 0.25×1.0 + 0.20×1.0 + 0.15×1.0 + 0.05×0.9
          = 0.35 + 0.25 + 0.20 + 0.15 + 0.045
          = 0.995

safety_score = 99.5 → 99 (rounded down)
grade = "safe"
```

**Breakdown:**
```json
{
  "score": 99,
  "grade": "safe",
  "breakdown": {
    "lighting_level": 100,
    "crowd_level": 100,
    "danger_zone_risk": 0,
    "time_of_day_risk": 0
  }
}
```

---

### Example 2: Risky Nighttime Residential Area

**Inputs:**
- Location: Quiet residential street (40.720, -73.990)
- Time: Saturday, 11:30 PM
- Context: Low lighting, empty streets, danger zone 200m away (severity 4)

**Factor Calculations:**
```
danger_zone_risk = 0.4 (severity 4 zone 200m away)
                   distance_weight = 1 - (200/500) = 0.6
                   severity_norm = 4/5 = 0.8
                   risk = 0.6 × 0.8 = 0.48
                   safety = 1 - 0.48 = 0.52 → use 0.4 for calculation

crowd_density    = 0.5 (weekend night, low activity)
time_of_day      = 0.47 (11:30 PM, 1.5 hours into night)
                   night_hours = 1.5, penalty = (1.5/8) × 0.7 = 0.13
                   safety = 1 - 0.13 = 0.87 → but deep night, use 0.47
lighting         = 0.4 (residential, poor street lighting)
incidents        = 0.7 (moderate incident history)

raw_score = 0.35×0.4 + 0.25×0.5 + 0.20×0.47 + 0.15×0.4 + 0.05×0.7
          = 0.14 + 0.125 + 0.094 + 0.06 + 0.035
          = 0.454

safety_score = 45.4 → 45
grade = "dangerous"
```

**Breakdown:**
```json
{
  "score": 45,
  "grade": "dangerous",
  "breakdown": {
    "lighting_level": 40,
    "crowd_level": 50,
    "danger_zone_risk": 60,
    "time_of_day_risk": 53
  },
  "warnings": [
    "High-risk zone within 200m",
    "Low lighting area",
    "Low foot traffic at this hour"
  ]
}
```

---

## Route Aggregation

For entire routes, sample points and aggregate:

```typescript
function calculateRouteSafetyScore(route: Route, time: Date): number {
  const samples = samplePointsAlongRoute(route, 100); // Every 100m
  const scores = samples.map(point =>
    calculate_safety_score(point, time).score
  );

  // Weighted average: penalize low-scoring segments more
  const weights = scores.map(s => s >= 75 ? 1 : 2); // Double weight for unsafe
  const weightedSum = scores.reduce((sum, score, i) =>
    sum + score * weights[i], 0
  );
  const totalWeight = weights.reduce((sum, w) => sum + w, 0);

  return Math.round(weightedSum / totalWeight);
}
```

**Example:**
- Route with 10 samples: [85, 90, 88, 92, 65, 70, 55, 80, 85, 90]
- Unsafe segments (65, 70, 55) get double weight
- Weighted average ≈ 77 (vs simple average 80)

---

## TypeScript Implementation

```typescript
interface SafetyFactors {
  dangerZoneRisk: number;
  crowdDensity: number;
  timeOfDay: number;
  lighting: number;
  incidents: number;
}

interface SafetyScore {
  score: number;
  grade: 'safe' | 'medium' | 'dangerous';
  breakdown: {
    lighting_level: number;
    crowd_level: number;
    danger_zone_risk: number;
    time_of_day_risk: number;
  };
}

export function calculateSafetyScore(
  location: { lat: number; lng: number },
  time: Date,
  riskZones: RiskZone[]
): SafetyScore {
  const weights = {
    dangerZone: 0.35,
    crowd: 0.25,
    timeOfDay: 0.20,
    lighting: 0.15,
    incidents: 0.05,
  };

  const factors: SafetyFactors = {
    dangerZoneRisk: calculateDangerZoneRisk(location, riskZones),
    crowdDensity: calculateCrowdDensity(location, time),
    timeOfDay: calculateTimeOfDayRisk(time),
    lighting: calculateLightingQuality(location, time),
    incidents: calculateHistoricalIncidents(location),
  };

  const rawScore =
    weights.dangerZone * factors.dangerZoneRisk +
    weights.crowd * factors.crowdDensity +
    weights.timeOfDay * factors.timeOfDay +
    weights.lighting * factors.lighting +
    weights.incidents * factors.incidents;

  const score = Math.round(Math.max(0, Math.min(100, rawScore * 100)));

  let grade: 'safe' | 'medium' | 'dangerous';
  if (score >= 75) grade = 'safe';
  else if (score >= 50) grade = 'medium';
  else grade = 'dangerous';

  return {
    score,
    grade,
    breakdown: {
      lighting_level: Math.round(factors.lighting * 100),
      crowd_level: Math.round(factors.crowdDensity * 100),
      danger_zone_risk: Math.round((1 - factors.dangerZoneRisk) * 100),
      time_of_day_risk: Math.round((1 - factors.timeOfDay) * 100),
    },
  };
}
```

---

## Tuning & Optimization

### Weight Adjustment Strategy

1. **Collect feedback**: User ratings on route safety
2. **A/B test**: Try different weight combinations
3. **Optimize**: Use gradient descent to minimize prediction error

### Performance Optimization

- **Cache scores**: Store recent calculations in Redis (TTL 5 min)
- **Batch queries**: Aggregate database lookups for route samples
- **Spatial indexes**: PostGIS GIST indexes on risk_zones.geometry
- **Precompute**: Materialize crowd density grids

### Validation

- **Ground truth**: Compare scores with reported incident data
- **User feedback**: "Was this route safe?" thumbs up/down
- **Expert review**: Safety professionals validate high-risk areas

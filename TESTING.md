# Testing Plan – Safra AI

## Testing Strategy

### Test Pyramid
```
        ┌──────────┐
        │   E2E    │  10% - Critical user flows
        ├──────────┤
        │Integration│ 30% - API + component interaction
        ├──────────┤
        │   Unit    │ 60% - Business logic, calculations
        └──────────┘
```

---

## Unit Tests

### Safety Score Engine

**File**: `src/lib/safety-score.test.ts`

```typescript
describe('calculateSafetyScore', () => {
  it('should return 100 for perfectly safe area', () => {
    const location = { lat: 40.7580, lng: -73.9855 };
    const time = new Date('2024-01-15T14:00:00Z'); // 2 PM
    const riskZones = []; // No danger zones

    const result = calculateSafetyScore(location, time, riskZones);

    expect(result.score).toBeGreaterThanOrEqual(95);
    expect(result.grade).toBe('safe');
  });

  it('should penalize nighttime locations', () => {
    const location = { lat: 40.7580, lng: -73.9855 };
    const dayTime = new Date('2024-01-15T14:00:00Z');
    const nightTime = new Date('2024-01-15T23:00:00Z');

    const dayScore = calculateSafetyScore(location, dayTime, []);
    const nightScore = calculateSafetyScore(location, nightTime, []);

    expect(nightScore.score).toBeLessThan(dayScore.score);
    expect(nightScore.breakdown.time_of_day_risk).toBeGreaterThan(30);
  });

  it('should detect nearby danger zones', () => {
    const location = { lat: 40.7580, lng: -73.9855 };
    const riskZones = [
      {
        id: 'zone_1',
        name: 'High Crime Area',
        severity: 5,
        distance_m: 100, // Very close
      },
    ];

    const result = calculateSafetyScore(location, new Date(), riskZones);

    expect(result.score).toBeLessThan(75);
    expect(result.grade).not.toBe('safe');
    expect(result.factors.nearby_risk_zones.length).toBeGreaterThan(0);
  });

  it('should handle edge cases', () => {
    // Midnight, multiple danger zones, low crowd
    const location = { lat: 40.7580, lng: -73.9855 };
    const time = new Date('2024-01-15T00:00:00Z');
    const riskZones = [
      { id: '1', name: 'Zone 1', severity: 5, distance_m: 50 },
      { id: '2', name: 'Zone 2', severity: 4, distance_m: 150 },
    ];

    const result = calculateSafetyScore(location, time, riskZones);

    expect(result.score).toBeLessThan(50);
    expect(result.grade).toBe('dangerous');
    expect(result.recommendations.length).toBeGreaterThan(0);
  });
});
```

### Voice NLU

**File**: `src/lib/voice.test.ts`

```typescript
describe('parseIntent', () => {
  it('should parse navigation commands', () => {
    const tests = [
      { input: 'Navigate to Times Square', expected: 'navigate_to' },
      { input: 'Take me to Central Park', expected: 'navigate_to' },
      { input: 'Go to Brooklyn Bridge', expected: 'navigate_to' },
    ];

    tests.forEach(({ input, expected }) => {
      const result = parseIntent(input);
      expect(result.intent).toBe(expected);
      expect(result.slots.destination).toBeDefined();
    });
  });

  it('should recognize panic commands', () => {
    const panicInputs = ['Help', 'Emergency', 'I need help', 'I feel unsafe'];

    panicInputs.forEach((input) => {
      const result = parseIntent(input);
      expect(result.intent).toBe('help_panic');
    });
  });

  it('should handle unknown commands', () => {
    const result = parseIntent('random gibberish xyz');
    expect(result.intent).toBe('unknown');
    expect(result.confidence).toBe(0);
  });
});
```

---

## Integration Tests

### API Endpoints

**File**: `tests/api.test.ts`

```typescript
describe('Safety Score API', () => {
  it('should return valid safety score', async () => {
    const response = await fetch('/functions/v1/safety-score', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        location: { lat: 40.7580, lng: -73.9855 },
      }),
    });

    expect(response.ok).toBe(true);
    const data = await response.json();

    expect(data.score).toBeGreaterThanOrEqual(0);
    expect(data.score).toBeLessThanOrEqual(100);
    expect(data.grade).toMatch(/^(safe|medium|dangerous)$/);
    expect(data.breakdown).toHaveProperty('lighting_level');
    expect(data.breakdown).toHaveProperty('crowd_level');
  });

  it('should validate input coordinates', async () => {
    const response = await fetch('/functions/v1/safety-score', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        location: { lat: 999, lng: -73.9855 }, // Invalid
      }),
    });

    expect(response.status).toBe(400);
    const error = await response.json();
    expect(error.error).toBeDefined();
  });
});

describe('Panic API', () => {
  it('should activate panic mode and return safe zones', async () => {
    const response = await fetch('/functions/v1/panic', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        location: { lat: 40.7580, lng: -73.9855 },
        trigger: 'panic_button',
        user_id: 'test_user',
      }),
    });

    expect(response.ok).toBe(true);
    const data = await response.json();

    expect(data.panic_id).toBeDefined();
    expect(data.status).toBe('active');
    expect(data.nearest_safe_zones).toBeInstanceOf(Array);
    expect(data.nearest_safe_zones.length).toBeGreaterThan(0);
  });

  it('should rate limit panic requests', async () => {
    // Make 6 rapid requests (limit is 5/min)
    const requests = Array(6).fill(null).map(() =>
      fetch('/functions/v1/panic', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          location: { lat: 40.7580, lng: -73.9855 },
          trigger: 'panic_button',
          user_id: 'test_user',
        }),
      })
    );

    const responses = await Promise.all(requests);
    const rateLimited = responses.some(r => r.status === 429);

    expect(rateLimited).toBe(true);
  });
});
```

### Database Queries

**File**: `tests/database.test.ts`

```typescript
describe('PostGIS Queries', () => {
  it('should find risk zones within radius', async () => {
    const { data, error } = await supabase.rpc('get_nearby_risk_zones', {
      p_lat: 40.7580,
      p_lng: -73.9855,
      p_radius: 500,
    });

    expect(error).toBeNull();
    expect(data).toBeInstanceOf(Array);

    if (data.length > 0) {
      expect(data[0]).toHaveProperty('id');
      expect(data[0]).toHaveProperty('severity');
      expect(data[0]).toHaveProperty('distance_m');
    }
  });

  it('should find nearest safe zones', async () => {
    const { data, error } = await supabase.rpc('get_nearby_safe_zones', {
      p_lat: 40.7580,
      p_lng: -73.9855,
      p_limit: 5,
    });

    expect(error).toBeNull();
    expect(data).toBeInstanceOf(Array);
    expect(data.length).toBeGreaterThan(0);

    // Verify sorted by distance
    for (let i = 1; i < data.length; i++) {
      expect(data[i].distance_m).toBeGreaterThanOrEqual(data[i - 1].distance_m);
    }
  });
});
```

---

## E2E Tests

### Playwright Tests

**File**: `tests/e2e/user-flows.spec.ts`

```typescript
import { test, expect } from '@playwright/test';

test.describe('Core User Flows', () => {
  test('should display safety score on load', async ({ page }) => {
    await page.goto('http://localhost:5173');

    // Wait for safety score to load
    await page.waitForSelector('[data-testid="safety-score"]', { timeout: 5000 });

    const scoreText = await page.textContent('[data-testid="safety-score"]');
    const score = parseInt(scoreText || '0');

    expect(score).toBeGreaterThanOrEqual(0);
    expect(score).toBeLessThanOrEqual(100);
  });

  test('should handle text input navigation', async ({ page }) => {
    await page.goto('http://localhost:5173');

    // Type destination
    await page.fill('input[placeholder*="destination"]', 'Times Square');
    await page.press('input[placeholder*="destination"]', 'Enter');

    // Wait for alert or response
    await page.waitForSelector('[role="alert"]', { timeout: 5000 });

    const alertText = await page.textContent('[role="alert"]');
    expect(alertText).toContain('Times Square');
  });

  test('should activate panic mode', async ({ page }) => {
    await page.goto('http://localhost:5173');

    // Find and click SOS button (might need to hold - simulate with multiple clicks)
    const panicButton = page.locator('[aria-label*="panic"]').first();

    // Simulate hold by pressing and waiting
    await panicButton.click({ delay: 2000 });

    // Wait for panic UI changes
    await page.waitForSelector('text=/EMERGENCY/', { timeout: 3000 });

    // Verify red theme
    const bodyClass = await page.getAttribute('body', 'class');
    expect(bodyClass).toContain('red');

    // Verify safe zones displayed
    const safeZones = page.locator('text=/safe zone/i');
    await expect(safeZones.first()).toBeVisible();
  });

  test('should cancel panic mode', async ({ page }) => {
    await page.goto('http://localhost:5173');

    // Activate panic
    const panicButton = page.locator('[aria-label*="panic"]').first();
    await panicButton.click({ delay: 2000 });
    await page.waitForSelector('text=/EMERGENCY/', { timeout: 3000 });

    // Cancel
    await page.click('button:has-text("Cancel Emergency")');

    // Verify normal UI restored
    await page.waitForTimeout(500);
    const bodyClass = await page.getAttribute('body', 'class');
    expect(bodyClass).not.toContain('red');
  });
});

test.describe('Accessibility', () => {
  test('should have proper ARIA labels', async ({ page }) => {
    await page.goto('http://localhost:5173');

    // Check key interactive elements
    await expect(page.locator('[aria-label="Voice input"]')).toBeVisible();
    await expect(page.locator('[aria-label="Command input"]')).toBeVisible();
    await expect(page.locator('[aria-label*="panic"]')).toBeVisible();
  });

  test('should support keyboard navigation', async ({ page }) => {
    await page.goto('http://localhost:5173');

    // Tab through interactive elements
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');

    // Focus should be on input
    const focused = await page.evaluate(() => document.activeElement?.tagName);
    expect(['INPUT', 'BUTTON']).toContain(focused);
  });
});
```

---

## Demo Scenarios

### Scenario 1: Safe Daytime Route

```
Input: "Navigate to Times Square" at 2 PM
Expected:
  - Safety score: 85-100
  - Grade: "safe"
  - TTS: "Navigating to Times Square. Safety score loaded."
  - No warnings displayed
```

### Scenario 2: Risky Nighttime Area

```
Input: "Is this area safe?" at 11 PM near high-crime zone
Expected:
  - Safety score: 30-50
  - Grade: "dangerous"
  - Warnings: "Low lighting area", "High-risk zone nearby"
  - TTS: "Warning: This area has significant safety risks..."
```

### Scenario 3: Emergency Activation

```
Input: Hold SOS button for 2 seconds
Expected:
  - UI turns red
  - Alert: "EMERGENCY MODE ACTIVATED"
  - Safe zones displayed on map
  - TTS: "Emergency mode activated. Sharing your location..."
  - Console log shows panic_id
```

### Scenario 4: Voice Command

```
Input: Say "Help"
Expected:
  - Mic state: listening → processing → panic
  - Panic mode activates
  - Same behavior as Scenario 3
```

---

## Performance Tests

### Metrics to Monitor

```typescript
describe('Performance', () => {
  it('should calculate safety score in < 500ms', async () => {
    const start = Date.now();

    await getSafetyScore({ lat: 40.7580, lng: -73.9855 });

    const duration = Date.now() - start;
    expect(duration).toBeLessThan(500);
  });

  it('should handle 100 concurrent safety score requests', async () => {
    const requests = Array(100).fill(null).map(() =>
      getSafetyScore({ lat: 40.7580 + Math.random() * 0.1, lng: -73.9855 })
    );

    const results = await Promise.allSettled(requests);
    const successful = results.filter(r => r.status === 'fulfilled').length;

    expect(successful).toBeGreaterThanOrEqual(95); // 95% success rate
  });
});
```

---

## Running Tests

```bash
# Unit tests
npm test

# Integration tests
npm run test:integration

# E2E tests
npm run test:e2e

# All tests with coverage
npm run test:all -- --coverage

# Watch mode
npm test -- --watch
```

---

## CI/CD Integration

```yaml
# .github/workflows/test.yml
name: Tests
on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      - run: npm ci
      - run: npm run test:all
      - run: npm run build
```

---

## Coverage Targets

- Unit tests: **80%** statement coverage
- Integration tests: **70%** coverage of API endpoints
- E2E tests: **100%** coverage of critical user flows

---

## Known Issues

- Voice recognition only works in Chrome/Edge (WebKit Speech API)
- Panic mode realtime broadcasts require active Supabase connection
- Geocoding requires Mapbox token (gracefully degrades if missing)

/*
  # Safra AI - Database Schema

  ## Overview
  Complete database schema for Safra AI safety navigation system with geospatial support.

  ## New Tables

  1. **risk_zones** - Dangerous areas with severity ratings
  2. **crowd_density** - Time-based foot traffic patterns
  3. **time_multipliers** - Hour-based risk multipliers
  4. **panic_events** - Emergency activations
  5. **routes_cache** - Cached route calculations
  6. **lighting_data** - Street lighting quality by area
  7. **safe_zones** - Police stations, hospitals, safe public spaces

  ## Security
  - RLS enabled on all tables
  - Public read for safety-critical data (risk_zones, safe_zones)
  - Authenticated read for auxiliary data
  - User-scoped panic_events

  ## Indexes
  - Spatial GIST indexes on all geometry columns
  - Composite indexes for common query patterns
*/

-- Enable PostGIS extension
CREATE EXTENSION IF NOT EXISTS postgis;

-- 1. Risk Zones Table
CREATE TABLE IF NOT EXISTS risk_zones (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  severity integer NOT NULL CHECK (severity >= 1 AND severity <= 5),
  risk_type text NOT NULL,
  geometry geometry(Polygon, 4326) NOT NULL,
  active boolean DEFAULT true,
  time_specific boolean DEFAULT false,
  time_range text,
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS risk_zones_geometry_idx ON risk_zones USING GIST (geometry);
CREATE INDEX IF NOT EXISTS risk_zones_severity_idx ON risk_zones (severity) WHERE active = true;
CREATE INDEX IF NOT EXISTS risk_zones_active_idx ON risk_zones (active);

ALTER TABLE risk_zones ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'risk_zones' AND policyname = 'Public read access for active risk zones'
  ) THEN
    CREATE POLICY "Public read access for active risk zones"
      ON risk_zones FOR SELECT
      USING (active = true);
  END IF;
END $$;

-- 2. Crowd Density Table
CREATE TABLE IF NOT EXISTS crowd_density (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  location_name text NOT NULL,
  center geometry(Point, 4326) NOT NULL,
  hour_start integer NOT NULL CHECK (hour_start >= 0 AND hour_start <= 23),
  hour_end integer NOT NULL CHECK (hour_end >= 0 AND hour_end <= 23),
  day_type text NOT NULL CHECK (day_type IN ('weekday', 'weekend')),
  density_level decimal NOT NULL CHECK (density_level >= 0 AND density_level <= 1),
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS crowd_density_center_idx ON crowd_density USING GIST (center);
CREATE INDEX IF NOT EXISTS crowd_density_time_idx ON crowd_density (hour_start, hour_end, day_type);

ALTER TABLE crowd_density ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'crowd_density' AND policyname = 'Authenticated users can read crowd density'
  ) THEN
    CREATE POLICY "Authenticated users can read crowd density"
      ON crowd_density FOR SELECT
      TO authenticated
      USING (true);
  END IF;
END $$;

-- 3. Time Multipliers Table
CREATE TABLE IF NOT EXISTS time_multipliers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  hour_start integer NOT NULL CHECK (hour_start >= 0 AND hour_start <= 23),
  hour_end integer NOT NULL CHECK (hour_end >= 0 AND hour_end <= 24),
  multiplier decimal NOT NULL CHECK (multiplier > 0),
  reason text,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS time_multipliers_hours_idx ON time_multipliers (hour_start, hour_end);

ALTER TABLE time_multipliers ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'time_multipliers' AND policyname = 'Authenticated users can read time multipliers'
  ) THEN
    CREATE POLICY "Authenticated users can read time multipliers"
      ON time_multipliers FOR SELECT
      TO authenticated
      USING (true);
  END IF;
END $$;

-- 4. Panic Events Table
CREATE TABLE IF NOT EXISTS panic_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  location geometry(Point, 4326) NOT NULL,
  accuracy_m decimal,
  trigger text NOT NULL CHECK (trigger IN ('panic_button', 'voice_command', 'shake_gesture')),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'cancelled', 'resolved')),
  resolved_at timestamptz,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS panic_events_user_idx ON panic_events (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS panic_events_location_idx ON panic_events USING GIST (location);
CREATE INDEX IF NOT EXISTS panic_events_status_idx ON panic_events (status) WHERE status = 'active';

ALTER TABLE panic_events ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'panic_events' AND policyname = 'Users can read own panic events'
  ) THEN
    CREATE POLICY "Users can read own panic events"
      ON panic_events FOR SELECT
      TO authenticated
      USING (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'panic_events' AND policyname = 'Users can create own panic events'
  ) THEN
    CREATE POLICY "Users can create own panic events"
      ON panic_events FOR INSERT
      TO authenticated
      WITH CHECK (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'panic_events' AND policyname = 'Users can update own panic events'
  ) THEN
    CREATE POLICY "Users can update own panic events"
      ON panic_events FOR UPDATE
      TO authenticated
      USING (auth.uid() = user_id)
      WITH CHECK (auth.uid() = user_id);
  END IF;
END $$;

-- 5. Routes Cache Table
CREATE TABLE IF NOT EXISTS routes_cache (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source geometry(Point, 4326) NOT NULL,
  destination geometry(Point, 4326) NOT NULL,
  preference text NOT NULL CHECK (preference IN ('fastest', 'safest')),
  route_data jsonb NOT NULL,
  safety_score integer CHECK (safety_score >= 0 AND safety_score <= 100),
  expires_at timestamptz NOT NULL,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS routes_cache_source_dest_idx ON routes_cache USING gist(source, destination);
CREATE INDEX IF NOT EXISTS routes_cache_expires_idx ON routes_cache (expires_at);

ALTER TABLE routes_cache ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'routes_cache' AND policyname = 'Authenticated users can read cached routes'
  ) THEN
    CREATE POLICY "Authenticated users can read cached routes"
      ON routes_cache FOR SELECT
      TO authenticated
      USING (expires_at > now());
  END IF;
END $$;

-- 6. Lighting Data Table
CREATE TABLE IF NOT EXISTS lighting_data (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  area_name text NOT NULL,
  bounds geometry(Polygon, 4326) NOT NULL,
  lighting_quality decimal NOT NULL CHECK (lighting_quality >= 0 AND lighting_quality <= 1),
  description text,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS lighting_data_bounds_idx ON lighting_data USING GIST (bounds);

ALTER TABLE lighting_data ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'lighting_data' AND policyname = 'Authenticated users can read lighting data'
  ) THEN
    CREATE POLICY "Authenticated users can read lighting data"
      ON lighting_data FOR SELECT
      TO authenticated
      USING (true);
  END IF;
END $$;

-- 7. Safe Zones Table
CREATE TABLE IF NOT EXISTS safe_zones (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  type text NOT NULL CHECK (type IN ('police_station', 'hospital', 'fire_station', 'public_space')),
  location geometry(Point, 4326) NOT NULL,
  address text,
  contact text,
  hours text,
  notes text,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS safe_zones_location_idx ON safe_zones USING GIST (location);
CREATE INDEX IF NOT EXISTS safe_zones_type_idx ON safe_zones (type);

ALTER TABLE safe_zones ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'safe_zones' AND policyname = 'Public read access for safe zones'
  ) THEN
    CREATE POLICY "Public read access for safe zones"
      ON safe_zones FOR SELECT
      USING (true);
  END IF;
END $$;

-- Create function to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for risk_zones
DROP TRIGGER IF EXISTS update_risk_zones_updated_at ON risk_zones;
CREATE TRIGGER update_risk_zones_updated_at
  BEFORE UPDATE ON risk_zones
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Create function to clean expired cache entries
CREATE OR REPLACE FUNCTION clean_expired_routes_cache()
RETURNS void AS $$
BEGIN
  DELETE FROM routes_cache WHERE expires_at < now();
END;
$$ LANGUAGE plpgsql;

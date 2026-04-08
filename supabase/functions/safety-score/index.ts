import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface Location {
  lat: number;
  lng: number;
}

interface RiskZone {
  id: string;
  name: string;
  severity: number;
  distance_m: number;
}

interface SafetyFactors {
  dangerZoneRisk: number;
  crowdDensity: number;
  timeOfDay: number;
  lighting: number;
  incidents: number;
}

interface SafetyScore {
  score: number;
  grade: "safe" | "medium" | "dangerous";
  breakdown: {
    lighting_level: number;
    crowd_level: number;
    danger_zone_risk: number;
    time_of_day_risk: number;
  };
  factors: {
    nearby_risk_zones: RiskZone[];
    crowd_density: string;
    is_night: boolean;
    lighting_quality: string;
  };
  recommendations: string[];
}

function calculateTimeOfDayRisk(time: Date): number {
  const hour = time.getHours();

  if (hour >= 22 || hour < 6) {
    const nightHours = hour >= 22 ? hour - 22 : hour + 2;
    const maxNightHours = 8;
    return 1 - (nightHours / maxNightHours) * 0.7;
  }

  if ((hour >= 6 && hour < 8) || (hour >= 18 && hour < 20)) {
    return 0.85;
  }

  return 1.0;
}

function calculateCrowdDensity(
  location: Location,
  time: Date,
  crowdData: any[]
): number {
  const hour = time.getHours();
  const dayOfWeek = time.getDay();
  const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
  const dayType = isWeekend ? 'weekend' : 'weekday';

  for (const data of crowdData) {
    if (data.day_type === dayType &&
        hour >= data.hour_start &&
        hour < data.hour_end) {
      return Number(data.density_level);
    }
  }

  let densityScore = 0.5;

  if (hour >= 8 && hour <= 18) {
    densityScore += 0.3;
  }
  if (!isWeekend) {
    densityScore += 0.2;
  }

  return Math.min(densityScore, 1.0);
}

function calculateLightingQuality(
  location: Location,
  time: Date,
  lightingData: any[]
): number {
  const hour = time.getHours();
  const isDaytime = hour >= 6 && hour < 20;

  if (isDaytime) return 1.0;

  for (const data of lightingData) {
    return Number(data.lighting_quality);
  }

  return 0.5;
}

function categorizeValue(value: number, thresholds: { low: number; medium: number }): string {
  if (value >= thresholds.medium) return "high";
  if (value >= thresholds.low) return "medium";
  return "low";
}

async function calculateSafetyScore(
  location: Location,
  time: Date,
  supabase: any
): Promise<SafetyScore> {
  try {
    const { data: riskZones, error: zonesError } = await supabase
      .rpc('get_nearby_risk_zones', {
        p_lat: location.lat,
        p_lng: location.lng,
        p_radius: 500
      })
      .eq('active', true);

    if (zonesError) {
      console.error('Error fetching risk zones:', zonesError);
    }

    const nearbyZones: RiskZone[] = (riskZones || []).map((zone: any) => ({
      id: zone.id,
      name: zone.name,
      severity: zone.severity,
      distance_m: zone.distance_m || 0
    }));

    let dangerZoneRisk = 1.0;
    if (nearbyZones.length > 0) {
      const riskSum = nearbyZones.reduce((sum, zone) => {
        const distanceWeight = 1 - Math.min(zone.distance_m / 500, 1);
        const severityNormalized = zone.severity / 5;
        return sum + (distanceWeight * severityNormalized);
      }, 0);
      dangerZoneRisk = Math.max(0, 1 - Math.min(riskSum, 1));
    }

    const { data: crowdData } = await supabase
      .from('crowd_density')
      .select('*')
      .limit(20);

    const crowdDensity = calculateCrowdDensity(location, time, crowdData || []);

    const { data: lightingData } = await supabase
      .from('lighting_data')
      .select('*')
      .limit(10);

    const lighting = calculateLightingQuality(location, time, lightingData || []);
    const timeOfDay = calculateTimeOfDayRisk(time);
    const incidents = 0.9;

    const weights = {
      dangerZone: 0.35,
      crowd: 0.25,
      timeOfDay: 0.20,
      lighting: 0.15,
      incidents: 0.05,
    };

    const rawScore =
      weights.dangerZone * dangerZoneRisk +
      weights.crowd * crowdDensity +
      weights.timeOfDay * timeOfDay +
      weights.lighting * lighting +
      weights.incidents * incidents;

    const score = Math.round(Math.max(0, Math.min(100, rawScore * 100)));

    let grade: "safe" | "medium" | "dangerous";
    if (score >= 75) grade = "safe";
    else if (score >= 50) grade = "medium";
    else grade = "dangerous";

    const hour = time.getHours();
    const isNight = hour >= 20 || hour < 6;

    const recommendations: string[] = [];
    if (score < 75 && nearbyZones.length > 0) {
      recommendations.push("Consider alternative route with better safety rating");
    }
    if (lighting < 0.5 && isNight) {
      recommendations.push("Low lighting area - stay in well-lit streets");
    }
    if (crowdDensity < 0.4) {
      recommendations.push("Low foot traffic - consider busier areas nearby");
    }

    return {
      score,
      grade,
      breakdown: {
        lighting_level: Math.round(lighting * 100),
        crowd_level: Math.round(crowdDensity * 100),
        danger_zone_risk: Math.round((1 - dangerZoneRisk) * 100),
        time_of_day_risk: Math.round((1 - timeOfDay) * 100),
      },
      factors: {
        nearby_risk_zones: nearbyZones.slice(0, 5),
        crowd_density: categorizeValue(crowdDensity, { low: 0.3, medium: 0.6 }),
        is_night: isNight,
        lighting_quality: categorizeValue(lighting, { low: 0.4, medium: 0.7 }),
      },
      recommendations,
    };
  } catch (error) {
    console.error('Error in calculateSafetyScore:', error);
    throw error;
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { location, time } = await req.json();

    if (!location || typeof location.lat !== 'number' || typeof location.lng !== 'number') {
      return new Response(
        JSON.stringify({
          error: "invalid_request",
          message: "Location with lat and lng required",
        }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const targetTime = time ? new Date(time) : new Date();
    const safetyScore = await calculateSafetyScore(location, targetTime, supabase);

    return new Response(
      JSON.stringify(safetyScore),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error) {
    console.error('Error:', error);
    return new Response(
      JSON.stringify({
        error: "internal_error",
        message: error.message || "An error occurred",
      }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});

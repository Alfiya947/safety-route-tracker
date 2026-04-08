export interface Location {
  lat: number;
  lng: number;
}

export interface RouteInfo {
  id: 'fastest' | 'safest';
  distance: number;
  duration: number;
  geometry: [number, number][]; // [longitude, latitude] arrays
  risk: number;
}

export interface EmergencyContact {
  id: string;
  name: string;
  relationship: string;
  phone: string;
  email?: string;
  isEmergencyEnabled: boolean;
}

export interface RiskZone {
  id: string;
  name: string;
  severity: number;
  distance_m?: number;
}

export interface SafetyScore {
  score: number;
  grade: 'safe' | 'medium' | 'dangerous';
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

export interface SafeZone {
  id: string;
  name: string;
  type: 'police_station' | 'hospital' | 'fire_station' | 'public_space';
  distance_m: number;
  direction: string;
  location: Location;
  contact?: string;
}

export interface PanicResponse {
  status: 'active' | 'cancelled' | 'resolved';
  panic_id: string;
  timestamp: string;
  location_shared_with: Array<{
    contact_id: string;
    name: string;
    method: string;
    status: string;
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

export interface VoiceIntent {
  intent: string;
  slots: Record<string, string>;
  confidence: number;
}

export type MicState = 'idle' | 'listening' | 'processing' | 'panic';

export type AlertType = 'info' | 'warning' | 'success' | 'danger';

export interface Warning {
  location: Location;
  message: string;
  severity: 'low' | 'medium' | 'high';
}

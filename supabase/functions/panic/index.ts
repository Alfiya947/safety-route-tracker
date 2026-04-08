import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface PanicRequest {
  location: {
    lat: number;
    lng: number;
    accuracy_m?: number;
  };
  trigger: "panic_button" | "voice_command" | "shake_gesture";
  user_id: string;
  additional_info?: any;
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

    const body: PanicRequest = await req.json();
    const { location, trigger, user_id, additional_info } = body;

    if (!location || !location.lat || !location.lng) {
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

    const panicId = crypto.randomUUID();
    const timestamp = new Date().toISOString();

    const { error: insertError } = await supabase
      .from('panic_events')
      .insert({
        id: panicId,
        user_id: user_id,
        location: `POINT(${location.lng} ${location.lat})`,
        accuracy_m: location.accuracy_m || null,
        trigger: trigger || 'panic_button',
        status: 'active',
        created_at: timestamp,
      });

    if (insertError) {
      console.error('Error inserting panic event:', insertError);
    }

    const { data: safeZones, error: safeZonesError } = await supabase
      .rpc('get_nearby_safe_zones', {
        p_lat: location.lat,
        p_lng: location.lng,
        p_limit: 5
      });

    if (safeZonesError) {
      console.error('Error fetching safe zones:', safeZonesError);
    }

    const nearestSafeZones = (safeZones || []).map((zone: any) => {
      const distance = zone.distance_m || 0;
      let direction = "nearby";

      if (zone.location) {
        const dLat = zone.lat - location.lat;
        const dLng = zone.lng - location.lng;

        if (Math.abs(dLat) > Math.abs(dLng)) {
          direction = dLat > 0 ? "north" : "south";
        } else {
          direction = dLng > 0 ? "east" : "west";
        }
      }

      return {
        id: zone.id,
        name: zone.name,
        type: zone.type,
        distance_m: Math.round(distance),
        direction,
        location: {
          lat: zone.lat,
          lng: zone.lng,
        },
        contact: zone.contact,
      };
    });

    const mockContacts = [
      {
        contact_id: "contact_001",
        name: "Emergency Contact 1",
        method: "sms",
        status: "sent",
      },
      {
        contact_id: "contact_002",
        name: "Emergency Contact 2",
        method: "app_notification",
        status: "delivered",
      },
    ];

    const emergencyInstructions = [
      "Stay in well-lit areas",
      nearestSafeZones.length > 0
        ? `Move toward nearest safe zone (${nearestSafeZones[0].distance_m}m ${nearestSafeZones[0].direction})`
        : "Look for police station or well-lit public space",
      "Keep app open for continuous location sharing",
      "Call 911 if immediate danger",
    ];

    const simulatedAlerts = [
      {
        type: "sms",
        to: "+1234567890",
        message: `EMERGENCY: User has activated panic mode at ${location.lat}, ${location.lng}. Track: https://safra.ai/track/${panicId}`,
        sent_at: timestamp,
      },
    ];

    const response = {
      status: "active",
      panic_id: panicId,
      timestamp,
      location_shared_with: mockContacts,
      nearest_safe_zones: nearestSafeZones,
      emergency_instructions: emergencyInstructions,
      simulated_alerts: simulatedAlerts,
    };

    const channel = supabase.channel(`panic:${panicId}`);
    await channel.send({
      type: 'broadcast',
      event: 'panic_alert',
      payload: {
        panic_id: panicId,
        user_id: user_id,
        location: location,
        timestamp: timestamp,
        status: 'active',
      },
    });

    return new Response(
      JSON.stringify(response),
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

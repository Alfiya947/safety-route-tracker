import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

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

    const url = new URL(req.url);
    const bbox = url.searchParams.get('bbox');
    const severityMin = url.searchParams.get('severity_min');

    let query = supabase
      .from('risk_zones')
      .select('*')
      .eq('active', true);

    if (severityMin) {
      query = query.gte('severity', parseInt(severityMin));
    }

    const { data: zones, error } = await query;

    if (error) {
      throw error;
    }

    const features = (zones || []).map((zone: any) => {
      let geometry;
      try {
        if (typeof zone.geometry === 'string') {
          const wkt = zone.geometry;
          geometry = {
            type: "Polygon",
            coordinates: []
          };
        } else {
          geometry = zone.geometry;
        }
      } catch (e) {
        console.error('Error parsing geometry:', e);
        geometry = null;
      }

      return {
        type: "Feature",
        id: zone.id,
        geometry: geometry,
        properties: {
          name: zone.name,
          severity: zone.severity,
          risk_type: zone.risk_type,
          active: zone.active,
          time_specific: zone.time_specific,
          time_range: zone.time_range,
          notes: zone.notes,
        },
      };
    });

    const featureCollection = {
      type: "FeatureCollection",
      features: features,
    };

    return new Response(
      JSON.stringify(featureCollection),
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

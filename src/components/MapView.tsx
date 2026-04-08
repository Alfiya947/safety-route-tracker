import { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import 'leaflet.heat';
import { Location, SafeZone } from '../types';
import { Navigation, Plus, Minus, Target } from 'lucide-react';

// Fix for default marker icon issues in Leaflet with Vite/Webpack
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

let DefaultIcon = L.icon({
    iconUrl: markerIcon,
    shadowUrl: markerShadow,
    iconSize: [25, 41],
    iconAnchor: [12, 41]
});
L.Marker.prototype.options.icon = DefaultIcon;

interface MapViewProps {
  center: Location;
  destination?: Location | null;
  safeZones?: SafeZone[];
  isPanicMode?: boolean;
  showHeatmap?: boolean;
  heatmapData?: any[];
  showSafePlaces?: boolean;
  activeRouteGeometry?: [number, number][];
}

// Sub-component to handle map centering when props change
function RecenterMap({ center, destination, activeRouteGeometry }: { center: Location, destination?: Location | null, activeRouteGeometry?: [number, number][] }) {
  const map = useMap();
  
  useEffect(() => {
    if (activeRouteGeometry && activeRouteGeometry.length > 0) {
      const bounds = L.latLngBounds(activeRouteGeometry.map(c => [c[1], c[0]]));
      map.fitBounds(bounds, { padding: [100, 100], animate: true });
    } else if (destination) {
      const bounds = L.latLngBounds([[center.lat, center.lng], [destination.lat, destination.lng]]);
      map.fitBounds(bounds, { padding: [100, 100], animate: true });
    } else {
      map.setView([center.lat, center.lng], map.getZoom(), { animate: true });
    }
  }, [center, destination, activeRouteGeometry, map]);

  return null;
}

// Sub-component for Heatmap logic
function HeatmapLayer({ show, data }: { show: boolean, data?: any[] }) {
  const map = useMap();

  useEffect(() => {
    if (!show || !data || data.length === 0) return;

    // @ts-ignore
    const heatLayer = L.heatLayer(data, {
      radius: 25,
      blur: 15,
      maxOpacity: 0.5,
      gradient: { 0.4: 'blue', 0.6: 'lime', 1: 'red' }
    }).addTo(map);

    return () => {
      map.removeLayer(heatLayer);
    };
  }, [show, data, map]);

  return null;
}

export function MapView({ 
  center, 
  destination, 
  safeZones, 
  isPanicMode, 
  showHeatmap, 
  heatmapData, 
  showSafePlaces, 
  activeRouteGeometry 
}: MapViewProps) {

  const sourceIcon = L.divIcon({
    className: 'custom-div-icon',
    html: `<div class="w-8 h-8 bg-emerald-500 rounded-full border-4 border-[#0B0F1A] shadow-[0_0_15px_#10B981] flex items-center justify-center animate-pulse">
            <div class="w-2 h-2 bg-white rounded-full"></div>
           </div>`,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
  });

  const destIcon = L.divIcon({
    className: 'custom-div-icon',
    html: `<div class="w-8 h-8 bg-indigo-500 rounded-full border-4 border-[#0B0F1A] shadow-[0_0_15px_#6366f1] flex items-center justify-center">
            <div class="w-2 h-2 bg-white rounded-full"></div>
           </div>`,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
  });

  const safeZoneIcon = L.divIcon({
    className: 'custom-div-icon',
    html: `<div class="w-6 h-6 bg-emerald-500/20 border-2 border-emerald-500 rounded-full flex items-center justify-center backdrop-blur-sm shadow-lg">
            <div class="w-2 h-2 bg-emerald-500 rounded-full"></div>
           </div>`,
    iconSize: [24, 24],
    iconAnchor: [12, 12],
  });

  const routePositions: L.LatLngExpression[] = activeRouteGeometry 
    ? activeRouteGeometry.map(coord => [coord[1], coord[0]])
    : destination 
      ? [[center.lat, center.lng], [destination.lat, destination.lng]]
      : [];

  return (
    <div className="absolute inset-0 z-0">
      <MapContainer
        center={[center.lat, center.lng]}
        zoom={14}
        zoomControl={false}
        attributionControl={false}
        className="w-full h-full"
      >
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          className="map-tiles-dark"
        />

        <RecenterMap center={center} destination={destination} activeRouteGeometry={activeRouteGeometry} />
        <HeatmapLayer show={!!showHeatmap} data={heatmapData} />

        <Marker position={[center.lat, center.lng]} icon={sourceIcon} />
        
        {destination && (
          <>
            <Marker position={[destination.lat, destination.lng]} icon={destIcon} />
            {routePositions.length > 0 && (
              <Polyline
                positions={routePositions}
                color={isPanicMode ? '#EF4444' : '#8B5CF6'}
                weight={5}
                opacity={0.8}
                lineCap="round"
                lineJoin="round"
              />
            )}
          </>
        )}

        {showSafePlaces && safeZones?.map((zone, idx) => (
          <Marker 
            key={`${zone.id}-${idx}`}
            position={[zone.location.lat, zone.location.lng]} 
            icon={safeZoneIcon} 
          />
        ))}

        {/* Floating Controls with useMap-aware callbacks aren't trivial inside functional component return,
            better to use a sub-component or just manual map ref if needed, but react-leaflet zoomControl is easier.
            We'll stick to our custom buttons but wrap them in a subcomponent if needed.
        */}
        <MapControls center={center} />
      </MapContainer>
      
      {/* Immersive Overlays */}
      <div className="absolute inset-x-0 bottom-0 h-48 bg-gradient-to-t from-[#0B0F1A] to-transparent pointer-events-none z-[1000]" />
      <div className="absolute inset-y-0 left-0 w-48 bg-gradient-to-r from-[#0B0F1A]/80 to-transparent pointer-events-none z-[1000]" />

      {isPanicMode && (
        <div className="absolute top-8 left-1/2 -translate-x-1/2 z-[1000] flex items-center gap-3 glass-dark bg-red-600/20 border-red-500/50 px-6 py-2 rounded-full animate-bounce shadow-[0_0_20px_#EF4444]">
          <Navigation className="w-5 h-5 text-red-500" />
          <span className="text-xs font-black text-red-400 uppercase tracking-[0.2em] whitespace-nowrap">
            Panic Route Active
          </span>
        </div>
      )}
    </div>
  );
}

function MapControls({ center }: { center: Location }) {
  const map = useMap();
  
  const handleZoomIn = () => map.zoomIn();
  const handleZoomOut = () => map.zoomOut();
  const handleRecenter = () => map.panTo([center.lat, center.lng]);

  return (
    <div className="absolute bottom-32 left-8 z-[1000] flex flex-col gap-2 pointer-events-auto">
      <button onClick={handleZoomIn} className="glass-button w-10 h-10 rounded-xl flex items-center justify-center text-white">
        <Plus className="w-5 h-5" />
      </button>
      <button onClick={handleZoomOut} className="glass-button w-10 h-10 rounded-xl flex items-center justify-center text-white">
        <Minus className="w-5 h-5" />
      </button>
      <button onClick={handleRecenter} className="glass-button w-10 h-10 rounded-xl flex items-center justify-center text-white mt-2">
        <Target className="w-5 h-5" />
      </button>
    </div>
  );
}


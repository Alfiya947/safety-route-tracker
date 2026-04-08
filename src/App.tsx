import { useState, useEffect, useRef } from 'react';
import { MapView } from './components/MapView';
import { SafetyScoreCard } from './components/SafetyScoreCard';
import { VoiceBar } from './components/VoiceBar';
import { PanicButton } from './components/PanicButton';
import { CommandInput } from './components/CommandInput';
import { AlertBanner } from './components/AlertBanner';
import { RoutePanel } from './components/RoutePanel';
import { TimeSelector } from './components/TimeSelector';
import { EmergencyContactsPanel } from './components/EmergencyContactsPanel';
import { Location, SafetyScore, MicState, SafeZone, PanicResponse, AlertType, RouteInfo } from './types';
import { VoiceRecognition, TextToSpeech, parseIntent } from './lib/voice';
import { getSafetyScore, activatePanic, geocodeAddress, getRoute } from './lib/api';
import { Shield, Moon, Radio, ChevronRight, Activity, Map as MapIcon, Eye, HeartPulse } from 'lucide-react';
import { AuthPage } from './components/AuthPage';
import { ContactManagementPage } from './components/contacts/ContactManagementPage';
import { WomenSafetyPage } from './components/safety/WomenSafetyPage';
import { createClient } from './utils/supabase/client';

const supabase = createClient();

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [currentView, setCurrentView] = useState<'dashboard' | 'contacts' | 'women-safety'>('dashboard');
  const [userId, setUserId] = useState<string | null>(null);
  const [currentLocation, setCurrentLocation] = useState<Location>({ lat: 40.7580, lng: -73.9855 });
  const [destination, setDestination] = useState<Location | null>(null);
  const [safetyScore, setSafetyScore] = useState<SafetyScore | null>(null);
  const [micState, setMicState] = useState<MicState>('idle');
  const [isPanicActive, setIsPanicActive] = useState(false);
  const [safeZones, setSafeZones] = useState<SafeZone[]>([]);
  const [alert, setAlert] = useState<{ type: AlertType; message: string } | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [lastCommand, setLastCommand] = useState<string>('');
  const [selectedRoute, setSelectedRoute] = useState<'fastest' | 'safest'>('fastest');
  const [routesData, setRoutesData] = useState<RouteInfo[]>([]);
  // Advanced Features State
  const [showHeatmap, setShowHeatmap] = useState(false);
  const [planningTime, setPlanningTime] = useState('Now');
  const [showSafePlaces, setShowSafePlaces] = useState(false);

  const voiceRecognitionRef = useRef<VoiceRecognition | null>(null);
  const ttsRef = useRef<TextToSpeech | null>(null);

  useEffect(() => {
    // Check initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setIsAuthenticated(!!session);
      if (session?.user) setUserId(session.user.id);
    });

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setIsAuthenticated(!!session);
      if (session?.user) setUserId(session.user.id);
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    voiceRecognitionRef.current = new VoiceRecognition();
    ttsRef.current = new TextToSpeech();

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const loc = { lat: position.coords.latitude, lng: position.coords.longitude };
          setCurrentLocation(loc);
          loadSafetyScore(loc);
        },
        () => loadSafetyScore(currentLocation)
      );
    } else {
      loadSafetyScore(currentLocation);
    }
  }, []);

  const loadSafetyScore = async (location: Location) => {
    setIsLoading(true);
    try {
      const score = await getSafetyScore(location);
      // Simulate "Time Travel" impact on score
      if (planningTime !== 'Now') {
        score.score = Math.max(score.score - 15, 30);
        score.grade = score.score > 50 ? 'medium' : 'dangerous';
      }
      setSafetyScore(score);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (currentLocation && destination) {
       loadSafetyScore(destination);
    }
  }, [planningTime]);

  const showAlert = (type: AlertType, message: string) => {
    setAlert({ type, message });
    setTimeout(() => setAlert(null), 6000);
  };

  const handleVoiceInput = () => {
    const voiceRec = voiceRecognitionRef.current;
    if (!voiceRec?.isSupported()) {
      showAlert('warning', 'Voice recognition not supported');
      return;
    }

    if (voiceRec.getIsListening()) {
      voiceRec.stop();
      setMicState('idle');
    } else {
      setMicState('listening');
      voiceRec.start(
        (transcript) => {
          setMicState('processing');
          setLastCommand(transcript);
          processCommand(transcript, true);
        },
        () => setMicState('idle')
      );
    }
  };

  const processCommand = async (text: string, isVoice: boolean = false) => {
    const intent = parseIntent(text);
    if (!isVoice) setLastCommand(text);

    try {
      switch (intent.intent) {
        case 'navigate_to':
          if (intent.slots.destination) {
            await handleNavigateTo(intent.slots.destination, isVoice);
          } break;
        case 'help_panic':
          await handlePanic();
          break;
        case 'cancel_panic':
          handleCancelPanic();
          break;
        default:
          if (text.trim()) await handleNavigateTo(text, isVoice);
          break;
      }
    } finally {
      setMicState('idle');
    }
  };

  const handleNavigateTo = async (destStr: string, speak_response: boolean) => {
    try {
      const location = await geocodeAddress(destStr);
      if (location) {
        setDestination(location);
        await loadSafetyScore(location);
        
        try {
          const routeRes = await getRoute(
            [currentLocation.lng, currentLocation.lat],
            [location.lng, location.lat]
          );
          if (routeRes && routeRes.routes && routeRes.routes.length > 0) {
            const parsedRoutes: RouteInfo[] = routeRes.routes.map((r: any, idx: number) => ({
              id: idx === 0 ? 'fastest' : 'safest',
              distance: r.distance,
              duration: r.duration,
              geometry: r.geometry,
              risk: idx === 0 ? 65 : 15 // Mocking risk diff based on position
            }));
            setRoutesData(parsedRoutes);
            setSelectedRoute('fastest');
          }
        } catch (e) {
          console.error("Failed to fetch routes", e);
        }

        if (speak_response) speak(`Navigating to ${destStr}`);
        showAlert('success', `Navigation started: ${destStr}`);
      } else {
        showAlert('warning', 'Location not found');
      }
    } catch {
      showAlert('danger', 'Geocoding failed');
    }
  };

  const handlePanic = async () => {
    setIsPanicActive(true);
    setMicState('panic');
    try {
      const response: PanicResponse = await activatePanic(currentLocation, userId || 'panic_button');
      setSafeZones(response.nearest_safe_zones);
      speak('Emergency mode activated. Sharing location.');
      showAlert('danger', 'EMERGENCY PROTOCOL ACTIVE');
    } catch {
      showAlert('danger', 'Emergency mode active (offline)');
    }
  };

  const handleCancelPanic = () => {
    setIsPanicActive(false);
    setSafeZones([]);
    setDestination(null);
    showAlert('info', 'Emergency mode deactivated');
  };

  const speak = (text: string) => ttsRef.current?.speak(text);

  if (!isAuthenticated) {
    return <AuthPage onLoginSuccess={() => setIsAuthenticated(true)} />;
  }

  if (currentView === 'contacts') {
    return <ContactManagementPage userId={userId} onBack={() => setCurrentView('dashboard')} />;
  }

  if (currentView === 'women-safety') {
    return (
      <WomenSafetyPage 
        onBack={() => setCurrentView('dashboard')} 
        isPanicActive={isPanicActive}
        onActivatePanic={handlePanic} 
      />
    );
  }

  return (
    <div className="relative h-screen w-screen bg-[#0B0F1A] overflow-hidden">
      {alert && <AlertBanner type={alert.type} message={alert.message} onClose={() => setAlert(null)} />}

      <MapView
        center={currentLocation}
        destination={destination}
        safeZones={safeZones}
        isPanicMode={isPanicActive}
        showHeatmap={showHeatmap}
        showSafePlaces={showSafePlaces}
        activeRouteGeometry={routesData.find(r => r.id === selectedRoute)?.geometry}
      />

      {/* Header Overlay */}
      <header className="absolute top-0 left-0 right-0 z-[1000] p-6 pointer-events-none">
        <div className="max-w-7xl mx-auto flex items-start justify-between">
          <div className="glass-dark p-4 rounded-2xl pointer-events-auto flex items-center gap-4">
            <div className="w-12 h-12 bg-indigo-600 rounded-xl flex items-center justify-center shadow-[0_0_20px_rgba(79,70,229,0.4)]">
              <Shield className="w-7 h-7 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-black text-white tracking-tighter uppercase leading-none">Safra AI</h1>
              <div className="flex items-center gap-2 mt-1">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Quantum Guardian v2.4</span>
              </div>
            </div>
          </div>

          <div className="flex gap-3 pointer-events-auto">
            <button
               onClick={() => setCurrentView('women-safety')}
               className="glass-dark px-4 py-2 rounded-xl flex items-center gap-3 border border-fuchsia-500/30 hover:bg-fuchsia-500/10 transition-colors shadow-[0_0_15px_rgba(217,70,239,0.15)] group"
            >
               <HeartPulse className="w-4 h-4 text-fuchsia-400 group-hover:animate-pulse" />
               <span className="text-[10px] font-black text-fuchsia-100 uppercase tracking-widest leading-none">
                 Women Safety Mode
               </span>
            </button>
            <div className="glass-dark px-4 py-2 rounded-xl flex items-center gap-3 border-emerald-500/20">
              <Activity className="w-4 h-4 text-emerald-500 animate-pulse" />
              <div className="flex flex-col">
                 <span className="text-[10px] font-black text-white uppercase tracking-widest leading-none">Tracking ON</span>
                 <span className="text-[8px] font-bold text-emerald-500 uppercase mt-0.5">Live Sync active</span>
              </div>
            </div>
            <div className="glass-dark px-4 py-2 rounded-xl flex items-center gap-3">
              <Moon className="w-4 h-4 text-indigo-400" />
              <span className="text-[10px] font-black text-white uppercase tracking-widest leading-none">
                Night Mode: <span className="text-indigo-400">Active</span>
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Floating Map Controls - Advanced */}
      <div className="absolute top-28 right-8 z-[1000] flex flex-col gap-3 pointer-events-auto">
        <button 
          onClick={() => setShowHeatmap(!showHeatmap)}
          className={`glass-button p-3 rounded-2xl flex items-center gap-3 ${showHeatmap ? 'bg-red-500/20 border-red-500/40' : ''}`}
        >
          <MapIcon className={`w-5 h-5 ${showHeatmap ? 'text-red-400' : 'text-slate-400'}`} />
          <span className="text-[10px] font-black text-white uppercase tracking-widest pr-2">Heatmap</span>
        </button>
        <button 
          onClick={() => setShowSafePlaces(!showSafePlaces)}
          className={`glass-button p-3 rounded-2xl flex items-center gap-3 ${showSafePlaces ? 'bg-emerald-500/20 border-emerald-500/40' : ''}`}
        >
          <Eye className={`w-5 h-5 ${showSafePlaces ? 'text-emerald-400' : 'text-slate-400'}`} />
          <span className="text-[10px] font-black text-white uppercase tracking-widest pr-2">Safe Havens</span>
        </button>
      </div>

      <TimeSelector 
        isVisible={!!destination} 
        value={planningTime} 
        onChange={setPlanningTime} 
      />

      {/* Primary Sidebar Content */}
      <main className="absolute top-28 left-6 bottom-6 w-96 flex flex-col gap-6 z-[1000] pointer-events-none">
        <div className="glass-dark p-2 rounded-2xl pointer-events-auto">
          <CommandInput
            onSubmit={(text) => processCommand(text)}
            disabled={isPanicActive}
            placeholder="Initialize destination..."
          />
        </div>

        {lastCommand && (
          <div className="glass bg-indigo-500/10 p-3 rounded-xl border-indigo-500/20 animate-slide-up pointer-events-auto">
            <div className="text-[9px] font-black text-indigo-400 uppercase tracking-widest mb-1 opacity-60">System Input:</div>
            <div className="text-sm font-bold text-white flex items-center gap-2">
              <ChevronRight className="w-4 h-4 text-indigo-500" />
              {lastCommand}
            </div>
          </div>
        )}

        <RoutePanel
          routes={routesData}
          isVisible={!!destination}
          selectedId={selectedRoute}
          onSelect={setSelectedRoute}
        />

        <div className="flex-1 pointer-events-auto overflow-y-auto pr-2 custom-scrollbar">
          <SafetyScoreCard safetyScore={safetyScore} loading={isLoading} />
          <EmergencyContactsPanel onManageClick={() => setCurrentView('contacts')} />
        </div>
      </main>

      <PanicButton onPanic={handlePanic} isPanicActive={isPanicActive} />
      <VoiceBar onVoiceInput={() => handleVoiceInput()} micState={micState} disabled={isPanicActive} />

      {/* Cosmetic Overlay */}
      <div className="absolute inset-x-0 bottom-0 p-8 flex justify-center z-[500] pointer-events-none">
        <div className="glass-dark px-6 py-2 rounded-full border-white/5">
          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.3em]">Quantum Security Mesh Interface v2.05-BETA</p>
        </div>
      </div>
    </div>
  );
}

export default App;

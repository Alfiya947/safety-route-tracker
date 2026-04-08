import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, ShieldAlert, PhoneCall, Volume2, Moon, Route, HeartPulse } from 'lucide-react';
import { FakeCallScreen } from './FakeCallScreen';
import { AlertBanner } from '../AlertBanner';
import { AlertType } from '../../types';
import { Siren } from '../../lib/audio';

interface WomenSafetyPageProps {
  onBack: () => void;
  onActivatePanic: () => void;
  isPanicActive: boolean;
}

export function WomenSafetyPage({ onBack, onActivatePanic, isPanicActive }: WomenSafetyPageProps) {
  const [showFakeCall, setShowFakeCall] = useState(false);
  const [isSirenActive, setIsSirenActive] = useState(false);
  const [useSafeRoutes, setUseSafeRoutes] = useState(true);
  const [isNightMode, setIsNightMode] = useState(false);
  const [alert, setAlert] = useState<{ type: AlertType; message: string } | null>(null);
  const sirenRef = React.useRef<Siren | null>(null);

  useEffect(() => {
    sirenRef.current = new Siren();
    
    // Night mode check - simplistic mock: auto active if hour >= 20 or <= 5
    const hour = new Date().getHours();
    setIsNightMode(hour >= 20 || hour <= 5);

    return () => {
      sirenRef.current?.stop();
    };
  }, []);

  const handleSirenToggle = () => {
    const newSirenState = !isSirenActive;
    setIsSirenActive(newSirenState);
    if (newSirenState) {
      sirenRef.current?.start();
      setAlert({ type: 'danger', message: 'Loud Alarm Activated!' });
    } else {
      sirenRef.current?.stop();
      setAlert(null);
    }
  };

  const handleFakeCall = () => {
    setShowFakeCall(true);
  };

  return (
    <div className="absolute inset-0 z-[1500] bg-[#0B0F1A] overflow-y-auto custom-scrollbar selection:bg-pink-500/30">
      
      {/* Intense Siren Flashing Effect */}
      {isSirenActive && (
        <div className="fixed inset-0 z-[4000] pointer-events-none animate-strobe mix-blend-overlay opacity-50 bg-red-500" />
      )}

      {/* Background Ambience (Feminine Theme) */}
      <div className="absolute inset-x-0 top-0 h-[50vh] bg-gradient-to-b from-fuchsia-900/30 via-pink-900/10 to-transparent pointer-events-none" />
      <div className="absolute top-0 right-0 w-96 h-96 bg-pink-500/10 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-96 h-96 bg-purple-500/10 rounded-full blur-[120px] pointer-events-none" />

      {alert && (
        <div className="sticky top-0 z-[2000]">
          <AlertBanner type={alert.type} message={alert.message} onClose={() => setAlert(null)} />
        </div>
      )}

      <div className="max-w-4xl mx-auto px-6 py-8 relative z-10">
        
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8 border-b border-fuchsia-500/20 pb-4">
          <div>
            <button 
              onClick={onBack}
              className="flex items-center gap-2 text-fuchsia-400 hover:text-fuchsia-300 font-bold text-sm tracking-wider uppercase mb-6 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Return to Dashboard
            </button>
            <div className="flex items-center gap-4">
              <div className="p-3 bg-gradient-to-br from-fuchsia-600 to-purple-600 rounded-2xl shadow-[0_0_20px_rgba(217,70,239,0.3)]">
                <ShieldAlert className="w-8 h-8 text-white" />
              </div>
              <div>
                <h1 className="text-3xl font-black text-white uppercase tracking-tighter shadow-fuchsia-500/50 drop-shadow-md">
                  Women Safety Mode
                </h1>
                <p className="text-sm font-bold text-pink-300/80 uppercase tracking-widest mt-1 flex items-center gap-2">
                  <HeartPulse className="w-4 h-4 animate-pulse text-pink-500" />
                  You are not alone. SAFRA is protecting you.
                </p>
              </div>
            </div>
          </div>
          
          {isNightMode && (
             <div className="flex items-center gap-2 px-4 py-2 bg-indigo-900/40 border border-indigo-400/30 rounded-full">
                <Moon className="w-4 h-4 text-indigo-300" />
                <span className="text-xs font-bold text-indigo-300 uppercase tracking-widest">Night Safety Active</span>
             </div>
          )}
        </div>

        {/* Main Grid Options */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

          {/* Primary Panic Button Card */}
          <div className="lg:col-span-2 glass bg-black/40 border-fuchsia-500/30 rounded-3xl p-8 flex flex-col items-center justify-center relative overflow-hidden group">
            <div className="absolute inset-0 bg-gradient-to-t from-fuchsia-900/10 to-transparent pointer-events-none" />
            
            <h2 className="text-lg font-black text-white uppercase tracking-widest mb-2 z-10">Emergency S.O.S</h2>
            <p className="text-xs text-slate-400 mb-8 text-center max-w-sm z-10">
              Instantly sends your live GPS location to your trusted mesh and triggers threat recording.
            </p>

            <button 
              onClick={onActivatePanic}
              className={`relative w-48 h-48 rounded-full flex items-center justify-center transition-all duration-300 z-10 ${
                isPanicActive 
                  ? 'bg-red-600 shadow-[0_0_80px_rgba(220,38,38,0.8)] scale-105' 
                  : 'bg-gradient-to-b from-pink-600 to-fuchsia-700 shadow-[0_0_50px_rgba(217,70,239,0.5)] hover:shadow-[0_0_70px_rgba(217,70,239,0.7)] hover:scale-105'
              }`}
            >
              {/* Outer pulse ripples */}
              <div className="absolute inset-0 rounded-full border border-white/20 animate-ping opacity-50" style={{ animationDuration: '2s' }}></div>
              <div className="absolute inset-0 rounded-full border border-white/10 animate-ping opacity-30" style={{ animationDuration: '3s', animationDelay: '0.5s' }}></div>

              <div className="flex flex-col items-center gap-2">
                <ShieldAlert className="w-16 h-16 text-white drop-shadow-lg" />
                <span className="text-white font-black uppercase tracking-widest text-xl drop-shadow-md">
                   {isPanicActive ? 'ACTIVE' : 'PANIC'}
                </span>
              </div>
            </button>
            
            <div className="mt-8 z-10">
               {isPanicActive ? (
                  <div className="px-6 py-2 rounded-full bg-red-500/20 border border-red-500/50 flex items-center gap-3">
                     <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                     <span className="text-sm font-bold text-red-400 uppercase tracking-widest">Tracking Active</span>
                  </div>
               ) : (
                  <div className="px-6 py-2 rounded-full bg-white/5 border border-white/10 text-xs font-bold text-slate-500 uppercase tracking-widest">
                     Standby Mode
                  </div>
               )}
            </div>
          </div>

          {/* Fake Call Action */}
          <div className="glass-dark border border-white/5 hover:border-pink-500/30 transition-colors rounded-3xl p-6 relative overflow-hidden">
            <div className="flex items-start justify-between mb-4">
              <div className="p-3 bg-pink-500/10 rounded-xl relative">
                <PhoneCall className="w-6 h-6 text-pink-400" />
                <div className="absolute top-0 right-0 w-2 h-2 bg-pink-500 rounded-full animate-ping" />
              </div>
            </div>
            <h3 className="text-lg font-black text-white uppercase tracking-tight mb-2">Simulate Incoming Call</h3>
            <p className="text-xs text-slate-400 mb-6">Triggers a realistic incoming phone call screen to act as a deterrent or excuse to leave.</p>
            <button 
              onClick={handleFakeCall}
              className="w-full py-3 rounded-xl bg-pink-600 hover:bg-pink-500 text-white font-bold uppercase tracking-widest text-sm shadow-[0_0_15px_rgba(236,72,153,0.3)] transition-all"
            >
              Trigger Call
            </button>
          </div>

          {/* Loud Alarm Action */}
          <div className="glass-dark border border-white/5 hover:border-red-500/30 transition-colors rounded-3xl p-6 relative overflow-hidden">
             <div className="flex items-start justify-between mb-4">
              <div className="p-3 bg-red-500/10 rounded-xl">
                <Volume2 className="w-6 h-6 text-red-500" />
              </div>
            </div>
            <h3 className="text-lg font-black text-white uppercase tracking-tight mb-2">Loud Siren</h3>
            <p className="text-xs text-slate-400 mb-6">Play a high-decibel alarm and flash screen to attract attention immediately.</p>
            <button 
              onClick={handleSirenToggle}
              className={`w-full py-3 rounded-xl font-bold uppercase tracking-widest text-sm transition-all shadow-lg ${
                isSirenActive 
                  ? 'bg-red-600 text-white shadow-red-500/50 animate-pulse' 
                  : 'bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              {isSirenActive ? 'Stop Siren' : 'Activate Siren'}
            </button>
          </div>

          {/* Safe Route Toggle */}
          <div className="lg:col-span-2 glass-dark border border-white/5 rounded-3xl p-6 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-purple-500/10 rounded-xl">
                <Route className="w-6 h-6 text-purple-400" />
              </div>
              <div>
                <h3 className="text-lg font-black text-white uppercase tracking-tight leading-none mb-1">Women Safety Routes</h3>
                <p className="text-xs text-slate-400">Actively avoids dark, isolated, or dimly lit areas during navigation.</p>
              </div>
            </div>
            
            <button
               onClick={() => setUseSafeRoutes(!useSafeRoutes)}
               className={`relative w-14 h-7 rounded-full transition-colors duration-300 ${
                 useSafeRoutes ? 'bg-fuchsia-600 shadow-[0_0_15px_rgba(192,38,211,0.5)]' : 'bg-white/10'
               }`}
             >
               <motion.div
                 layout
                 className={`absolute top-1 w-5 h-5 bg-white rounded-full ${
                   useSafeRoutes ? 'right-1' : 'left-1'
                 }`}
               />
             </button>
          </div>

        </div>
      </div>

      {showFakeCall && (
        <FakeCallScreen 
          callerName="Dad" 
          onEndCall={() => setShowFakeCall(false)} 
        />
      )}

    </div>
  );
}

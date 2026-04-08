import React, { useState, useEffect } from 'react';
import { Phone, PhoneOff, MessageSquare } from 'lucide-react';

interface FakeCallScreenProps {
  callerName: string;
  onEndCall: () => void;
}

export function FakeCallScreen({ callerName, onEndCall }: FakeCallScreenProps) {
  const [callActive, setCallActive] = useState(false);
  const [callDuration, setCallDuration] = useState(0);

  useEffect(() => {
    let interval: number;
    if (callActive) {
      interval = window.setInterval(() => {
        setCallDuration(prev => prev + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [callActive]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="fixed inset-0 z-[5000] bg-slate-900 flex flex-col justify-between items-center pb-20 pt-24 animate-fade-in backdrop-blur-2xl">
      <div className="absolute inset-0 bg-gradient-to-b from-indigo-900/20 to-black pointer-events-none"></div>

      {/* Caller Info */}
      <div className="flex flex-col items-center z-10 w-full animate-slide-down">
        <div className="text-xl font-bold text-slate-300 mb-2">
          {callActive ? formatTime(callDuration) : 'Incoming Call...'}
        </div>
        <h1 className="text-4xl font-black text-white tracking-tight text-center">
          {callerName}
        </h1>
        <div className="text-slate-400 mt-2 font-medium">Mobile</div>
      </div>

      {/* Control Buttons */}
      <div className="z-10 w-full max-w-sm px-8 grid grid-cols-2 gap-x-12 gap-y-16 items-center justify-items-center">
        
        {!callActive ? (
          <>
            <button className="flex flex-col items-center gap-2 group">
              <div className="w-16 h-16 rounded-full bg-slate-800 flex items-center justify-center text-white mb-1 group-hover:bg-slate-700 transition">
                 <MessageSquare className="w-7 h-7" />
              </div>
              <span className="text-white text-xs font-medium">Remind Me</span>
            </button>
            <button className="flex flex-col items-center gap-2 group">
              <div className="w-16 h-16 rounded-full bg-slate-800 flex items-center justify-center text-white mb-1 group-hover:bg-slate-700 transition">
                 <MessageSquare className="w-7 h-7" />
              </div>
              <span className="text-white text-xs font-medium">Message</span>
            </button>

            <button 
              onClick={onEndCall}
              className="w-[75px] h-[75px] rounded-full bg-red-500 hover:bg-red-400 flex items-center justify-center text-white shadow-[0_0_30px_rgba(239,68,68,0.5)] transition-transform animate-pulse"
            >
              <PhoneOff className="w-8 h-8" />
            </button>

            <button 
              onClick={() => setCallActive(true)}
              className="w-[75px] h-[75px] rounded-full bg-emerald-500 hover:bg-emerald-400 flex items-center justify-center text-white shadow-[0_0_30px_rgba(16,185,129,0.5)] transition-transform animate-pulse"
            >
              <Phone className="w-8 h-8 fill-current" />
            </button>
          </>
        ) : (
          <div className="col-span-2 flex justify-center w-full mt-10">
            <button 
              onClick={onEndCall}
              className="w-[75px] h-[75px] rounded-full bg-red-500 hover:bg-red-400 flex items-center justify-center text-white shadow-[0_0_30px_rgba(239,68,68,0.5)] transition-transform"
            >
              <PhoneOff className="w-8 h-8" />
            </button>
          </div>
        )}

      </div>
    </div>
  );
}

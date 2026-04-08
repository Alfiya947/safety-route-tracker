import { useState, useEffect } from 'react';
import { Mic, MicOff, Loader2 } from 'lucide-react';
import { MicState } from '../types';

interface VoiceBarProps {
  onVoiceInput: (text: string) => void;
  micState: MicState;
  disabled?: boolean;
}

export function VoiceBar({ onVoiceInput, micState, disabled }: VoiceBarProps) {
  const [isSupported, setIsSupported] = useState(true);

  useEffect(() => {
    const supported = 'webkitSpeechRecognition' in window || 'SpeechRecognition' in window;
    setIsSupported(supported);
  }, []);

  const getGlowClass = () => {
    switch (micState) {
      case 'listening': return 'animate-glow-green bg-emerald-500';
      case 'processing': return 'bg-indigo-500';
      case 'panic': return 'animate-glow-red bg-red-600';
      default: return 'bg-indigo-600';
    }
  };

  const getIcon = () => {
    if (micState === 'processing') return <Loader2 className="w-7 h-7 animate-spin" />;
    if (!isSupported || disabled) return <MicOff className="w-7 h-7" />;
    return <Mic className="w-7 h-7" />;
  };

  return (
    <div className="fixed bottom-8 right-8 z-[2000] flex flex-col items-end gap-4">
      {micState === 'listening' && (
        <div className="glass-dark px-4 py-2 rounded-xl animate-slide-up mb-2 border-emerald-500/30">
          <span className="text-xs font-black text-emerald-400 uppercase tracking-widest animate-pulse">
            Listening...
          </span>
        </div>
      )}
      
      <button
        onClick={() => onVoiceInput('')}
        disabled={!isSupported || disabled || micState === 'processing'}
        className={`w-16 h-16 rounded-full flex items-center justify-center text-white transition-all duration-500 shadow-2xl hover:scale-110 active:scale-95 disabled:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed ${getGlowClass()}`}
      >
        <div className="absolute inset-0 rounded-full bg-inherit animate-ping opacity-20" />
        {getIcon()}
      </button>

      {!isSupported && (
        <div className="glass-dark px-3 py-1 rounded-lg text-[10px] font-bold text-slate-500 uppercase">
          Voice Unsupported
        </div>
      )}
    </div>
  );
}

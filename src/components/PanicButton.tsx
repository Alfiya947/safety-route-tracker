import { ShieldAlert, AlertCircle } from 'lucide-react';

interface PanicButtonProps {
  onPanic: () => void;
  isPanicActive: boolean;
}

export function PanicButton({ onPanic, isPanicActive }: PanicButtonProps) {
  if (isPanicActive) {
    return (
      <div className="fixed bottom-32 right-8 z-[2000] animate-slide-up">
        <div className="glass-dark bg-red-500/20 border-red-500/40 p-4 rounded-2xl flex items-center gap-4 shadow-[0_0_30px_rgba(239,68,68,0.3)]">
          <div className="w-12 h-12 bg-red-600 rounded-xl flex items-center justify-center animate-pulse">
            <ShieldAlert className="w-7 h-7 text-white" />
          </div>
          <div>
            <div className="text-[10px] font-black text-red-400 uppercase tracking-[0.2em]">Safety Protocol</div>
            <div className="text-sm font-bold text-white uppercase tracking-tighter">Emergency Active</div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed bottom-8 left-8 z-[2000]">
      <button
        onClick={onPanic}
        className="group relative flex items-center justify-center w-20 h-20 bg-red-600 rounded-full text-white shadow-[0_0_20px_rgba(220,38,38,0.4)] transition-all duration-500 hover:scale-110 active:scale-95 animate-pulse-double"
        aria-label="Activate Panic Mode"
      >
        <div className="absolute inset-0 rounded-full bg-red-500 animate-ping opacity-20 group-hover:opacity-40" />
        <div className="absolute -inset-2 rounded-full border-2 border-red-600/30 animate-pulse" />
        
        <AlertCircle className="w-10 h-10 relative z-10 group-hover:rotate-12 transition-transform" />
        
        <div className="absolute -top-10 left-1/2 -translate-x-1/2 glass-dark px-3 py-1 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
          <span className="text-[10px] font-black text-red-400 uppercase tracking-widest whitespace-nowrap">
            Panic Mode
          </span>
        </div>
      </button>
    </div>
  );
}

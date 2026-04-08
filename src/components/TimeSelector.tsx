import { Clock, Sun, Moon } from 'lucide-react';

interface TimeSelectorProps {
  value: string;
  onChange: (value: string) => void;
  isVisible: boolean;
}

export function TimeSelector({ value, onChange, isVisible }: TimeSelectorProps) {
  if (!isVisible) return null;

  const times = [
    { id: 'Now', icon: Clock, label: 'Live' },
    { id: '18:00', icon: Sun, label: 'Sunset' },
    { id: '22:00', icon: Moon, label: 'Night' },
    { id: '02:00', icon: Moon, label: 'Late' }
  ];

  return (
    <div className="absolute top-24 right-8 z-[1000] w-20 space-y-3 animate-slide-up">
      <div className="flex flex-col items-center gap-2 border-r-2 border-indigo-500 pr-3">
        <span className="text-[9px] font-black text-slate-500 uppercase tracking-[0.2em] transform rotate-90 origin-right translate-x-8 translate-y-4">Time Travel</span>
      </div>
      
      <div className="flex flex-col gap-2">
        {times.map((t) => {
          const Icon = t.icon;
          const isSelected = value === t.id;
          
          return (
            <button
              key={t.id}
              onClick={() => onChange(t.id)}
              className={`w-14 h-14 rounded-2xl flex flex-col items-center justify-center transition-all duration-300 border ${
                isSelected 
                  ? 'glass bg-indigo-500/20 border-indigo-500/40 shadow-[0_0_15px_rgba(99,102,241,0.3)]' 
                  : 'glass-dark hover:bg-white/5 border-transparent'
              }`}
            >
              <Icon className={`w-5 h-5 ${isSelected ? 'text-indigo-400' : 'text-slate-500'}`} />
              <span className={`text-[8px] font-bold mt-1 uppercase tracking-tighter ${isSelected ? 'text-white' : 'text-slate-500'}`}>
                {t.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

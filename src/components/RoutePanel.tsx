import { Zap, ShieldCheck, AlertTriangle } from 'lucide-react';
import { RouteInfo } from '../types';

interface RouteOption extends RouteInfo {
  name: string;
  icon: typeof Zap;
  color: string;
}

interface RoutePanelProps {
  routes: RouteInfo[];
  selectedId: 'fastest' | 'safest';
  onSelect: (id: 'fastest' | 'safest') => void;
  isVisible: boolean;
}

export function RoutePanel({ routes, selectedId, onSelect, isVisible }: RoutePanelProps) {
  if (!isVisible || !routes || routes.length === 0) return null;

  const displayRoutes: RouteOption[] = routes.map((r, i) => {
    if (r.id === 'fastest') {
      return { ...r, name: 'Fastest Route', icon: Zap, color: 'text-amber-400' };
    }
    return { ...r, name: 'Safest Route', icon: ShieldCheck, color: 'text-indigo-400' };
  });

  const selectedRoute = displayRoutes.find(r => r.id === selectedId) || displayRoutes[0];

  return (
    <div className="absolute top-24 left-8 z-[1000] w-64 space-y-4 animate-slide-up">
      <div className="flex items-center gap-2 border-l-2 border-indigo-500 pl-3">
        <span className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">Route Optimizer</span>
      </div>
      
      <div className="space-y-2">
        {displayRoutes.map((route) => {
          const Icon = route.icon;
          const isSelected = selectedId === route.id;
          const formattedTime = Math.round(route.duration / 60) + ' min';
          const formattedDistance = route.distance.toFixed(1) + ' km';
          
          return (
            <button
              key={route.id}
              onClick={() => onSelect(route.id)}
              className={`w-full flex items-center justify-between p-3 rounded-2xl transition-all duration-300 border ${
                isSelected 
                  ? 'glass bg-white/10 border-white/30 shadow-[0_0_20px_rgba(255,255,255,0.1)]' 
                  : 'glass-dark hover:bg-white/5 border-transparent'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-xl bg-white/5 ${isSelected ? route.color : 'text-slate-500'}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div className="text-left">
                  <div className={`text-xs font-black uppercase tracking-tighter ${isSelected ? 'text-white' : 'text-slate-500'}`}>
                    {route.name}
                  </div>
                  <div className="text-[10px] font-bold text-slate-400">
                    {formattedTime} • {formattedDistance}
                  </div>
                </div>
              </div>
              {isSelected && (
                <div className={`w-1.5 h-1.5 rounded-full ${route.color.replace('text', 'bg')} animate-pulse`} />
              )}
            </button>
          );
        })}
      </div>

      <div className="glass-dark rounded-2xl p-4 space-y-3 border-white/5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-3 h-3 text-red-500" />
            <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest">Risk Analysis</span>
          </div>
          <span className={`text-[9px] font-bold uppercase ${selectedRoute.risk > 50 ? 'text-red-400' : 'text-emerald-400'}`}>
            {selectedRoute.risk}% Exposure
          </span>
        </div>
        
        <div className="relative h-1.5 bg-white/5 rounded-full overflow-hidden">
          <div 
            className={`absolute inset-y-0 left-0 transition-all duration-700 ${selectedRoute.risk > 50 ? 'bg-red-500' : 'bg-emerald-500'}`}
            style={{ width: `${selectedRoute.risk}%` }}
          >
            <div className="absolute inset-0 bg-gradient-to-r from-transparent to-white/20 animate-pulse" />
          </div>
        </div>
        
        <div className="flex justify-between text-[8px] font-black text-slate-600 uppercase tracking-tighter">
          <span>Shielded</span>
          <span>Vuln.</span>
        </div>
      </div>
    </div>
  );
}

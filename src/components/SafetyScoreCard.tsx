import { SafetyScore } from '../types';
import { Shield, Sun, Users, AlertTriangle, CheckCircle, Info } from 'lucide-react';

interface SafetyScoreCardProps {
  safetyScore: SafetyScore | null;
  loading?: boolean;
}

export function SafetyScoreCard({ safetyScore, loading }: SafetyScoreCardProps) {
  if (loading) {
    return (
      <div className="glass-dark rounded-2xl p-6 animate-pulse">
        <div className="h-8 bg-white/10 rounded w-1/3 mb-4"></div>
        <div className="flex justify-center my-8">
          <div className="w-40 h-40 rounded-full border-8 border-white/5 border-t-indigo-500 animate-spin"></div>
        </div>
      </div>
    );
  }

  if (!safetyScore) {
    return (
      <div className="glass-dark rounded-2xl p-6">
        <div className="flex items-center gap-3 mb-4 border-b border-white/10 pb-4">
          <Shield className="w-6 h-6 text-indigo-400" />
          <h2 className="text-xl font-bold text-white tracking-tight">Safety Analysis</h2>
        </div>
        <div className="py-8 text-center">
          <Info className="w-12 h-12 text-white/20 mx-auto mb-3" />
          <p className="text-slate-400 font-medium">Search for a location to analyze safety metrics</p>
        </div>
      </div>
    );
  }

  const { score, grade, breakdown, factors } = safetyScore;
  const radius = 70;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;

  const getStatusColor = (s: number) => {
    if (s >= 75) return 'stroke-emerald-400 text-emerald-400';
    if (s >= 50) return 'stroke-amber-400 text-amber-400';
    return 'stroke-red-500 text-red-500';
  };

  const getGradeLabel = (g: string) => {
    switch (g) {
      case 'safe': return { label: 'High Safety', color: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' };
      case 'medium': return { label: 'Caution Advised', color: 'bg-amber-500/20 text-amber-400 border-amber-500/30' };
      case 'dangerous': return { label: 'High Risk', color: 'bg-red-500/20 text-red-400 border-red-500/30' };
      default: return { label: 'Scanning...', color: 'bg-slate-500/20 text-slate-400' };
    }
  };

  const gradeInfo = getGradeLabel(grade);

  return (
    <div className="glass-dark rounded-2xl p-6 space-y-6 animate-slide-up">
      <div className="flex items-center justify-between border-b border-white/10 pb-4">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-indigo-500/20 rounded-lg">
            <Shield className="w-5 h-5 text-indigo-400" />
          </div>
          <h2 className="text-lg font-bold text-white uppercase tracking-wider">Dashboard</h2>
        </div>
        <div className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-tighter border ${gradeInfo.color}`}>
          {gradeInfo.label}
        </div>
      </div>

      <div className="relative flex justify-center py-4">
        <svg className="w-48 h-48 transform -rotate-90">
          <circle
            cx="96" cy="96" r={radius}
            className="stroke-white/5"
            strokeWidth="12" fill="transparent"
          />
          <circle
            cx="96" cy="96" r={radius}
            strokeWidth="12" fill="transparent"
            strokeDasharray={circumference}
            style={{ strokeDashoffset: offset }}
            strokeLinecap="round"
            className={`${getStatusColor(score)} circular-progress`}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className={`text-5xl font-black tracking-tighter ${getStatusColor(score).split(' ')[1]}`}>
            {score}
          </span>
          <span className="text-[10px] font-bold text-slate-500 uppercase">Safety Index</span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="glass bg-white/5 p-4 rounded-xl space-y-2">
          <div className="flex items-center gap-2 text-indigo-400">
            <Sun className="w-4 h-4" />
            <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Lighting</span>
          </div>
          <div className="text-xl font-bold text-white">{breakdown.lighting_level}%</div>
          <div className="w-full bg-white/5 rounded-full h-1">
            <div 
              className="bg-indigo-500 h-1 rounded-full shadow-[0_0_8px_rgba(99,102,241,0.5)]" 
              style={{ width: `${breakdown.lighting_level}%` }}
            />
          </div>
        </div>

        <div className="glass bg-white/5 p-4 rounded-xl space-y-2">
          <div className="flex items-center gap-2 text-teal-400">
            <Users className="w-4 h-4" />
            <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Crowd</span>
          </div>
          <div className="text-xl font-bold text-white">{breakdown.crowd_level}%</div>
          <div className="w-full bg-white/5 rounded-full h-1">
            <div 
              className="bg-teal-500 h-1 rounded-full shadow-[0_0_8px_rgba(20,184,166,0.5)]" 
              style={{ width: `${breakdown.crowd_level}%` }}
            />
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center gap-2 border-l-2 border-red-500/50 pl-3">
          <span className="text-[11px] font-black text-slate-500 uppercase tracking-[0.2em]">Live Alerts</span>
        </div>
        <div className="space-y-2">
          {factors.nearby_risk_zones.length > 0 ? (
            factors.nearby_risk_zones.slice(0, 2).map((zone) => (
              <div key={zone.id} className="flex items-center justify-between glass bg-red-500/5 p-3 rounded-xl border-red-500/20">
                <div className="flex items-center gap-3">
                  <AlertTriangle className="w-4 h-4 text-red-500" />
                  <span className="text-xs font-bold text-slate-200">{zone.name}</span>
                </div>
                <span className="text-[10px] font-mono text-red-400/60 uppercase">Near</span>
              </div>
            ))
          ) : (
            <div className="flex items-center gap-3 glass bg-emerald-500/5 p-3 rounded-xl border-emerald-500/20">
              <CheckCircle className="w-4 h-4 text-emerald-500" />
              <span className="text-xs font-bold text-emerald-400/80 uppercase">No immediate risks detected</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

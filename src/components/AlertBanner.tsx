import { AlertTriangle, Info, CheckCircle, X } from 'lucide-react';
import { AlertType } from '../types';

interface AlertBannerProps {
  type: AlertType;
  message: string;
  onClose?: () => void;
}

export function AlertBanner({ type, message, onClose }: AlertBannerProps) {
  const getStyles = () => {
    switch (type) {
      case 'danger': return 'bg-red-500/20 border-red-500/50 text-red-100 shadow-[0_0_50px_rgba(239,68,68,0.2)] animate-glow-red';
      case 'warning': return 'bg-amber-500/20 border-amber-500/50 text-amber-100 shadow-[0_0_30px_rgba(245,158,11,0.15)]';
      case 'success': return 'bg-emerald-500/20 border-emerald-500/50 text-emerald-100';
      default: return 'bg-indigo-500/20 border-indigo-500/50 text-indigo-100';
    }
  };

  const getIcon = () => {
    switch (type) {
      case 'danger': return <AlertTriangle className="w-5 h-5 text-red-500" />;
      case 'warning': return <AlertTriangle className="w-5 h-5 text-amber-500" />;
      case 'success': return <CheckCircle className="w-5 h-5 text-emerald-500" />;
      default: return <Info className="w-5 h-5 text-indigo-500" />;
    }
  };

  return (
    <div className="fixed top-8 left-1/2 -translate-x-1/2 z-[3000] w-full max-w-md px-4 pointer-events-none">
      <div className={`glass-dark p-4 rounded-2xl flex items-center justify-between gap-4 pointer-events-auto border animate-slide-up ${getStyles()}`}>
        <div className="flex items-center gap-3">
          <div className="flex-shrink-0">{getIcon()}</div>
          <p className="text-sm font-bold tracking-tight uppercase leading-snug">{message}</p>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            className="p-1 hover:bg-white/10 rounded-lg transition-colors border border-white/5"
          >
            <X className="w-4 h-4 opacity-50" />
          </button>
        )}
      </div>
    </div>
  );
}

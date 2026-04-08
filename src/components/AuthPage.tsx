import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Shield } from 'lucide-react';
import { LoginForm } from './auth/LoginForm';
import { SignupForm } from './auth/SignupForm';
import { AlertBanner } from './AlertBanner';
import { AlertType } from '../types';

interface AuthPageProps {
  onLoginSuccess: () => void;
}

export function AuthPage({ onLoginSuccess }: AuthPageProps) {
  const [activeTab, setActiveTab] = useState<'login' | 'signup'>('login');
  const [alert, setAlert] = useState<{ type: AlertType; message: string } | null>(null);

  const showAlert = (type: AlertType, message: string) => {
    setAlert({ type, message });
    setTimeout(() => setAlert(null), 5000);
  };

  const handleAuthSuccess = () => {
    showAlert('success', 'Authentication successful. Accessing Quantum Guardian...');
    setTimeout(() => {
      onLoginSuccess();
    }, 1500);
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center bg-[#0B0F1A] overflow-hidden selection:bg-indigo-500/30">
      
      {/* Animated Deep Background */}
      <div className="absolute inset-0 z-0">
        <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/stardust.png')] opacity-20 mix-blend-overlay"></div>
        <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-indigo-900/20 to-transparent"></div>
        <div className="absolute inset-y-0 right-0 w-1/2 bg-gradient-to-l from-purple-900/10 to-transparent"></div>
      </div>

      {alert && (
        <div className="absolute top-4 inset-x-0 z-[2000]">
          <AlertBanner type={alert.type} message={alert.message} onClose={() => setAlert(null)} />
        </div>
      )}

      <div className="relative w-full max-w-md z-10 p-6">
        {/* Header Logo */}
        <div className="flex flex-col items-center mb-8 animate-slide-down">
          <div className="w-16 h-16 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl flex items-center justify-center shadow-[0_0_30px_rgba(79,70,229,0.5)] mb-4 border border-white/20">
            <Shield className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl font-black text-white tracking-tighter uppercase relative group">
            <span className="bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-purple-500">
              Safra AI
            </span>
          </h1>
          <p className="text-xs font-bold text-slate-400 uppercase tracking-[0.3em] mt-2">Quantum Guardian</p>
          <p className="text-sm text-indigo-300/80 mt-2">Your safety, our priority</p>
        </div>

        {/* Glassmorphic Container Element */}
        <div className="glass-dark rounded-3xl p-8 border border-white/10 shadow-2xl backdrop-blur-xl relative overflow-hidden">
          
          {/* Subtle glow inside card */}
          <div className="absolute -top-24 -right-24 w-48 h-48 bg-indigo-500/20 rounded-full blur-[80px]"></div>
          <div className="absolute -bottom-24 -left-24 w-48 h-48 bg-purple-500/20 rounded-full blur-[80px]"></div>

          {/* Toggle Switch */}
          <div className="relative flex bg-black/40 rounded-xl p-1 mb-8 border border-white/5">
            <button
              onClick={() => setActiveTab('login')}
              className={`relative flex-1 py-2.5 text-sm font-bold uppercase tracking-widest z-10 transition-colors duration-300 ${activeTab === 'login' ? 'text-white' : 'text-slate-500 hover:text-slate-300'}`}
            >
              Login
            </button>
            <button
              onClick={() => setActiveTab('signup')}
              className={`relative flex-1 py-2.5 text-sm font-bold uppercase tracking-widest z-10 transition-colors duration-300 ${activeTab === 'signup' ? 'text-white' : 'text-slate-500 hover:text-slate-300'}`}
            >
              Signup
            </button>
            <motion.div
              layoutId="active-tab"
              transition={{ type: "spring", stiffness: 400, damping: 30 }}
              className="absolute inset-y-1 w-[calc(50%-4px)] bg-white/10 border border-white/10 rounded-lg shadow-lg z-0"
              style={{ left: activeTab === 'login' ? '4px' : 'calc(50% + 2px)' }}
            />
          </div>

          {/* Form Area with slide transitions */}
          <div className="relative">
            <AnimatePresence mode="wait">
              {activeTab === 'login' ? (
                <motion.div
                  key="login-form"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={{ duration: 0.2 }}
                >
                  <LoginForm onSuccess={handleAuthSuccess} onError={(msg) => showAlert('danger', msg)} />
                </motion.div>
              ) : (
                <motion.div
                  key="signup-form"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.2 }}
                >
                  <SignupForm onSuccess={handleAuthSuccess} onError={(msg) => showAlert('danger', msg)} />
                </motion.div>
              )}
            </AnimatePresence>
          </div>

        </div>

        {/* Footer */}
        <div className="mt-8 text-center animate-slide-up" style={{ animationDelay: '0.2s' }}>
          <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">
            Protected by advanced threat intelligence mesh
          </p>
        </div>
      </div>
    </div>
  );
}

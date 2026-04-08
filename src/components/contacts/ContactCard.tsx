import React from 'react';
import { motion } from 'framer-motion';
import { Trash2, Edit2, ShieldAlert, Phone, Mail } from 'lucide-react';
import { EmergencyContact } from '../../types';

interface ContactCardProps {
  contact: EmergencyContact;
  onToggleEmergency: (id: string) => void;
  onDeleteClick: (id: string) => void;
}

export function ContactCard({ contact, onToggleEmergency, onDeleteClick }: ContactCardProps) {
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      whileHover={{ scale: 1.02 }}
      className="glass-dark border border-white/5 rounded-2xl p-4 flex flex-col gap-4 relative overflow-hidden group"
    >
      <div className={`absolute top-0 right-0 w-24 h-24 rounded-full blur-[40px] opacity-20 pointer-events-none transition-colors duration-500
        ${contact.isEmergencyEnabled ? 'bg-indigo-500' : 'bg-slate-500'}`} 
      />

      <div className="flex justify-between items-start z-10">
        <div>
          <h3 className="text-lg font-black text-white tracking-tight leading-none mb-1">
            {contact.name}
          </h3>
          <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest bg-indigo-500/10 px-2 py-0.5 rounded-sm">
            {contact.relationship}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button className="p-1.5 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white transition-colors">
            <Edit2 className="w-4 h-4" />
          </button>
          <button 
            onClick={() => onDeleteClick(contact.id)}
            className="p-1.5 rounded-lg hover:bg-red-500/20 text-slate-400 hover:text-red-400 transition-colors"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-2 z-10 border-t border-white/5 pt-3">
        <div className="flex items-center gap-2 text-slate-300">
          <Phone className="w-4 h-4 text-slate-500" />
          <span className="text-xs font-mono">{contact.phone}</span>
        </div>
        {contact.email && (
          <div className="flex items-center gap-2 text-slate-300">
            <Mail className="w-4 h-4 text-slate-500" />
            <span className="text-xs">{contact.email}</span>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between z-10 bg-black/30 rounded-xl p-3 border border-white/5">
        <div className="flex items-center gap-2">
          <ShieldAlert className={`w-4 h-4 ${contact.isEmergencyEnabled ? 'text-emerald-400' : 'text-slate-500'}`} />
          <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
            Panic Sync
          </span>
        </div>
        
        {/* Futuristic Toggle Switch */}
        <button
          onClick={() => onToggleEmergency(contact.id)}
          className={`relative w-12 h-6 rounded-full transition-colors duration-300 ${
            contact.isEmergencyEnabled ? 'bg-indigo-500 shadow-[0_0_10px_rgba(79,70,229,0.5)]' : 'bg-white/10'
          }`}
        >
          <motion.div
            layout
            className={`absolute top-1 w-4 h-4 bg-white rounded-full ${
              contact.isEmergencyEnabled ? 'right-1' : 'left-1 opacity-50'
            }`}
          />
        </button>
      </div>
    </motion.div>
  );
}

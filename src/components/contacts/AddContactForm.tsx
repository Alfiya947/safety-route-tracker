import React, { useState } from 'react';
import { User, Phone, Mail, Link as LinkIcon, UserPlus, X } from 'lucide-react';
import { EmergencyContact } from '../../types';

interface AddContactFormProps {
  onAdd: (contact: Omit<EmergencyContact, 'id'>) => void;
  onClose: () => void;
}

export function AddContactForm({ onAdd, onClose }: AddContactFormProps) {
  const [formData, setFormData] = useState({
    name: '',
    relationship: '',
    phone: '',
    email: '',
    isEmergencyEnabled: true
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onAdd(formData);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  return (
    <div className="glass bg-white/5 border border-indigo-500/30 rounded-3xl p-6 relative overflow-hidden animate-slide-up">
      <button 
        onClick={onClose}
        className="absolute top-4 right-4 p-2 rounded-full hover:bg-white/10 text-slate-400 hover:text-white transition-colors"
      >
        <X className="w-5 h-5" />
      </button>

      <div className="flex items-center gap-3 mb-6">
        <div className="p-2 bg-indigo-500/20 rounded-lg">
          <UserPlus className="w-5 h-5 text-indigo-400" />
        </div>
        <h2 className="text-xl font-bold text-white uppercase tracking-tighter">Add Security Node</h2>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="relative group">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
            <User className="w-5 h-5" />
          </div>
          <input
            type="text"
            name="name"
            required
            value={formData.name}
            onChange={handleChange}
            className="w-full bg-black/40 border border-white/10 rounded-xl py-3 pl-10 pr-4 text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500/50"
            placeholder="Contact Name"
          />
        </div>

        <div className="relative group">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
            <LinkIcon className="w-5 h-5" />
          </div>
          <select
            name="relationship"
            required
            value={formData.relationship}
            onChange={handleChange}
            className="w-full bg-black/40 border border-white/10 rounded-xl py-3 pl-10 pr-4 text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500/50 appearance-none"
          >
            <option value="" disabled className="bg-[#0B0F1A]">Select Relationship</option>
            <option value="Parent" className="bg-[#0B0F1A]">Parent</option>
            <option value="Sibling" className="bg-[#0B0F1A]">Sibling</option>
            <option value="Partner" className="bg-[#0B0F1A]">Partner</option>
            <option value="Friend" className="bg-[#0B0F1A]">Friend</option>
            <option value="Other" className="bg-[#0B0F1A]">Other</option>
          </select>
        </div>

        <div className="relative group">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
            <Phone className="w-5 h-5" />
          </div>
          <input
            type="tel"
            name="phone"
            required
            value={formData.phone}
            onChange={handleChange}
            className="w-full bg-black/40 border border-white/10 rounded-xl py-3 pl-10 pr-4 text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500/50"
            placeholder="Phone Number"
          />
        </div>

        <div className="relative group">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
            <Mail className="w-5 h-5" />
          </div>
          <input
            type="email"
            name="email"
            value={formData.email}
            onChange={handleChange}
            className="w-full bg-black/40 border border-white/10 rounded-xl py-3 pl-10 pr-4 text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500/50"
            placeholder="Email (Optional)"
          />
        </div>

        <button
          type="submit"
          className="w-full py-3.5 mt-2 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 font-bold text-white uppercase tracking-widest shadow-[0_0_15px_rgba(79,70,229,0.4)] hover:shadow-[0_0_25px_rgba(79,70,229,0.6)] transition-all flex items-center justify-center gap-2"
        >
          <UserPlus className="w-5 h-5" />
          Initialize Node
        </button>
      </form>
    </div>
  );
}

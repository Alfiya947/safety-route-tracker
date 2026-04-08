import { useEffect, useState } from 'react';
import { User, Phone, ShieldCheck, Share2, Settings } from 'lucide-react';
import { EmergencyContact } from '../types';
import { createClient } from '../utils/supabase/client';

const supabase = createClient();

interface EmergencyContactsPanelProps {
  onManageClick: () => void;
}

export function EmergencyContactsPanel({ onManageClick }: EmergencyContactsPanelProps) {
  const [contacts, setContacts] = useState<EmergencyContact[]>([]);

  useEffect(() => {
    async function fetchContacts() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from('emergency_mesh')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: true });

      if (!error && data) {
        setContacts(data.map((c: any) => ({
          id: c.id,
          name: c.name,
          relationship: c.relationship,
          phone: c.phone,
          email: c.email,
          isEmergencyEnabled: c.is_emergency_enabled
        })));
      }
    }
    
    fetchContacts();

    // Set up real-time listener
    const channel = supabase
      .channel('mesh_updates')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'emergency_mesh' }, fetchContacts)
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  return (
    <div className="glass-dark rounded-2xl p-4 space-y-4 animate-slide-up pointer-events-auto mt-6">
      <div className="flex items-center justify-between border-b border-white/10 pb-3">
        <div className="flex items-center gap-2">
          <Share2 className="w-4 h-4 text-indigo-400" />
          <h3 className="text-[10px] font-black text-white uppercase tracking-widest leading-none">Emergency Mesh</h3>
        </div>
        <button 
          onClick={onManageClick}
          className="p-1 px-2 rounded-lg bg-white/5 hover:bg-white/10 text-[9px] font-bold text-slate-300 uppercase flex items-center gap-1 transition-colors"
        >
          <Settings className="w-3 h-3" />
          Manage
        </button>
      </div>
      
      <div className="space-y-3">
        {contacts.length === 0 ? (
          <p className="text-xs text-slate-500 font-bold uppercase text-center py-2">No active nodes</p>
        ) : (
          contacts.map((contact) => (
            <div key={contact.id} className="flex items-center justify-between group">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center group-hover:bg-white/10 transition-colors">
                  <User className="w-5 h-5 text-slate-400" />
                </div>
                <div className="text-left">
                  <div className="text-[11px] font-bold text-white leading-none mb-1">{contact.name}</div>
                  <div className="text-[9px] font-medium text-slate-500 uppercase tracking-tighter">{contact.relationship}</div>
                </div>
              </div>
              <div className="flex flex-col items-end">
                <div className={`text-[8px] font-black uppercase tracking-widest ${contact.isEmergencyEnabled ? 'text-emerald-400' : 'text-slate-500'}`}>
                  {contact.isEmergencyEnabled ? 'Sync Active' : 'Sync Paused'}
                </div>
                <div className="mt-1 flex gap-2">
                  <button className="p-1.5 glass-button rounded-lg hover:text-indigo-400">
                    <Phone className="w-3 h-3 text-slate-400 hover:text-indigo-400" />
                  </button>
                  {contact.isEmergencyEnabled && (
                    <button className="p-1.5 glass-button rounded-lg">
                      <ShieldCheck className="w-3 h-3 text-emerald-500" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

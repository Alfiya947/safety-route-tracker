import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Network, Plus, ShieldCheck, ArrowLeft } from 'lucide-react';
import { EmergencyContact, AlertType } from '../../types';
import { ContactCard } from './ContactCard';
import { AddContactForm } from './AddContactForm';
import { DeleteConfirmationModal } from './DeleteConfirmationModal';
import { AlertBanner } from '../AlertBanner';
import { createClient } from '../../utils/supabase/client';

const supabase = createClient();

interface ContactManagementPageProps {
  userId: string | null;
  onBack: () => void;
}

export function ContactManagementPage({ userId, onBack }: ContactManagementPageProps) {
  const [contacts, setContacts] = useState<EmergencyContact[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [alert, setAlert] = useState<{ type: AlertType; message: string } | null>(null);

  useEffect(() => {
    if (userId) {
      fetchContacts(userId);
    }
  }, [userId]);

  async function fetchContacts(uid: string) {
    const { data, error } = await supabase
      .from('emergency_mesh')
      .select('*')
      .eq('user_id', uid)
      .order('created_at', { ascending: true });

    if (error) {
      showAlert('danger', 'Failed to fetch mesh nodes');
    } else {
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

  const showAlert = (type: AlertType, message: string) => {
    setAlert({ type, message });
    setTimeout(() => setAlert(null), 5000);
  };

  const handleAdd = async (newContactData: Omit<EmergencyContact, 'id'>) => {
    if (contacts.length >= 5) {
      showAlert('danger', 'Mesh Node Limit Exceeded (Max 5)');
      return;
    }

    if (!userId) return;
    
    const { data, error } = await supabase
      .from('emergency_mesh')
      .insert({
        user_id: userId,
        name: newContactData.name,
        relationship: newContactData.relationship,
        phone: newContactData.phone,
        email: newContactData.email,
        is_emergency_enabled: true
      })
      .select()
      .single();

    if (error) {
      showAlert('danger', 'Failed to initialize node');
    } else {
      const newContact: EmergencyContact = {
        id: data.id,
        name: data.name,
        relationship: data.relationship,
        phone: data.phone,
        email: data.email,
        isEmergencyEnabled: data.is_emergency_enabled
      };
      setContacts(prev => [...prev, newContact]);
      setIsAdding(false);
      showAlert('success', `${newContact.name} added to Emergency Mesh`);
    }
  };

  const handleToggleEmergency = async (id: string) => {
    const contact = contacts.find(c => c.id === id);
    if (!contact) return;

    const { error } = await supabase
      .from('emergency_mesh')
      .update({ is_emergency_enabled: !contact.isEmergencyEnabled })
      .eq('id', id);

    if (error) {
      showAlert('danger', 'Failed to update node status');
    } else {
      setContacts(prev => prev.map(c => 
        c.id === id ? { ...c, isEmergencyEnabled: !c.isEmergencyEnabled } : c
      ));
    }
  };

  const confirmDelete = async () => {
    if (deletingId) {
      const { error } = await supabase
        .from('emergency_mesh')
        .delete()
        .eq('id', deletingId);

      if (error) {
        showAlert('danger', 'Failed to remove node');
      } else {
        const contactToRemove = contacts.find(c => c.id === deletingId);
        setContacts(prev => prev.filter(c => c.id !== deletingId));
        showAlert('info', `${contactToRemove?.name || 'Contact'} removed from Mesh`);
      }
      setDeletingId(null);
    }
  };

  const deletingContactName = contacts.find(c => c.id === deletingId)?.name || '';

  return (
    <div className="absolute inset-0 z-[1500] bg-[#0B0F1A] overflow-y-auto custom-scrollbar selection:bg-indigo-500/30">
      {/* Background Ambience */}
      <div className="absolute inset-x-0 top-0 h-96 bg-gradient-to-b from-indigo-900/20 to-transparent pointer-events-none"></div>

      {alert && (
        <div className="sticky top-0 z-[2000]">
          <AlertBanner type={alert.type} message={alert.message} onClose={() => setAlert(null)} />
        </div>
      )}

      <div className="max-w-4xl mx-auto px-6 py-12 relative z-10">
        
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10 border-b border-white/10 pb-6">
          <div>
            <button 
              onClick={onBack}
              className="flex items-center gap-2 text-indigo-400 hover:text-indigo-300 font-bold text-sm tracking-wider uppercase mb-6 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Return to Dashboard
            </button>
            <div className="flex items-center gap-4">
              <div className="p-3 bg-indigo-500/10 rounded-2xl border border-indigo-500/30">
                <Network className="w-8 h-8 text-indigo-400" />
              </div>
              <div>
                <h1 className="text-3xl font-black text-white uppercase tracking-tighter">Emergency Mesh</h1>
                <p className="text-sm font-bold text-slate-400 uppercase tracking-widest mt-1">
                  Trusted Rescue Contacts
                </p>
              </div>
            </div>
          </div>

          {!isAdding && (
            <button
              onClick={() => {
                if (contacts.length >= 5) {
                  showAlert('warning', 'Maximum of 5 contacts allowed.');
                } else {
                  setIsAdding(true);
                }
              }}
              className="flex items-center gap-2 px-6 py-3 rounded-xl bg-white/10 hover:bg-white/15 border border-white/20 text-white font-bold transition-all shadow-[0_0_15px_rgba(255,255,255,0.05)] hover:shadow-[0_0_20px_rgba(255,255,255,0.1)]"
            >
              <Plus className="w-5 h-5" />
              Add Node
            </button>
          )}
        </div>

        {/* Dynamic Warning Message */}
        <div className="glass bg-indigo-500/5 border-indigo-500/20 p-4 rounded-2xl flex items-start sm:items-center gap-4 mb-8">
          <ShieldCheck className="w-6 h-6 text-indigo-400 flex-shrink-0" />
          <p className="text-xs font-bold text-indigo-200/80 uppercase tracking-widest leading-relaxed">
            Contacts with <span className="text-emerald-400">Panic Sync</span> active will instantly receive your real-time GPS location via SMS when Emergency Protocol is triggered.
          </p>
        </div>

        {/* Main Content Area */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          <div className="lg:col-span-2 space-y-4">
            <AnimatePresence mode="popLayout">
              {contacts.map(contact => (
                <ContactCard 
                  key={contact.id} 
                  contact={contact} 
                  onDeleteClick={setDeletingId}
                  onToggleEmergency={handleToggleEmergency}
                />
              ))}
              
              {contacts.length === 0 && !isAdding && (
                <motion.div 
                  initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                  className="glass-dark border border-white/5 rounded-3xl p-12 text-center flex flex-col items-center"
                >
                  <Network className="w-16 h-16 text-white/10 mb-4" />
                  <h3 className="text-xl font-black text-white/50 uppercase tracking-tighter mb-2">Mesh is Empty</h3>
                  <p className="text-sm font-bold text-slate-500 uppercase tracking-widest max-w-sm">
                    Initialize security nodes to build your safety network
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="lg:col-span-1">
            <AnimatePresence>
              {isAdding && (
                <AddContactForm 
                  onAdd={handleAdd} 
                  onClose={() => setIsAdding(false)} 
                />
              )}
            </AnimatePresence>
            
            {!isAdding && (
              <div className="glass-dark border border-white/5 rounded-3xl p-6">
                <h4 className="text-xs font-black text-slate-500 uppercase tracking-[0.2em] mb-4">Mesh Diagnostics</h4>
                <div className="space-y-4">
                  <div className="flex justify-between items-center text-sm font-bold uppercase tracking-widest pb-3 border-b border-white/5">
                    <span className="text-slate-400">Active Nodes</span>
                    <span className="text-white bg-indigo-500/20 px-3 py-1 rounded-sm">{contacts.length}/5</span>
                  </div>
                  <div className="flex justify-between items-center text-sm font-bold uppercase tracking-widest pb-3 border-b border-white/5">
                    <span className="text-slate-400">Panic Sync</span>
                    <span className="text-emerald-400">
                      {contacts.filter(c => c.isEmergencyEnabled).length} Ready
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-sm font-bold uppercase tracking-widest pb-3">
                    <span className="text-slate-400">Link Status</span>
                    <span className="text-indigo-400 animate-pulse">Optimal</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

      </div>

      <AnimatePresence>
        {deletingId && (
          <DeleteConfirmationModal
            contactName={deletingContactName}
            onConfirm={confirmDelete}
            onCancel={() => setDeletingId(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

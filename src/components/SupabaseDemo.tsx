import { useEffect, useState } from 'react';
import { createClient } from '../utils/supabase/client';

export default function SupabaseDemo() {
  const [todos, setTodos] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const supabase = createClient();

  useEffect(() => {
    async function fetchTodos() {
      const { data, error } = await supabase.from('todos').select();
      if (error) {
        console.error('Error fetching todos:', error);
      } else {
        setTodos(data || []);
      }
      setLoading(false);
    }

    fetchTodos();
  }, [supabase]);

  if (loading) return <div className="p-4 text-white uppercase font-black">Connecting to Mesh...</div>;

  return (
    <div className="glass-dark p-6 rounded-3xl border border-white/10 m-4">
      <h2 className="text-xl font-bold text-white uppercase tracking-tighter mb-4 flex items-center gap-2">
        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
        Supabase Node Status
      </h2>
      <ul className="space-y-2">
        {todos.length === 0 ? (
          <li className="text-slate-500 text-xs font-bold uppercase">No records found in 'todos' table</li>
        ) : (
          todos.map((todo) => (
            <li key={todo.id} className="text-sm text-slate-300 bg-white/5 p-3 rounded-xl border border-white/5">
              {todo.name}
            </li>
          ))
        )}
      </ul>
      <div className="mt-4 pt-4 border-t border-white/10 text-[10px] font-black text-slate-500 uppercase tracking-widest">
        Secure Link Established
      </div>
    </div>
  );
}

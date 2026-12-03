import { useCallback, useEffect, useState } from 'react';
import { Eye, EyeOff, Plus, Trash2 } from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface T { id: string; name: string; role: string | null; quote: string; published: boolean }

/** Admin: add, hide and delete client testimonials shown on the site. */
export default function AdminTestimonials() {
  const [rows, setRows] = useState<T[]>([]);
  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [quote, setQuote] = useState('');
  const [note, setNote] = useState('');

  const load = useCallback(async () => {
    const { data, error } = await supabase.from('testimonials').select('*').order('created_at', { ascending: false });
    if (error) return setNote(error.message.includes('testimonials') ? 'Not set up yet. Run supabase-phase2.sql in Supabase, SQL Editor.' : error.message);
    setNote('');
    setRows((data as T[]) || []);
  }, []);
  useEffect(() => { load(); }, [load]);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    const { error } = await supabase.from('testimonials').insert({ name: name.trim(), role: role.trim() || null, quote: quote.trim() });
    if (error) return setNote(error.message);
    setName(''); setRole(''); setQuote('');
    load();
  };
  const toggle = async (t: T) => { await supabase.from('testimonials').update({ published: !t.published }).eq('id', t.id); load(); };
  const del = async (t: T) => { if (confirm(`Delete ${t.name}'s testimonial?`)) { await supabase.from('testimonials').delete().eq('id', t.id); load(); } };

  const input = 'w-full rounded-lg border border-white/15 bg-black/40 px-3 py-2.5 text-sm text-white outline-none focus:border-white/50';
  return (
    <div className="space-y-4">
      {note && <p className="text-sm text-amber-300">{note}</p>}
      <form onSubmit={add} className="space-y-2">
        <div className="grid gap-2 sm:grid-cols-2">
          <input className={input} placeholder="Client name" value={name} onChange={(e) => setName(e.target.value)} required maxLength={80} />
          <input className={input} placeholder="Role or business (optional)" value={role} onChange={(e) => setRole(e.target.value)} maxLength={80} />
        </div>
        <textarea className={input} rows={3} placeholder="What they said" value={quote} onChange={(e) => setQuote(e.target.value)} required maxLength={500} />
        <button className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-black"><Plus size={16} /> Add testimonial</button>
      </form>
      <ul className="space-y-2">
        {rows.map((t) => (
          <li key={t.id} className="flex items-start gap-3 rounded-lg border border-white/10 p-3">
            <div className={`min-w-0 flex-1 ${t.published ? '' : 'opacity-50'}`}>
              <p className="text-sm text-white">{t.quote}</p>
              <p className="mt-1 text-xs text-white/55">{t.name}{t.role ? `, ${t.role}` : ''}</p>
            </div>
            <button onClick={() => toggle(t)} aria-label={t.published ? 'Hide' : 'Show'} className="p-1.5 text-white/70 hover:text-white">{t.published ? <Eye size={18} /> : <EyeOff size={18} />}</button>
            <button onClick={() => del(t)} aria-label="Delete" className="p-1.5 text-white/70 hover:text-red-300"><Trash2 size={18} /></button>
          </li>
        ))}
      </ul>
    </div>
  );
}

import { useCallback, useEffect, useState } from 'react';
import { MessageCircle, Phone, RefreshCw, Trash2 } from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface Lead {
  id: string;
  name: string | null;
  business: string | null;
  package_interest: string | null;
  whatsapp: string | null;
  email: string | null;
  need: string | null;
  summary: string | null;
  transcript: { role: string; text: string }[] | null;
  duration_seconds: number | null;
  has_contact: boolean;
  status: 'new' | 'contacted' | 'won' | 'lost';
  created_at: string;
}

const STATUSES: Lead['status'][] = ['new', 'contacted', 'won', 'lost'];
const waLink = (n: string) => `https://wa.me/${n.replace(/\D/g, '').replace(/^0/, '234')}`;

/** Admin: people who talked to the voice agent. Contact leads first, newest on top. */
export default function AdminLeads() {
  const [rows, setRows] = useState<Lead[] | null>(null);
  const [open, setOpen] = useState('');
  const [note, setNote] = useState('');

  const load = useCallback(async () => {
    const { data, error } = await supabase.from('leads').select('*').order('created_at', { ascending: false }).limit(200);
    if (error) {
      setNote(error.message.includes('leads') ? 'The leads table is not set up yet. Run supabase-leads.sql in Supabase, SQL Editor.' : error.message);
      return setRows([]);
    }
    setNote('');
    setRows((data as Lead[]).sort((a, b) => Number(b.has_contact) - Number(a.has_contact)));
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  const setStatus = async (id: string, status: Lead['status']) => {
    setRows((r) => r && r.map((x) => (x.id === id ? { ...x, status } : x)));
    await supabase.from('leads').update({ status }).eq('id', id);
  };
  const remove = async (id: string) => {
    if (!window.confirm('Delete this lead?')) return;
    setRows((r) => r && r.filter((x) => x.id !== id));
    await supabase.from('leads').delete().eq('id', id);
  };

  if (!rows) return <p className="font-body text-sm text-white/60">Loading…</p>;
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="font-body text-sm text-white/60">{rows.length} conversation{rows.length === 1 ? '' : 's'} saved from the voice agent</p>
        <button onClick={load} aria-label="Refresh leads" className="rounded-full p-2 text-white/70 hover:bg-white/10"><RefreshCw size={16} /></button>
      </div>
      {note && <p className="font-body text-sm text-amber-300">{note}</p>}
      {!note && rows.length === 0 && <p className="font-body text-sm text-white/50">No leads yet. They appear here after a visitor talks to the agent.</p>}
      {rows.map((l) => (
        <div key={l.id} className="rounded-xl border border-white/15 bg-black/30 p-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="font-display text-lg font-bold text-white">{l.name || (l.has_contact ? 'Unnamed lead' : 'Anonymous caller')}</p>
              <p className="font-body text-xs text-white/50">{new Date(l.created_at).toLocaleString()} {l.duration_seconds ? `· ${l.duration_seconds}s` : ''}</p>
            </div>
            <select value={l.status} onChange={(e) => setStatus(l.id, e.target.value as Lead['status'])} aria-label="Lead status" className="rounded-lg border border-white/20 bg-black px-3 py-2 font-body text-sm text-white">
              {STATUSES.map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
          <div className="mt-2 space-y-1 font-body text-sm text-white/80">
            {l.business && <p><span className="text-white/50">Business:</span> {l.business}</p>}
            {l.package_interest && <p><span className="text-white/50">Package:</span> {l.package_interest}</p>}
            {l.whatsapp && <p><span className="text-white/50">WhatsApp:</span> {l.whatsapp}</p>}
            {l.email && <p><span className="text-white/50">Email:</span> <a href={`mailto:${l.email}`} className="underline">{l.email}</a></p>}
            {l.need && <p><span className="text-white/50">Needs:</span> {l.need}</p>}
            {l.summary && <p className="text-white/65">{l.summary}</p>}
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {l.whatsapp && (
              <>
                <a href={waLink(l.whatsapp)} target="_blank" rel="noopener noreferrer" className="key-btn key-btn-wa inline-flex items-center gap-2 px-4 py-2 font-body text-xs font-semibold uppercase tracking-wider"><MessageCircle size={14} /> WhatsApp</a>
                <a href={`tel:${l.whatsapp}`} className="inline-flex items-center gap-2 rounded-full border border-white/25 px-4 py-2 font-body text-xs font-semibold uppercase tracking-wider text-white"><Phone size={14} /> Call</a>
              </>
            )}
            {l.transcript?.length ? (
              <button onClick={() => setOpen(open === l.id ? '' : l.id)} className="rounded-full border border-white/25 px-4 py-2 font-body text-xs font-semibold uppercase tracking-wider text-white">{open === l.id ? 'Hide' : 'Read'} transcript</button>
            ) : null}
            <button onClick={() => remove(l.id)} aria-label="Delete lead" className="ml-auto rounded-full p-2 text-white/50 hover:bg-white/10 hover:text-red-300"><Trash2 size={16} /></button>
          </div>
          {open === l.id && l.transcript && (
            <div className="mt-3 max-h-72 space-y-2 overflow-y-auto rounded-lg bg-black/50 p-3 font-body text-sm">
              {l.transcript.map((t, i) => (
                <p key={i} className={t.role === 'caller' ? 'text-white' : 'text-white/60'}><b>{t.role === 'caller' ? 'Caller' : 'Agent'}:</b> {t.text}</p>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

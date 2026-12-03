import { useEffect, useState } from 'react';
import { Quote } from 'lucide-react';
import { supabase } from '../lib/supabase';

interface T { id: string; name: string; role: string | null; quote: string }

/** Client testimonials from the admin. Renders nothing until at least one is published. */
export default function Testimonials() {
  const [rows, setRows] = useState<T[]>([]);
  useEffect(() => {
    supabase.from('testimonials').select('id,name,role,quote').eq('published', true).order('sort_order').order('created_at', { ascending: false }).limit(9)
      .then(({ data }) => setRows((data as T[]) || []), () => {});
  }, []);
  if (!rows.length) return null;
  return (
    <section id="testimonials" className="relative bg-black px-5 py-20 sm:px-8 md:py-28">
      <div className="mx-auto max-w-6xl">
        <p className="mono-label mb-4">Clients</p>
        <h2 className="mb-10 font-display text-4xl font-bold leading-[1.05] text-white sm:text-5xl">What clients say.</h2>
        <div className="grid gap-4 md:grid-cols-3">
          {rows.map((t) => (
            <figure key={t.id} className="flex flex-col border border-white/15 p-6">
              <Quote size={20} className="mb-4 text-white/50" aria-hidden="true" />
              <blockquote className="flex-1 font-body text-sm leading-relaxed text-white/80">{t.quote}</blockquote>
              <figcaption className="mt-5 font-body text-xs text-white/60"><span className="font-semibold text-white">{t.name}</span>{t.role ? `, ${t.role}` : ''}</figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}

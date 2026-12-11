'use client';
import { useEffect, useState } from 'react';
import { Mail, MapPin, Phone } from 'lucide-react';
import { PublicText } from '@/components/public/PublicText';

type Settings = Record<string, string>;
export function ContactCinematicHero() {
  const [settings, setSettings] = useState<Settings>({});
  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/backend/settings/public', { signal: controller.signal }).then(response => {
      if (!response.ok) throw new Error(`settings/public status=${response.status}`);
      return response.json() as Promise<Settings>;
    }).then(setSettings).catch(error => { if (!controller.signal.aborted) console.error('[contact] public settings unavailable', error); });
    return () => controller.abort();
  }, []);
  const chips = [
    settings['contact.email'] && { icon: Mail, bs: 'Email', en: 'Email' },
    settings['contact.phone'] && { icon: Phone, bs: 'Telefon', en: 'Phone' },
    settings['contact.address'] && { icon: MapPin, bs: 'Adresa', en: 'Address' },
  ].filter((chip): chip is { icon: typeof Mail; bs: string; en: string } => !!chip);
  return <header className="contact-hero relative overflow-hidden"><div className="absolute inset-0 bg-[image:var(--gradient-page-hero)]"/><div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(0,102,255,0.18),transparent_55%)]"/><div className="pointer-events-none absolute -right-24 top-0 h-72 w-72 rounded-full bg-primary/10 blur-3xl"/><div className="relative mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20 md:py-24"><div className="text-center"><p className="text-xs font-semibold uppercase tracking-[0.25em] text-primary-light sm:text-sm"><PublicText bs="Podrška" en="Support"/></p><h1 className="font-display mt-3 text-4xl font-bold tracking-tight text-white sm:text-5xl md:text-6xl"><PublicText bs="Kontakt" en="Contact"/></h1><p className="mx-auto mt-4 max-w-xl text-base text-white/80 sm:text-lg"><PublicText bs="Pošaljite nam poruku — odgovaramo u najkraćem roku." en="Send us a message — we reply as soon as we can."/></p>{chips.length > 0 && <div className={`mx-auto mt-10 grid max-w-2xl gap-3 ${chips.length === 1 ? 'grid-cols-1' : chips.length === 2 ? 'grid-cols-2' : 'grid-cols-3'}`}>{chips.map(chip => <div key={chip.bs} className="glass-premium rounded-xl px-4 py-3 text-center"><chip.icon size={16} className="mx-auto mb-2 text-primary-light"/><p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/45"><PublicText bs={chip.bs} en={chip.en}/></p></div>)}</div>}</div></div></header>;
}

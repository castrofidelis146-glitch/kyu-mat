import { useEffect, useState } from 'react';
import { Search, Plus, X } from 'lucide-react';

const SLIDES = [
  { src: '/hero-1.webp', alt: 'Jacaranda trees in bloom on a Nairobi street', pos: 'center 40%' },
  { src: '/hero-2.webp', alt: 'Nairobi city centre lit up at night', pos: 'center 55%' },
  { src: '/hero-3.webp', alt: 'Nairobi skyline in daylight', pos: 'center 35%' },
];

export default function Hero({ onPost, children }) {
  const [i, setI] = useState(0);
  const [sheet, setSheet] = useState(false);

  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const t = setInterval(() => { if (document.visibilityState === 'visible') setI((x) => (x + 1) % SLIDES.length); }, 6000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    const open = () => setSheet(true);
    document.addEventListener('kyu:auth', open);
    if (Date.now() - (window.__kyuAuth || 0) < 2500) setSheet(true);
    return () => document.removeEventListener('kyu:auth', open);
  }, []);
  useEffect(() => { if (!children) setSheet(false); }, [children]);

  return (
    <section className="relative mt-3 overflow-hidden rounded-2xl bg-brand-dark">
      {SLIDES.map((s, n) => (
        <img key={s.src} src={s.src} alt={n === i ? s.alt : ''} aria-hidden={n !== i} decoding="async"
          loading={n === 0 ? 'eager' : 'lazy'} fetchPriority={n === 0 ? 'high' : 'auto'} style={{ objectPosition: s.pos }}
          className={`absolute inset-0 size-full object-cover transition-opacity duration-1000 ${n === i ? 'opacity-100' : 'opacity-0'}`} />
      ))}
      <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-black/75 via-black/45 to-black/20" />
      <div className={`relative grid gap-4 p-4 sm:p-8 lg:p-10 ${children ? 'lg:grid-cols-[1fr_360px] lg:items-center' : ''}`}>
        <div className="[text-shadow:0_1px_12px_rgb(0_0_0/0.5)]">
          <span className="inline-block rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-white ring-1 ring-white/30">Kenya Youth Market</span>
          <h1 className="mt-2 text-2xl font-extrabold leading-tight text-white text-balance sm:text-4xl lg:text-5xl">Buy &amp; sell anything, anywhere in Kenya</h1>
          <p className="mt-1.5 max-w-lg text-sm text-white/90 sm:text-base">Free to list. Chat with sellers near you and deal safely.</p>
          <div className="mt-3 flex gap-2 sm:mt-5">
            <button onClick={onPost} className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-4 py-2 text-sm font-bold text-ink hover:bg-amber-400"><Plus className="size-4" />Start selling</button>
            <a href="#listings" className="inline-flex items-center gap-1.5 rounded-lg bg-white/15 px-4 py-2 text-sm font-semibold text-white ring-1 ring-white/40 hover:bg-white/25"><Search className="size-4" />Browse ads</a>
          </div>
        </div>
        {children && <div className="hidden lg:block">{children}</div>}
      </div>
      <div className="absolute bottom-2 right-3 flex gap-1.5">
        {SLIDES.map((s, n) => <button key={s.src} onClick={() => setI(n)} aria-label={`Show photo ${n + 1}`} className={`h-2 rounded-full transition-all ${n === i ? 'w-5 bg-white' : 'w-2 bg-white/50'}`} />)}
      </div>
      {sheet && children && (
        <div className="fixed inset-0 z-50 flex items-end bg-black/50 lg:hidden" role="dialog" aria-modal="true" onClick={() => setSheet(false)}>
          <div className="sheet-up max-h-[92dvh] w-full overflow-y-auto rounded-t-2xl bg-white p-3" onClick={(e) => e.stopPropagation()}>
            <button onClick={() => setSheet(false)} aria-label="Close" className="mb-1 ml-auto block rounded-full p-1.5 hover:bg-gray-100"><X className="size-5" /></button>
            {children}
          </div>
        </div>
      )}
    </section>
  );
}

import { Laptop, BookOpen, Shirt, Armchair, Smartphone, House, Dumbbell, Package, Car, Building2, Briefcase, Sprout, Baby, Sparkles, LayoutGrid } from 'lucide-react';
const icons = { laptop: Laptop, book: BookOpen, shirt: Shirt, armchair: Armchair, smartphone: Smartphone, home: House, dumbbell: Dumbbell, package: Package, car: Car, building: Building2, briefcase: Briefcase, sprout: Sprout, baby: Baby, sparkles: Sparkles };

function Chip({ on, onClick, Icon, label }) {
  return (
    <button onClick={onClick} aria-pressed={on} className="group flex w-[72px] shrink-0 snap-start flex-col items-center gap-1.5 sm:w-24">
      <span className={`grid size-14 place-items-center rounded-full ring-1 transition sm:size-16 ${on ? 'bg-brand text-white ring-brand' : 'bg-white text-brand ring-black/10 group-hover:ring-brand'}`}><Icon className="size-6" /></span>
      <span className={`line-clamp-2 text-center text-[11px] font-semibold leading-tight sm:text-xs ${on ? 'text-brand-dark' : 'text-ink/80'}`}>{label}</span>
    </button>
  );
}

export default function CategoryGrid({ categories = [], active, onSelect }) {
  const list = [...categories].sort((a, b) => (a.slug === 'others') - (b.slug === 'others') || a.id - b.id);
  return (
    <section id="categories" aria-label="Categories" className="mt-4">
      <div className="no-scrollbar -mx-3 flex snap-x gap-3 overflow-x-auto px-3 pb-1 sm:mx-0 sm:px-0 lg:flex-wrap lg:justify-center">
        <Chip on={!active} onClick={() => onSelect('')} Icon={LayoutGrid} label="All" />
        {list.map((c) => <Chip key={c.id} on={active === c.slug} onClick={() => onSelect(active === c.slug ? '' : c.slug)} Icon={icons[c.icon_name] || Package} label={c.name} />)}
      </div>
    </section>
  );
}

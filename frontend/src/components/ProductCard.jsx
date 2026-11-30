import { Heart, MapPin, Star, Package } from 'lucide-react';
import { timeAgo } from '../api.js';

export default function ProductCard({ p, liked = false, onFav = () => {} }) {
  const swap = p.listing_type === 'FOR_EXCHANGE';
  return (
    <article className="relative overflow-hidden rounded-xl bg-white ring-1 ring-black/5 transition hover:shadow-md">
      <a href={`#/product/${p.id}`} className="block">
        <div className="relative aspect-square bg-gray-100">
          {p.image_url ? <img src={p.image_url} alt={p.title} loading="lazy" decoding="async" className="size-full object-cover" />
            : <div className="grid size-full place-items-center text-ink/30"><Package className="size-10" /></div>}
          {swap && <span className="absolute left-1.5 top-1.5 rounded bg-amber-600 px-1.5 py-0.5 text-[10px] font-bold text-white">Swap</span>}
        </div>
        <div className="space-y-0.5 p-2.5">
          <p className="text-[15px] font-extrabold text-brand-dark">{p.price != null ? `KSh ${Number(p.price).toLocaleString()}` : 'Open to swaps'}</p>
          <h3 className="line-clamp-2 min-h-[2.25rem] text-[13px] leading-snug text-ink/90">{p.title}</h3>
          <p className="flex items-center gap-1 text-[11px] text-ink/60">
            <MapPin className="size-3 shrink-0" /><span className="truncate">{p.location}</span><span className="ml-auto shrink-0">{timeAgo(p.created_at)}</span>
          </p>
          {p.seller_rating_count > 0 && (
            <p className="flex items-center gap-0.5 text-[11px] text-amber-700"><Star className="size-3 fill-current" />{Number(p.seller_rating).toFixed(1)}<span className="text-ink/50">({p.seller_rating_count})</span></p>
          )}
        </div>
      </a>
      <button onClick={() => onFav(p.id)} aria-pressed={liked} aria-label="Save to wishlist" className="absolute right-1.5 top-1.5 grid size-8 place-items-center rounded-full bg-white/90 shadow-sm">
        <Heart className={`size-4 ${liked ? 'fill-red-500 text-red-500' : 'text-ink'}`} />
      </button>
    </article>
  );
}

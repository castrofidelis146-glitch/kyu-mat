import { ArrowUpDown, PackageOpen } from 'lucide-react';
import ProductCard from './ProductCard.jsx';
const tabs = [['', 'All'], ['FOR_SALE', 'For sale'], ['FOR_EXCHANGE', 'Swap']];
const grid = 'grid grid-cols-2 gap-2 sm:gap-3 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5';

export default function ProductGrid({ products = [], loading, type, setType, sort, setSort, favs, onFav }) {
  return (
    <section id="listings" className="mt-6">
      <div className="mb-3 flex items-center gap-2">
        <h2 className="text-lg font-extrabold text-brand-dark sm:text-xl">Fresh finds</h2>
        <label className="ml-auto flex items-center gap-1 text-xs">
          <ArrowUpDown className="size-4 text-brand" />
          <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort ads" className="rounded-lg border border-black/10 bg-white px-2 py-1.5 text-xs">
            <option value="newest">Newest</option><option value="price_asc">Price: low to high</option><option value="price_desc">Price: high to low</option>
          </select>
        </label>
      </div>
      <div className="no-scrollbar -mx-3 mb-3 flex gap-2 overflow-x-auto px-3 sm:mx-0 sm:px-0">
        {tabs.map(([v, l]) => (
          <button key={l} onClick={() => setType(v)} aria-pressed={type === v}
            className={`shrink-0 rounded-full px-4 py-1.5 text-sm font-semibold ring-1 transition ${type === v ? 'bg-brand text-white ring-brand' : 'bg-white ring-black/10 hover:ring-brand'}`}>{l}</button>
        ))}
      </div>
      {loading ? (
        <div className={grid} aria-busy="true">
          {Array.from({ length: 10 }, (_, n) => (
            <div key={n} className="overflow-hidden rounded-xl bg-white ring-1 ring-black/5">
              <div className="skeleton aspect-square" />
              <div className="space-y-2 p-2.5"><div className="skeleton h-4 w-1/2 rounded" /><div className="skeleton h-3 w-full rounded" /><div className="skeleton h-3 w-2/3 rounded" /></div>
            </div>
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-xl bg-white p-10 text-center ring-1 ring-black/5">
          <PackageOpen className="size-10 text-brand" /><p>No ads match yet. Be the first to post one.</p>
        </div>
      ) : (
        <div className={grid}>{products.map((p) => <ProductCard key={p.id} p={p} liked={favs?.has(p.id)} onFav={onFav} />)}</div>
      )}
    </section>
  );
}

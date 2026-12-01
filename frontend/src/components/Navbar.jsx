import { useEffect, useRef, useState } from 'react';
import { Search, Plus, MessageSquare, ChevronDown, ShieldCheck, LogOut, LayoutDashboard, Package } from 'lucide-react';
import Logo from './Logo.jsx';

export default function Navbar({ categories = [], user, onSearch, onCategory, onLogout, onAuth, onPost, unread = 0 }) {
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('');
  const [menu, setMenu] = useState(false);
  const box = useRef(null);
  useEffect(() => {
    const close = (e) => { if (box.current && !box.current.contains(e.target)) setMenu(false); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);
  const cats = [...categories].sort((a, b) => (a.slug === 'others') - (b.slug === 'others') || a.id - b.id);
  const first = user ? user.full_name.split(' ')[0] : '';
  const submit = (e) => {
    e.preventDefault();
    onCategory(cat); onSearch(q.trim());
    setTimeout(() => document.getElementById('listings')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 150);
  };
  const item = 'flex items-center gap-2 px-4 py-2.5 text-sm hover:bg-brand-tint';
  const avatar = <span className="grid size-8 place-items-center rounded-full bg-brand text-sm font-bold text-white">{first[0]}</span>;

  return (
    <header className="sticky top-0 z-20 bg-white shadow-sm">
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-3 py-2 sm:px-4">
        <a href="#top" className="flex shrink-0 items-center gap-2" aria-label="KYU Mart home">
          <Logo className="size-9" />
          <span className="leading-none">
            <b className="block text-lg tracking-tight text-brand-dark">KYU<span className="text-amber-600">Mart</span></b>
            <span className="hidden text-[10px] font-medium text-ink/60 sm:block">Kenya Youth Market</span>
          </span>
        </a>

        <form role="search" onSubmit={submit} className="hidden min-w-0 flex-1 items-stretch overflow-hidden rounded-lg border-2 border-brand md:flex">
          <select value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Category" className="hidden w-40 border-r border-black/10 bg-gray-50 px-2 text-sm lg:block">
            <option value="">All categories</option>
            {cats.map((c) => <option key={c.id} value={c.slug}>{c.name}</option>)}
          </select>
          <input value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search ads" placeholder="Search phones, sofas, laptops, cars..." className="min-w-0 flex-1 px-3 py-2 text-sm outline-none" />
          <button aria-label="Search" className="bg-brand px-4 text-white hover:bg-brand-dark"><Search className="size-4" /></button>
        </form>

        <nav aria-label="Account" className="ml-auto hidden items-center gap-1 md:flex">
          {user ? (
            <>
              <a href="#/chat" className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold hover:bg-gray-100">
                <MessageSquare className="size-4" />Messages{unread > 0 && <span className="rounded-full bg-red-600 px-1.5 text-xs text-white">{unread}</span>}
              </a>
              <div className="relative" ref={box}>
                <button onClick={() => setMenu(!menu)} aria-expanded={menu} className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-gray-100">
                  {avatar}<span className="max-w-24 truncate text-sm font-semibold">{first}</span><ChevronDown className="size-4" />
                </button>
                {menu && (
                  <div className="absolute right-0 mt-2 w-56 overflow-hidden rounded-xl border border-black/10 bg-white py-1 shadow-lg">
                    <a href="#/account" onClick={() => setMenu(false)} className={item}><Package className="size-4 text-brand" />My ads and saved</a>
                    <a href="#/dashboard" onClick={() => setMenu(false)} className={item}><LayoutDashboard className="size-4 text-brand" />Seller dashboard</a>
                    {user.is_admin && <a href="#/admin" onClick={() => setMenu(false)} className={item}><ShieldCheck className="size-4 text-brand" />Admin</a>}
                    {user.is_admin && <a href="#/payments" onClick={() => setMenu(false)} className={item}><ShieldCheck className="size-4 text-brand" />Payments</a>}
                    <button onClick={() => { setMenu(false); onLogout(); }} className={`${item} w-full text-left`}><LogOut className="size-4 text-brand" />Log out</button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              <button onClick={() => onAuth('login')} className="px-3 py-2 text-sm font-semibold hover:text-brand">Login</button>
              <button onClick={() => onAuth('register')} className="rounded-lg border-2 border-brand px-3 py-1.5 text-sm font-semibold text-brand hover:bg-brand hover:text-white">Register</button>
            </>
          )}
          <button onClick={onPost} className="ml-1 inline-flex items-center gap-1.5 rounded-lg bg-accent px-4 py-2 text-sm font-extrabold text-ink hover:bg-amber-400"><Plus className="size-4" />SELL</button>
        </nav>

        <div className="ml-auto md:hidden">
          {user
            ? <a href="#/account" aria-label="My account">{avatar}</a>
            : <button onClick={() => onAuth('login')} className="rounded-lg border border-brand px-3 py-1.5 text-sm font-semibold text-brand">Login</button>}
        </div>
      </div>
      <form role="search" onSubmit={submit} className="px-3 pb-2 md:hidden">
        <label className="flex items-center gap-2 rounded-full bg-gray-100 px-3">
          <Search className="size-4 text-ink/50" />
          <input value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search ads" placeholder="What are you looking for?" className="min-w-0 flex-1 bg-transparent py-2 text-sm outline-none" />
        </label>
      </form>
    </header>
  );
}

import { useEffect, useState } from 'react';
import { House, LayoutGrid, Plus, MessageSquare, CircleUser, X, Package, LayoutDashboard, ShieldCheck, LogOut } from 'lucide-react';
import { session } from '../api.js';

export default function BottomNav({ user, unread = 0, route = '', onPost, onAuth }) {
  const [sheet, setSheet] = useState(false);
  useEffect(() => {
    if (route.startsWith('#/')) window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    setSheet(false);
  }, [route]);
  const home = !route.startsWith('#/');
  const chat = route.startsWith('#/chat');
  const acct = ['#/account', '#/dashboard', '#/admin', '#/password'].includes(route);
  const toCategories = () => {
    const go = () => document.getElementById('categories')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (document.getElementById('categories')) go(); else { location.hash = '#top'; setTimeout(go, 250); }
  };
  const tab = (on) => `flex flex-1 flex-col items-center justify-center gap-0.5 py-1.5 text-[11px] font-semibold ${on ? 'text-brand' : 'text-ink/60'}`;
  const row = 'flex items-center gap-3 px-4 py-3 text-sm font-semibold hover:bg-brand-tint';

  return (
    <>
      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-20 border-t border-black/10 bg-white md:hidden" style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
        <div className="mx-auto flex max-w-md items-end">
          <a href="#top" className={tab(home)}><House className="size-5" />Home</a>
          <button onClick={toCategories} className={tab(false)}><LayoutGrid className="size-5" />Categories</button>
          <button onClick={onPost} aria-label="Sell an item" className="relative -mt-5 flex flex-1 flex-col items-center gap-0.5 pb-1.5 text-[11px] font-bold text-ink">
            <span className="grid size-12 place-items-center rounded-full bg-accent shadow-lg ring-4 ring-white"><Plus className="size-6" /></span>Sell
          </button>
          <a href={user ? '#/chat' : '#top'} onClick={user ? undefined : (e) => { e.preventDefault(); onAuth('login'); }} className={`${tab(chat)} relative`}>
            <span className="relative"><MessageSquare className="size-5" />{unread > 0 && <span className="absolute -right-2 -top-1.5 rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">{unread}</span>}</span>Messages
          </a>
          <button onClick={() => (user ? setSheet(true) : onAuth('login'))} className={tab(acct)}><CircleUser className="size-5" />{user ? 'Account' : 'Login'}</button>
        </div>
      </nav>
      {sheet && user && (
        <div className="fixed inset-0 z-50 flex items-end bg-black/50 md:hidden" role="dialog" aria-modal="true" onClick={() => setSheet(false)}>
          <div className="sheet-up w-full rounded-t-2xl bg-white pb-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-3 border-b border-black/10 p-4">
              <span className="grid size-10 place-items-center rounded-full bg-brand font-bold text-white">{user.full_name[0]}</span>
              <b className="flex-1 truncate">{user.full_name}</b>
              <button onClick={() => setSheet(false)} aria-label="Close" className="rounded-full p-1.5 hover:bg-gray-100"><X className="size-5" /></button>
            </div>
            <a href="#/account" className={row}><Package className="size-5 text-brand" />My ads and saved</a>
            <a href="#/dashboard" className={row}><LayoutDashboard className="size-5 text-brand" />Seller dashboard</a>
            {user.is_admin && <a href="#/admin" className={row}><ShieldCheck className="size-5 text-brand" />Admin</a>}
            {user.is_admin && <a href="#/payments" className={row}><ShieldCheck className="size-5 text-brand" />Payments</a>}
            <button onClick={() => { session.clear(); location.hash = ''; location.reload(); }} className={`${row} w-full text-left`}><LogOut className="size-5 text-brand" />Log out</button>
          </div>
        </div>
      )}
    </>
  );
}

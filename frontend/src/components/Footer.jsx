export default function Footer() {
  return (
    <footer className="mt-8 border-t border-black/10 bg-white pb-24 pt-6 md:pb-8">
      <div className="mx-auto max-w-7xl px-4 text-sm text-ink/70">
        <p><b className="text-brand-dark">KYU Mart</b> &middot; Kenya Youth Market &middot; Buy &bull; Sell &bull; Connect</p>
        <p className="mt-1 text-xs">Free to list. Meet in public places and check items before you pay.</p>
        <p className="mt-3 text-xs text-ink/50">City photos from Unsplash: Justine, Yonko Kilasi and Kenny Murgor. &copy; {new Date().getFullYear()} KYU Mart.</p>
      </div>
    </footer>
  );
}

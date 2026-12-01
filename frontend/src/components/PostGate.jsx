import { useEffect, useRef, useState } from 'react';
import { X, Zap, Infinity as InfinityIcon, CircleCheck, CircleAlert, LoaderCircle } from 'lucide-react';
import { api } from '../api.js';

const digits = (v) => String(v || '').replace(/\D/g, '').replace(/^254/, '').replace(/^0/, '').slice(0, 9);
const valid = (d) => /^[17]\d{8}$/.test(d);
const money = (n) => `KSh ${Number(n).toLocaleString()}`;
const btn = 'w-full rounded-lg bg-brand py-2.5 font-semibold text-white hover:bg-brand-dark disabled:opacity-50';

function PhoneInput({ value, onChange }) {
  return (
    <div className="flex rounded-lg border border-brand/30 focus-within:outline-2 focus-within:outline-brand">
      <span className="flex items-center rounded-l-lg border-r border-brand/30 bg-brand-tint px-3 font-semibold text-brand-dark">+254</span>
      <input type="tel" inputMode="numeric" value={value} onChange={(e) => onChange(digits(e.target.value))} placeholder="712 345 678" aria-label="Phone number" className="w-full rounded-r-lg px-3 py-2 outline-none" />
    </div>
  );
}

export default function PostGate({ status, user, onClose, onReady }) {
  const [st, setSt] = useState(status);
  const [phone, setPhone] = useState(digits(status.phone || user?.phone_number));
  const [plan, setPlan] = useState('PACK');
  const [step, setStep] = useState(status.needs_phone ? 'phone' : 'plans');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const timer = useRef(null);
  useEffect(() => () => clearInterval(timer.current), []);
  const plans = Object.fromEntries(st.plans.map((p) => [p.id, p]));

  async function savePhone(e) {
    e.preventDefault(); setMsg(''); setBusy(true);
    try {
      await api.setPhone(`+254${phone}`);
      const s = await api.billingStatus(); setSt(s);
      if (s.allowed) onReady(); else setStep('plans');
    } catch (x) { setMsg(x.message); } finally { setBusy(false); }
  }

  async function startPay() {
    setMsg(''); setBusy(true);
    try {
      const r = await api.pay(plan, `+254${phone}`);
      setStep('waiting');
      const t0 = Date.now();
      clearInterval(timer.current);
      timer.current = setInterval(async () => {
        try {
          const p = await api.payment(r.payment_id);
          if (p.status === 'SUCCESS') { clearInterval(timer.current); setSt(await api.billingStatus()); setStep('done'); }
          else if (p.status !== 'PENDING') { clearInterval(timer.current); setMsg(p.message); setStep('failed'); }
          else if (Date.now() - t0 > 120000) { clearInterval(timer.current); setMsg('We have not received a confirmation yet. If money left your account, your ads will be unlocked automatically once Safaricom confirms.'); setStep('failed'); }
        } catch { /* keep trying */ }
      }, 3000);
    } catch (x) { setMsg(x.message); } finally { setBusy(false); }
  }

  const steps = {
    phone: (
      <form onSubmit={savePhone} className="space-y-3">
        <h2 className="text-xl font-extrabold text-brand-dark">Add your phone number</h2>
        <p className="text-sm text-ink/70">Buyers can reach you on it, and it is used for M-Pesa payments.</p>
        <PhoneInput value={phone} onChange={setPhone} />
        {msg && <p role="alert" className="text-sm text-red-700">{msg}</p>}
        <button disabled={busy || !valid(phone)} className={btn}>Save and continue</button>
      </form>
    ),
    plans: (
      <div className="space-y-3">
        <h2 className="text-xl font-extrabold text-brand-dark">Unlock more ads</h2>
        <p className="text-sm text-ink/70">You have used {st.ads_posted} of your {st.free_limit + st.paid_ads} ads. Choose a plan to keep posting.</p>
        {['PACK', 'UNLIMITED'].map((id) => {
          const p = plans[id], on = plan === id;
          return (
            <button type="button" key={id} onClick={() => setPlan(id)} aria-pressed={on} className={`flex w-full items-center gap-3 rounded-xl border-2 p-3 text-left ${on ? 'border-brand bg-brand-tint' : 'border-black/10'}`}>
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand text-white">{id === 'PACK' ? <Zap className="size-5" /> : <InfinityIcon className="size-5" />}</span>
              <span className="flex-1"><b className="block">{id === 'PACK' ? `${p.ads} more ads` : 'Unlimited ads'}</b><span className="text-sm text-ink/70">{id === 'PACK' ? `Post up to ${p.ads} extra ads` : 'Post as many ads as you like'}</span></span>
              <b className="text-lg text-brand-dark">{money(p.price)}</b>
            </button>
          );
        })}
        <label className="block text-sm font-semibold">M-Pesa number to pay with<div className="mt-1 font-normal"><PhoneInput value={phone} onChange={setPhone} /></div></label>
        {!st.payments_enabled && <p className="text-sm text-amber-700">Payments are being set up. Please try again later.</p>}
        {msg && <p role="alert" className="text-sm text-red-700">{msg}</p>}
        <button onClick={startPay} disabled={busy || !valid(phone) || !st.payments_enabled} className={btn}>Pay {money(plans[plan].price)} with M-Pesa</button>
      </div>
    ),
    waiting: (
      <div className="space-y-3 py-4 text-center">
        <LoaderCircle className="mx-auto size-10 animate-spin text-brand" />
        <h2 className="text-xl font-extrabold text-brand-dark">Check your phone</h2>
        <p className="text-sm">Enter your M-Pesa PIN to pay {money(plans[plan].price)}. This screen updates by itself.</p>
      </div>
    ),
    done: (
      <div className="space-y-3 py-4 text-center">
        <CircleCheck className="mx-auto size-12 text-brand" />
        <h2 className="text-xl font-extrabold text-brand-dark">Payment received</h2>
        <p className="text-sm">{st.unlimited ? 'You can now post unlimited ads.' : `You can now post ${st.remaining} more ads.`}</p>
        <button onClick={onReady} className={btn}>Post an ad</button>
      </div>
    ),
    failed: (
      <div className="space-y-3 py-4 text-center">
        <CircleAlert className="mx-auto size-12 text-amber-600" />
        <h2 className="text-xl font-extrabold text-brand-dark">Payment not completed</h2>
        <p className="text-sm">{msg}</p>
        <button onClick={() => { setMsg(''); setStep('plans'); }} className={btn}>Try again</button>
      </div>
    ),
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-4" role="dialog" aria-modal="true">
      <div className="sheet-up max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-2xl bg-white p-4 sm:rounded-2xl">
        <button onClick={onClose} aria-label="Close" className="mb-1 ml-auto block rounded-full p-1.5 hover:bg-gray-100"><X className="size-5" /></button>
        {steps[step]}
      </div>
    </div>
  );
}

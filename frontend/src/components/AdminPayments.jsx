import { useEffect, useState } from 'react';
import { api } from '../api.js';
const money = (n) => `KSh ${Number(n || 0).toLocaleString()}`;
const Stat = ({ label, value }) => (<div className="rounded-xl bg-white p-4 ring-1 ring-black/5"><p className="text-sm text-ink/70">{label}</p><p className="text-2xl font-extrabold text-brand-dark">{value}</p></div>);

export default function AdminPayments() {
  const [d, setD] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => { api.adminPayments().then(setD).catch((e) => setErr(e.message)); }, []);
  if (err) return <p role="alert" className="py-10 text-red-700">{err}</p>;
  if (!d) return <p className="py-10">Loading…</p>;
  return (
    <section className="space-y-4 py-6">
      <h1 className="text-2xl font-extrabold text-brand-dark">Payments</h1>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Today" value={money(d.totals.today)} /><Stat label="Last 30 days" value={money(d.totals.last30)} />
        <Stat label="All time" value={money(d.totals.total)} /><Stat label="Paid orders" value={d.totals.paid_count} />
      </div>
      <div className="overflow-x-auto rounded-xl bg-white ring-1 ring-black/5">
        <table className="w-full text-sm">
          <thead><tr className="bg-brand-tint text-left"><th className="p-2">When</th><th className="p-2">User</th><th className="p-2">Plan</th><th className="p-2">Amount</th><th className="p-2">Status</th><th className="p-2">M-Pesa receipt</th></tr></thead>
          <tbody>
            {d.rows.length === 0 && <tr><td className="p-3" colSpan={6}>No payments yet.</td></tr>}
            {d.rows.map((r) => (
              <tr key={r.id} className="border-t border-black/5">
                <td className="p-2">{new Date(r.created_at).toLocaleString()}</td>
                <td className="p-2">{r.full_name}<span className="block text-xs text-ink/60">{r.phone}</span></td>
                <td className="p-2">{r.plan === 'PACK' ? 'Ad pack' : 'Unlimited'}</td><td className="p-2">{money(r.amount)}</td>
                <td className="p-2">{r.status}</td><td className="p-2 font-mono text-xs">{r.mpesa_receipt || '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

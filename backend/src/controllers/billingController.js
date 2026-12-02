import { timingSafeEqual } from 'node:crypto';
import { pool, query } from '../config/db.js';
import { normalizePhone } from '../utils/phone.js';
import { cfg } from '../utils/limits.js';
import { mpesaConfigured, stkPush, stkQuery } from '../utils/mpesa.js';

const wrap = (fn) => async (req, res, next) => { try { await fn(req, res); } catch (e) { next(e); } };
const queried = new Map();

const plansOf = () => { const c = cfg(); return [{ id: 'PACK', price: c.pricePack, ads: c.packAds }, { id: 'UNLIMITED', price: c.priceUnlimited }]; };
const FRIENDLY = { 1: 'Your M-Pesa balance is too low.', 1032: 'You cancelled the payment.', 1037: 'The M-Pesa prompt timed out. Please try again.', 2001: 'Wrong M-Pesa PIN. Please try again.' };
const friendly = (code, desc) => FRIENDLY[code] || desc || 'The payment did not go through. Please try again.';

async function statusFor(uid) {
  const { rows: [u] } = await query('SELECT is_admin, unlimited, paid_ads, ads_posted, phone_number FROM users WHERE id=$1', [uid]);
  const c = cfg(), free = u.is_admin || u.unlimited, limit = c.free + u.paid_ads;
  return { allowed: free || u.ads_posted < limit, needs_phone: !u.phone_number, ads_posted: u.ads_posted, free_limit: c.free, paid_ads: u.paid_ads,
    unlimited: free, is_admin: u.is_admin, remaining: free ? null : Math.max(0, limit - u.ads_posted), phone: u.phone_number, plans: plansOf(), payments_enabled: mpesaConfigured() };
}
export const status = wrap(async (req, res) => res.json(await statusFor(req.user.id)));

export const setPhone = wrap(async (req, res) => {
  const phone = normalizePhone(req.body.phone_number);
  if (!phone) return res.status(400).json({ error: 'Enter a valid Kenyan phone number.' });
  try { await query('UPDATE users SET phone_number=$2 WHERE id=$1 AND phone_number IS NULL', [req.user.id, phone]); }
  catch (e) { if (e.code === '23505') return res.status(409).json({ error: 'That phone number is already used by another account.' }); throw e; }
  res.json({ phone_number: phone });
});

// Credits a payment exactly once. Used by the Safaricom callback and by the fallback query.
async function settle(checkoutId, { code, desc, amount, receipt }) {
  if (code === 0) {
    const c = await pool.connect();
    try {
      await c.query('BEGIN');
      const { rows: [p] } = await c.query(
        `UPDATE payments SET status='SUCCESS', result_code=0, result_desc=$2, mpesa_receipt=$3, completed_at=now()
         WHERE checkout_request_id=$1 AND status='PENDING' AND ($4::int IS NULL OR amount=$4::int) RETURNING *`, [checkoutId, desc, receipt, amount]);
      if (p) {
        if (p.plan === 'UNLIMITED') await c.query('UPDATE users SET unlimited=true WHERE id=$1', [p.user_id]);
        else await c.query('UPDATE users SET paid_ads = paid_ads + $2 WHERE id=$1', [p.user_id, p.ads || 0]);
      } else console.warn('Payment not credited (unknown, already settled, or amount mismatch):', checkoutId);
      await c.query('COMMIT');
    } catch (e) { await c.query('ROLLBACK'); throw e; } finally { c.release(); }
  } else {
    await query(`UPDATE payments SET status = CASE WHEN $2::int = 1032 THEN 'CANCELLED' ELSE 'FAILED' END, result_code=$2::int, result_desc=$3, completed_at=now()
                 WHERE checkout_request_id=$1 AND status='PENDING'`, [checkoutId, code, desc]);
  }
}


// Builds the address Safaricom calls back. Fixes common typing mistakes in the variables.
function callbackFor() {
  const secret = (process.env.MPESA_CALLBACK_SECRET || '').trim();
  if (!/^[A-Za-z0-9_-]{16,}$/.test(secret)) {
    console.error('MPESA_CALLBACK_SECRET must be 16+ plain letters or numbers (no spaces or brackets).');
    throw Object.assign(new Error('Payments are not set up correctly yet.'), { status: 503 });
  }
  const full = (process.env.MPESA_CALLBACK_URL || '').trim().replace(/^["']|["']$/g, '');
  if (full) return full;
  let base = (process.env.PUBLIC_API_URL || '').trim().replace(/^["']|["']$/g, '').replace(/\/+$/, '');
  if (!/^https?:\/\//i.test(base)) base = 'https://' + base;
  base = base.replace(/^http:\/\//i, 'https://').replace(/\/api$/i, '');
  return `${base}/api/billing/hook/${secret}`;
}

export const pay = wrap(async (req, res) => {
  if (!mpesaConfigured()) return res.status(503).json({ error: 'Payments are not set up yet. Please try again later.' });
  const plan = req.body.plan;
  if (!['PACK', 'UNLIMITED'].includes(plan)) return res.status(400).json({ error: 'Choose a plan.' });
  const phone = normalizePhone(req.body.phone);
  if (!phone) return res.status(400).json({ error: 'Enter a valid Safaricom number.' });
  const uid = req.user.id;
  if ((await statusFor(uid)).unlimited) return res.status(400).json({ error: 'You already have unlimited ads.' });
  const { rows: [{ n }] } = await query("SELECT COUNT(*)::int AS n FROM payments WHERE user_id=$1 AND created_at > now() - interval '10 minutes'", [uid]);
  if (n >= 3) return res.status(429).json({ error: 'Too many payment attempts. Wait a few minutes and try again.' });
  const { rows: [again] } = await query("SELECT id FROM payments WHERE user_id=$1 AND plan=$2 AND status='PENDING' AND created_at > now() - interval '90 seconds' ORDER BY created_at DESC LIMIT 1", [uid, plan]);
  if (again) return res.json({ payment_id: again.id });

  const c = cfg();
  const amount = plan === 'UNLIMITED' ? c.priceUnlimited : c.pricePack;
  const ads = plan === 'PACK' ? c.packAds : null;
  const callbackUrl = callbackFor();
  let r;
  try { r = await stkPush({ phone: phone.slice(1), amount, reference: 'KYUMart', desc: plan === 'PACK' ? 'Ad pack' : 'Unlimited', callbackUrl }); }
  catch (e) { console.error('STK push failed:', e.message, e.daraja?.errorCode || '', '| callback sent:', callbackUrl.replace(/\/hook\/.+$/, '/hook/<secret>')); return res.status(502).json({ error: 'Could not start the M-Pesa payment. Check the number and try again.' }); }
  const { rows: [p] } = await query('INSERT INTO payments (user_id, plan, amount, ads, phone, merchant_request_id, checkout_request_id) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id',
    [uid, plan, amount, ads, phone, r.MerchantRequestID, r.CheckoutRequestID]);
  res.status(201).json({ payment_id: p.id });
});

export const getPayment = wrap(async (req, res) => {
  let { rows: [p] } = await query('SELECT * FROM payments WHERE id=$1 AND user_id=$2', [req.params.id, req.user.id]);
  if (!p) return res.status(404).json({ error: 'Payment not found.' });
  if (p.status === 'PENDING' && Date.now() - new Date(p.created_at) > 15000 && Date.now() - (queried.get(p.id) || 0) > 8000) {
    queried.set(p.id, Date.now());
    try {
      const q = await stkQuery(p.checkout_request_id);
      if (!q.pending) { await settle(p.checkout_request_id, { code: q.code, desc: q.desc, amount: p.amount, receipt: null }); ({ rows: [p] } = await query('SELECT * FROM payments WHERE id=$1', [p.id])); }
    } catch (e) { /* still waiting for the customer or for Safaricom */ }
  }
  res.json({ status: p.status, message: p.status === 'SUCCESS' ? 'Payment received.' : friendly(p.result_code, p.result_desc) });
});

// Safaricom calls this after the customer pays or cancels. The secret in the address is the only thing protecting it.
export const hook = async (req, res) => {
  const secret = process.env.MPESA_CALLBACK_SECRET || '', given = String(req.params.secret || '');
  const ok = secret.length >= 16 && given.length === secret.length && timingSafeEqual(Buffer.from(given), Buffer.from(secret));
  if (!ok) return res.status(404).json({ error: 'Not found.' });
  res.json({ ResultCode: 0, ResultDesc: 'Accepted' });
  try {
    const cb = req.body?.Body?.stkCallback;
    if (!cb?.CheckoutRequestID) return;
    const items = Object.fromEntries((cb.CallbackMetadata?.Item || []).map((i) => [i.Name, i.Value]));
    const code = Number(cb.ResultCode);
    const amount = items.Amount != null ? Math.round(Number(items.Amount)) : null;
    if (code === 0 && amount == null) return console.warn('Success callback without an amount ignored:', cb.CheckoutRequestID);
    await settle(cb.CheckoutRequestID, { code, desc: cb.ResultDesc, amount, receipt: items.MpesaReceiptNumber || null });
  } catch (e) { console.error('Callback handling failed:', e.message); }
};

export const adminPayments = wrap(async (req, res) => {
  const [t, rows] = await Promise.all([
    query(`SELECT COALESCE(SUM(amount) FILTER (WHERE status='SUCCESS'),0)::int AS total,
      COALESCE(SUM(amount) FILTER (WHERE status='SUCCESS' AND completed_at >= date_trunc('day', now() AT TIME ZONE 'Africa/Nairobi') AT TIME ZONE 'Africa/Nairobi'),0)::int AS today,
      COALESCE(SUM(amount) FILTER (WHERE status='SUCCESS' AND completed_at > now() - interval '30 days'),0)::int AS last30,
      COUNT(*) FILTER (WHERE status='SUCCESS')::int AS paid_count FROM payments`),
    query(`SELECT p.id, p.plan, p.amount, p.phone, p.status, p.mpesa_receipt, p.result_desc, p.created_at, u.full_name, u.email
           FROM payments p JOIN users u ON u.id = p.user_id ORDER BY p.created_at DESC LIMIT 200`),
  ]);
  res.json({ totals: t.rows[0], rows: rows.rows });
});

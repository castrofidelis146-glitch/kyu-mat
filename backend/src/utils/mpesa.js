// Safaricom Daraja: STK Push (Lipa na M-Pesa Online)
const BASE = () => (process.env.MPESA_ENV === 'sandbox' ? 'https://sandbox.safaricom.co.ke' : 'https://api.safaricom.co.ke');
export const mpesaConfigured = () =>
  ['MPESA_CONSUMER_KEY', 'MPESA_CONSUMER_SECRET', 'MPESA_SHORTCODE', 'MPESA_PASSKEY', 'MPESA_CALLBACK_SECRET', 'PUBLIC_API_URL'].every((k) => process.env[k]);

let tok = { v: null, exp: 0 };
async function token() {
  if (tok.v && Date.now() < tok.exp) return tok.v;
  const auth = Buffer.from(`${process.env.MPESA_CONSUMER_KEY}:${process.env.MPESA_CONSUMER_SECRET}`).toString('base64');
  const r = await fetch(`${BASE()}/oauth/v1/generate?grant_type=client_credentials`, { headers: { Authorization: `Basic ${auth}` } });
  if (!r.ok) throw new Error(`M-Pesa auth failed (${r.status})`);
  const j = await r.json();
  tok = { v: j.access_token, exp: Date.now() + (Number(j.expires_in || 3599) - 60) * 1000 };
  return tok.v;
}
const stamp = () => new Date(Date.now() + 3 * 3600 * 1000).toISOString().replace(/\D/g, '').slice(0, 14); // Nairobi time
const pass = (ts) => Buffer.from(`${process.env.MPESA_SHORTCODE}${process.env.MPESA_PASSKEY}${ts}`).toString('base64');

async function post(path, body) {
  const r = await fetch(BASE() + path, { method: 'POST', headers: { Authorization: `Bearer ${await token()}`, 'content-type': 'application/json' }, body: JSON.stringify(body) });
  let data = {}; try { data = await r.json(); } catch {}
  return { ok: r.ok, data };
}

export async function stkPush({ phone, amount, reference, desc, callbackUrl }) {
  const ts = stamp();
  const { ok, data } = await post('/mpesa/stkpush/v1/processrequest', {
    BusinessShortCode: process.env.MPESA_SHORTCODE, Password: pass(ts), Timestamp: ts,
    TransactionType: process.env.MPESA_TXN_TYPE || 'CustomerPayBillOnline', Amount: amount,
    PartyA: phone, PartyB: process.env.MPESA_PARTYB || process.env.MPESA_SHORTCODE, PhoneNumber: phone,
    CallBackURL: callbackUrl, AccountReference: reference, TransactionDesc: desc,
  });
  if (!ok || String(data.ResponseCode) !== '0') throw Object.assign(new Error(data.errorMessage || data.ResponseDescription || 'M-Pesa request failed'), { daraja: data });
  return data;
}

export async function stkQuery(checkoutId) {
  const ts = stamp();
  const { data } = await post('/mpesa/stkpushquery/v1/query', { BusinessShortCode: process.env.MPESA_SHORTCODE, Password: pass(ts), Timestamp: ts, CheckoutRequestID: checkoutId });
  if (data.ResultCode === undefined || data.ResultCode === '') return { pending: true };
  return { pending: false, code: Number(data.ResultCode), desc: data.ResultDesc };
}

const n = (k, d) => { const raw = process.env[k]; const v = Number(raw); return raw !== undefined && raw !== '' && Number.isFinite(v) && v >= 0 ? v : d; };
export const cfg = () => ({ free: n('FREE_ADS', 5), packAds: n('PACK_ADS', 50), pricePack: n('PRICE_PACK', 100), priceUnlimited: n('PRICE_UNLIMITED', 500) });

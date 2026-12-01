import { OAuth2Client } from 'google-auth-library';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { randomBytes } from 'node:crypto';
import { query } from '../config/db.js';

const client = process.env.GOOGLE_CLIENT_ID ? new OAuth2Client(process.env.GOOGLE_CLIENT_ID) : null;

export const googleLogin = async (req, res, next) => {
  try {
    if (!client) return res.status(503).json({ error: 'Google sign-in is not set up yet.' });
    const ticket = await client.verifyIdToken({ idToken: String(req.body.credential || ''), audience: process.env.GOOGLE_CLIENT_ID }).catch(() => null);
    const p = ticket?.getPayload();
    if (!p?.email || !p.email_verified) return res.status(401).json({ error: 'Google sign-in failed. Please try again.' });
    const email = p.email.toLowerCase();
    let { rows: [u] } = await query('SELECT * FROM users WHERE email = $1', [email]);
    if (u?.is_banned) return res.status(403).json({ error: 'This account has been suspended.' });
    if (!u) {
      ({ rows: [u] } = await query(
        'INSERT INTO users (full_name, email, phone_number, password_hash, profile_image_url) VALUES ($1,$2,NULL,$3,$4) RETURNING *',
        [(p.name || email.split('@')[0]).slice(0, 80), email, await bcrypt.hash(randomBytes(24).toString('hex'), 10), p.picture || null]));
    }
    const { password_hash, ...user } = u;
    res.json({ user, token: jwt.sign({ id: u.id }, process.env.JWT_SECRET, { expiresIn: '7d' }) });
  } catch (e) { next(e); }
};

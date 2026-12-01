import { useEffect, useRef } from 'react';
import { api, session } from '../api.js';

const ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;
let loading = null;
const load = () => loading || (loading = new Promise((ok, fail) => {
  if (window.google?.accounts?.id) return ok();
  const s = document.createElement('script');
  s.src = 'https://accounts.google.com/gsi/client'; s.async = true; s.defer = true;
  s.onload = ok; s.onerror = () => { loading = null; fail(new Error('Could not load Google sign-in.')); };
  document.head.appendChild(s);
}));

export default function GoogleButton({ onDone, onError }) {
  const box = useRef(null);
  useEffect(() => {
    if (!ID) return;
    let dead = false;
    load().then(() => {
      if (dead || !box.current) return;
      window.google.accounts.id.initialize({
        client_id: ID,
        callback: async (r) => {
          try { const data = await api.googleLogin(r.credential); session.save(data); onDone(data.user); }
          catch (e) { onError?.(e.message); }
        },
      });
      window.google.accounts.id.renderButton(box.current, { type: 'standard', theme: 'outline', size: 'large', text: 'continue_with', shape: 'rectangular', logo_alignment: 'center', width: Math.max(220, Math.min(360, box.current.offsetWidth || 300)) });
    }).catch((e) => onError?.(e.message));
    return () => { dead = true; };
  }, []);
  if (!ID) return null;
  return <div ref={box} className="flex min-h-10 justify-center" />;
}

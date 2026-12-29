// Contact form API. Runs on Vercel and needs the RESEND_API_KEY environment variable.
// Emails each submission to Sulagna. Nothing is stored here, and personal details are never logged.
const TO = 'sulagna.sasmal@gmail.com';
const FROM = 'Portfolio contact form <onboarding@resend.dev>'; // Resend's shared sender. It can only email the account owner.

const ALLOWED_ORIGINS = [
  /^https:\/\/(www\.)?sulagnasasmal\.com$/,
  /^https:\/\/sulagnasasmal-site[a-z0-9-]*\.vercel\.app$/,
  /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/
];
const REASONS = ['', 'A job or contract', 'Working together', 'A question about my work', 'Something else'];
const LIMITS = { name: 100, email: 254, reason: 40, message: 2000, website: 200 };
const EMAIL = /^[^\s@<>(),;:"\\[\]]+@[^\s@<>(),;:"\\[\]]+\.[^\s@<>(),;:"\\[\]]{2,}$/;

// A basic limit per visitor. Each server copy keeps its own count, so Resend's daily cap is the final stop.
const MAX_SENDS = 3;
const WINDOW_MS = 10 * 60 * 1000;
const recent = new Map();
function tooMany(visitor) {
  const now = Date.now();
  for (const [key, times] of recent) {
    if (now - times[times.length - 1] > WINDOW_MS) recent.delete(key);
  }
  const times = (recent.get(visitor) || []).filter(t => now - t < WINDOW_MS);
  if (times.length >= MAX_SENDS) return true;
  recent.set(visitor, [...times, now]);
  return false;
}

// Returns the cleaned fields, or null if anything is the wrong type, too long or not allowed.
function clean(body) {
  if (!body || typeof body !== 'object') return null;
  const out = {};
  for (const [field, max] of Object.entries(LIMITS)) {
    const value = body[field] ?? '';
    if (typeof value !== 'string' || value.length > max) return null;
    out[field] = value.trim();
  }
  out.name = out.name.replace(/[\u0000-\u001f\u007f]+/g, ' ');
  return EMAIL.test(out.email) && REASONS.includes(out.reason) ? out : null;
}

module.exports = async function handler(req, res) {
  const origin = req.headers.origin || '';
  const allowed = ALLOWED_ORIGINS.some(rule => rule.test(origin));
  res.setHeader('Vary', 'Origin');
  res.setHeader('Cache-Control', 'no-store');
  if (allowed) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  }

  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  if (!allowed) return res.status(403).json({ error: 'Not allowed' });

  let body;
  try { body = req.body; } catch { body = null; } // Vercel throws here when the JSON is broken
  const form = clean(body);
  if (!form) return res.status(400).json({ error: 'Invalid form' });
  if (form.website) return res.status(200).json({ ok: true }); // Only bots fill in the hidden field

  if (!process.env.RESEND_API_KEY) {
    console.error('RESEND_API_KEY is not set');
    return res.status(503).json({ error: 'Unavailable' });
  }
  if (tooMany(req.headers['x-real-ip'] || 'unknown')) return res.status(429).json({ error: 'Too many messages' });

  try {
    const sent = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.RESEND_API_KEY}`
      },
      body: JSON.stringify({
        from: FROM,
        to: [TO],
        reply_to: form.email,
        subject: `Portfolio: message from ${form.name || form.email}`,
        text: `Name: ${form.name || 'Not given'}\nEmail: ${form.email}\nReason: ${form.reason || 'Not given'}\n\n${form.message || 'No message'}`
      }),
      signal: AbortSignal.timeout(8000)
    });
    if (!sent.ok) throw new Error(`Resend HTTP ${sent.status}`);
    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error('Contact form failed:', err.message);
    return res.status(503).json({ error: 'Unavailable' });
  }
};

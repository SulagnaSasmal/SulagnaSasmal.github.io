// Comments on travel stories. Runs on Vercel and needs the RESEND_API_KEY environment variable.
// Emails each comment to Sulagna, who adds the approved ones to data/comments in the travel repository.
// Nothing is stored here, and comments are never logged.
const { makeLimit, oneLine, sendEmail } = require('./_shared');

const ALLOWED_ORIGINS = [
  /^https:\/\/(www\.)?sulagnasasmal\.com$/,
  /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/
];
const LIMITS = { name: 60, comment: 2000, page: 120, website: 200 };
const PAGE = /^\/travel\/[a-z0-9-]+\/$/;

// Resend's daily cap is the final stop.
const tooMany = makeLimit(3, 10 * 60 * 1000);

// Returns the cleaned fields, or null if anything is missing, the wrong type, too long or not allowed.
function clean(body) {
  if (!body || typeof body !== 'object') return null;
  const out = {};
  for (const [field, max] of Object.entries(LIMITS)) {
    const value = body[field] ?? '';
    if (typeof value !== 'string' || value.length > max) return null;
    out[field] = value.trim();
  }
  out.name = oneLine(out.name);
  return out.name && out.comment && PAGE.test(out.page) ? out : null;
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
  if (!form) return res.status(400).json({ error: 'Invalid comment' });
  if (form.website) return res.status(200).json({ ok: true }); // Only bots fill in the hidden field

  if (!process.env.RESEND_API_KEY) {
    console.error('RESEND_API_KEY is not set');
    return res.status(503).json({ error: 'Unavailable' });
  }
  if (tooMany(req.headers['x-real-ip'] || 'unknown')) return res.status(429).json({ error: 'Too many comments' });

  try {
    await sendEmail({
      from: 'The Window Seat',
      subject: `Comment to approve: ${form.name}`,
      text: `Name: ${form.name}\nStory: https://sulagnasasmal.com${form.page}\n\n${form.comment}\n\n---\nThis comment isn't on the site. It only appears if you approve it.`,
      timeout: 8000
    });
    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error('Comment failed:', err.message);
    return res.status(503).json({ error: 'Unavailable' });
  }
};

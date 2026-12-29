// Shared by chat.js and contact.js: a limit per visitor, and email to Sulagna through Resend.
const TO = 'sulagna.sasmal@gmail.com';

// Each server copy keeps its own count, so this slows abuse down but isn't exact.
function makeLimit(max, windowMs) {
  const recent = new Map();
  return function tooMany(key) {
    const now = Date.now();
    for (const [k, times] of recent) {
      if (now - times[times.length - 1] > windowMs) recent.delete(k);
    }
    const times = (recent.get(key) || []).filter(t => now - t < windowMs);
    if (times.length >= max) return true;
    recent.set(key, [...times, now]);
    return false;
  };
}

const oneLine = text => text.replace(/[\u0000-\u001f\u007f]+/g, ' ').trim();

// Sends plain text only, so nothing a visitor types can become a live page element.
async function sendEmail({ from, subject, text, replyTo, timeout }) {
  const sent = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${process.env.RESEND_API_KEY}`
    },
    body: JSON.stringify({
      from: `${from} <onboarding@resend.dev>`, // Resend's shared sender. It can only email the account owner.
      to: [TO],
      ...(replyTo && { reply_to: replyTo }),
      subject: oneLine(subject),
      text
    }),
    signal: AbortSignal.timeout(timeout)
  });
  if (!sent.ok) throw new Error(`Resend HTTP ${sent.status}`);
}

module.exports = { makeLimit, oneLine, sendEmail };

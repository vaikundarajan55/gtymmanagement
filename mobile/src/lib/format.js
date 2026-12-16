// Formatting helpers shared by every screen (Indian locale, ₹)

export const inr = (v) => `₹${Number(v || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

const asDate = (v) => {
  if (!v) return null;
  // "2026-12-14" is a calendar date: read it as local midnight, not UTC
  const d = /^\d{4}-\d{2}-\d{2}$/.test(v) ? new Date(`${v}T00:00:00`) : new Date(v);
  return Number.isNaN(d.getTime()) ? null : d;
};

export const fmtDate = (v, opts = { day: 'numeric', month: 'short', year: 'numeric' }) => asDate(v)?.toLocaleDateString('en-IN', opts) || '—';
export const fmtDay = (v) => fmtDate(v, { weekday: 'short', day: 'numeric', month: 'short' });
export const fmtDateTime = (v) => asDate(v)?.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) || '—';

// Local YYYY-MM-DD (for API date fields)
export const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const toDateInput = (v) => {
  const d = asDate(v);
  return d ? ymd(d) : '';
};

export const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

// "6:30 PM" → minutes after midnight
export const slotMinutes = (s) => {
  const m = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(String(s));
  return m ? ((+m[1] % 12) + (m[3].toUpperCase() === 'PM' ? 12 : 0)) * 60 + +m[2] : 0;
};

export const METHOD_LABEL = { upi: 'UPI', card: 'Card', netbanking: 'Net Banking', wallet: 'Wallet', emi: 'EMI', paylater: 'Pay Later', cardless_emi: 'Cardless EMI' };

// Rupees in words for invoices (Indian numbering: crore, lakh, thousand)
const ONES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
const below1000 = (n) => {
  const h = Math.floor(n / 100), r = n % 100;
  const rest = r < 20 ? ONES[r] : `${TENS[Math.floor(r / 10)]}${r % 10 ? ` ${ONES[r % 10]}` : ''}`;
  return [h ? `${ONES[h]} Hundred` : '', rest].filter(Boolean).join(' ');
};
export const inWords = (amount) => {
  let n = Math.floor(amount);
  const paise = Math.round((amount - n) * 100);
  const parts = [];
  for (const [div, name] of [[10000000, 'Crore'], [100000, 'Lakh'], [1000, 'Thousand']]) {
    if (n >= div) { parts.push(`${below1000(Math.floor(n / div))} ${name}`); n %= div; }
  }
  if (n) parts.push(below1000(n));
  return `Rupees ${parts.join(' ') || 'Zero'}${paise ? ` and ${below1000(paise)} Paise` : ''} Only`;
};

// Indian numbers without a country code get +91 for WhatsApp links
export const waNumber = (phone) => {
  const digits = String(phone || '').replace(/\D/g, '');
  return digits.length === 10 ? `91${digits}` : digits;
};

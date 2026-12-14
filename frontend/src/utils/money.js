// Rupees in words for the invoice footer (Indian numbering: crore, lakh, thousand)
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

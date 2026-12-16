import { Platform } from 'react-native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { fmtDate, fmtDateTime, inr, inWords, METHOD_LABEL } from './format';
import { planValidity } from '../data/site';
import { BRAND, C } from './theme';

// Invoices and list exports are rendered as HTML, printed to a PDF file and opened in
// the share sheet (save to Files, WhatsApp, email, print...).

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const BASE_CSS = `
  * { box-sizing: border-box; }
  body { font-family: -apple-system, Roboto, 'Segoe UI', Arial, sans-serif; color: #0f172a; margin: 0; padding: 28px; font-size: 12px; }
  .bar { height: 6px; background: linear-gradient(90deg, ${BRAND.join(', ')}); border-radius: 4px; margin-bottom: 20px; -webkit-print-color-adjust: exact; }
  .head { display: flex; justify-content: space-between; gap: 20px; }
  .gym { font-size: 20px; font-weight: 800; }
  .muted { color: #64748b; }
  .title { font-size: 24px; font-weight: 800; text-align: right; letter-spacing: -0.5px; }
  .paid { display: inline-block; background: #d1fae5; color: #047857; padding: 3px 10px; border-radius: 99px; font-weight: 800; font-size: 11px; -webkit-print-color-adjust: exact; }
  .parties { display: flex; justify-content: space-between; gap: 20px; background: ${C.bg}; border-radius: 12px; padding: 14px; margin-top: 20px; -webkit-print-color-adjust: exact; }
  .cap { font-size: 10px; font-weight: 800; letter-spacing: 1px; text-transform: uppercase; color: #64748b; }
  table { width: 100%; border-collapse: collapse; margin-top: 20px; }
  th { background: #0f172a; color: #fff; text-align: left; padding: 8px; font-size: 11px; -webkit-print-color-adjust: exact; }
  td { padding: 8px; border-bottom: 1px solid #e2e8f0; vertical-align: top; }
  .r { text-align: right; }
  .totals { margin-left: auto; width: 260px; margin-top: 14px; }
  .totals div { display: flex; justify-content: space-between; padding: 4px 0; }
  .grand { border-top: 2px solid #0f172a; font-weight: 800; font-size: 14px; }
  .foot { margin-top: 30px; padding-top: 12px; border-top: 1px solid #e2e8f0; color: #64748b; font-size: 10px; display: flex; justify-content: space-between; }
`;

const page = (title, body) => `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${esc(title)}</title>
<meta name="viewport" content="width=device-width, initial-scale=1"><style>${BASE_CSS}</style></head><body>${body}</body></html>`;

const gymBlock = (gym = {}) => `
  <div class="gym">${esc(gym.name || 'GymPro Fitness Centre')}</div>
  <div class="muted">${esc(gym.address)}</div>
  <div class="muted">${esc([gym.phone, gym.email].filter(Boolean).join(' · '))}</div>
  ${gym.gstin ? `<div><b>GSTIN: ${esc(gym.gstin)}</b></div>` : ''}`;

export async function sharePdf(html, filename = 'document') {
  if (Platform.OS === 'web') { await Print.printAsync({ html }); return; }
  const { uri } = await Print.printToFileAsync({ html });
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(uri, { mimeType: 'application/pdf', UTI: '.pdf', dialogTitle: filename });
  } else {
    await Print.printAsync({ uri });
  }
}

// Tax invoice for a paid website booking (classes + membership plans)
export function bookingInvoiceHtml(b) {
  const half = Math.round((Number(b.tax) / 2) * 100) / 100; // intra-state GST: CGST 9% + SGST 9%
  const validity = (it) => planValidity(it.plan || it.title, b.paid_at || b.created_at);
  const rows = (b.items || []).map((it, i) => {
    const v = it.item_type === 'plan' ? validity(it) : null;
    const desc = it.item_type === 'plan'
      ? `Gym membership${v ? ` · ${v.months} month${v.months > 1 ? 's' : ''}<br>Valid ${esc(fmtDate(v.start))} – ${esc(fmtDate(v.end))}` : ''}`
      : `Class session · ${esc(fmtDate(it.session_date))} ${esc(it.time_slot)}`;
    return `
    <tr><td>${i + 1}</td>
      <td><b>${esc(it.title)}</b><br><span class="muted">${desc}</span></td>
      <td>999723</td><td class="r">${it.qty}</td><td class="r">${inr(it.unit_price)}</td><td class="r"><b>${inr(it.amount)}</b></td></tr>`;
  }).join('');
  const plans = (b.items || []).filter((it) => it.item_type === 'plan').map(validity).filter(Boolean);
  const membershipBox = plans.length ? `
    <div style="margin-top:14px;padding:12px 14px;border:1px solid ${C.border};background:${C.soft};border-radius:10px">
      <b>Membership details</b>
      ${plans.map((v) => `<div>${esc(v.plan)} plan · <b>${esc(fmtDate(v.start))}</b> to <b>${esc(fmtDate(v.end))}</b> (${v.months} month${v.months > 1 ? 's' : ''})</div>`).join('')}
      <div class="muted">Show this invoice at the front desk to activate your membership card.</div>
    </div>` : '';
  return page(`Invoice INV-${b.booking_no}`, `
    <div class="bar"></div>
    <div class="head">
      <div>${gymBlock(b.gym)}</div>
      <div><div class="title">TAX INVOICE</div>
        <div class="r">Invoice no: <b>INV-${esc(b.booking_no)}</b></div>
        <div class="r">Invoice date: ${esc(fmtDate(b.paid_at))}</div>
        <div class="r">Booking no: ${esc(b.booking_no)}</div>
        <div class="r" style="margin-top:6px"><span class="paid">PAID</span></div></div>
    </div>
    <div class="parties">
      <div><div class="cap">Billed to</div><b>${esc(b.customer_name)}</b>
        ${b.billing_address ? `<div>${esc(b.billing_address)}</div>` : ''}<div>${esc(b.customer_email)}</div><div>${esc(b.customer_phone)}</div></div>
      <div class="r"><div class="cap">Payment</div>
        <b>${esc(METHOD_LABEL[b.payment_method] || b.payment_method || '—')} via ${b.gateway === 'dummy' ? 'GymPay (demo)' : 'Razorpay'}</b>
        <div class="muted">${esc(b.payment_id || b.razorpay_payment_id || '')}</div><div>${esc(fmtDateTime(b.paid_at))}</div></div>
    </div>
    <table><thead><tr><th>#</th><th>Description</th><th>SAC</th><th class="r">Qty</th><th class="r">Rate</th><th class="r">Amount</th></tr></thead><tbody>${rows}</tbody></table>
    ${membershipBox}
    <div style="display:flex;justify-content:space-between;gap:20px;margin-top:14px">
      <div style="max-width:300px"><b>Amount in words:</b><br>${esc(inWords(Number(b.total)))}</div>
      <div class="totals" style="margin-top:0">
        <div><span class="muted">Taxable value</span><b>${inr(b.subtotal)}</b></div>
        <div><span class="muted">CGST @ 9%</span><b>${inr(half)}</b></div>
        <div><span class="muted">SGST @ 9%</span><b>${inr(Number(b.tax) - half)}</b></div>
        <div class="grand"><span>Total paid</span><span>${inr(b.total)}</span></div>
      </div>
    </div>
    <div class="foot"><div>This is a computer-generated invoice and does not require a signature.<br>Thank you for training with ${esc(b.gym?.name || 'us')}!</div>
      <div class="r">SAC 999723: Physical well-being services<br>(sports &amp; fitness centres)</div></div>`);
}

// Invoice for a gym fee record (admin)
export function feeInvoiceHtml(inv) {
  const pct = Math.round(Number(inv.gst_rate || 0.18) * 50);
  const paid = inv.status === 'paid';
  return page(`Invoice ${inv.invoice_no}`, `
    <div class="bar"></div>
    <div class="head">
      <div>${gymBlock(inv.gym)}</div>
      <div><div class="title">${paid ? 'TAX INVOICE' : 'PROFORMA INVOICE'}</div>
        <div class="r">Invoice no: <b>${esc(inv.invoice_no)}</b></div>
        <div class="r">Invoice date: ${esc(fmtDate(inv.invoice_date))}</div>
        <div class="r" style="margin-top:6px"><span class="paid" style="${paid ? '' : 'background:#fef3c7;color:#b45309'}">${esc(String(inv.status || '').toUpperCase())}</span></div></div>
    </div>
    <div class="parties">
      <div><div class="cap">Billed to</div><b>${esc(inv.member_name)}</b>
        ${inv.member_address ? `<div>${esc(inv.member_address)}</div>` : ''}<div>${esc(inv.member_email || '')}</div><div>${esc(inv.member_phone || '')}</div>
        <div class="muted">Member ID: ${esc(inv.member_id)}</div></div>
      <div class="r"><div class="cap">Payment</div><b>${esc(inv.payment_mode || '—')}</b>
        <div>Paid on: ${esc(fmtDate(inv.paid_date))}</div>${inv.trainer_name ? `<div>Trainer: ${esc(inv.trainer_name)}</div>` : ''}</div>
    </div>
    <table><thead><tr><th>Description</th><th>SAC</th><th>Period</th><th class="r">Amount</th></tr></thead>
      <tbody><tr><td><b>${esc(inv.plan || 'Membership')} membership</b><br><span class="muted">Gym membership fee</span></td><td>999723</td>
        <td>${inv.valid_from ? `${esc(fmtDate(inv.valid_from))} – ${esc(fmtDate(inv.due_date))}` : esc(fmtDate(inv.due_date))}</td>
        <td class="r"><b>${inr(inv.taxable)}</b></td></tr></tbody></table>
    <div style="display:flex;justify-content:space-between;gap:20px;margin-top:14px">
      <div style="max-width:300px"><b>Amount in words:</b><br>${esc(inWords(Number(inv.total)))}</div>
      <div class="totals" style="margin-top:0">
        <div><span class="muted">Taxable value</span><b>${inr(inv.taxable)}</b></div>
        <div><span class="muted">CGST @ ${pct}%</span><b>${inr(inv.cgst)}</b></div>
        <div><span class="muted">SGST @ ${pct}%</span><b>${inr(inv.sgst)}</b></div>
        <div class="grand"><span>Total</span><span>${inr(inv.total)}</span></div>
      </div>
    </div>
    <div class="foot"><div>This is a computer-generated invoice and does not require a signature.</div><div class="r">GST inclusive</div></div>`);
}

// Simple table export of any list (columns: [{ label, value: (row) => string }])
export function tableHtml(title, subtitle, columns, rows) {
  const head = columns.map((c) => `<th>${esc(c.label)}</th>`).join('');
  const body = rows.map((r, i) => `<tr><td>${i + 1}</td>${columns.map((c) => `<td>${esc(c.value(r))}</td>`).join('')}</tr>`).join('');
  return page(title, `
    <div class="bar"></div>
    <div class="gym">${esc(title)}</div>
    <div class="muted">${esc(subtitle || '')} · ${rows.length} record${rows.length === 1 ? '' : 's'} · Generated ${esc(fmtDateTime(new Date()))}</div>
    <table><thead><tr><th>#</th>${head}</tr></thead><tbody>${body || `<tr><td colspan="${columns.length + 1}">No records</td></tr>`}</tbody></table>`);
}

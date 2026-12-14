import { useEffect, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { ArrowLeft, Printer, Loader2, Zap, CircleAlert } from 'lucide-react';
import api from '../../services/api';
import { inr } from '../../hooks/useSiteData';
import { inWords } from '../../utils/money';

const d = (v) => (v ? new Date(`${v}T00:00:00`).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—');
const STATUS = { paid: ['badge-success', 'Paid'], pending: ['badge-warn', 'Payment pending'], overdue: ['badge-danger', 'Overdue'] };

// Printable invoice for a membership plan fee recorded at the gym (admin Fees page).
// Rendered outside the admin layout so the whole page prints cleanly.
export default function FeeInvoice() {
  const { id } = useParams();
  const [inv, setInv] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get(`/fees/${id}/invoice`)
      .then(({ data }) => setInv(data))
      .catch((err) => setError(err.response?.data?.message || 'Could not load the invoice'));
  }, [id]);

  if (!localStorage.getItem('gym_token')) return <Navigate to="/admin/login" replace />;

  const shell = (children) => <div className="min-h-screen bg-[#f4f7fb] print:bg-white py-8 px-4">{children}</div>;
  if (error) {
    return shell(
      <div className="card max-w-md mx-auto text-center py-14">
        <CircleAlert className="w-10 h-10 mx-auto text-rose-500" />
        <p className="mt-3 font-semibold text-slate-800">{error}</p>
        <Link to="/admin/fees" className="btn-secondary mt-5">Back to fees</Link>
      </div>
    );
  }
  if (!inv) return shell(<div className="py-24 flex justify-center"><Loader2 className="w-8 h-8 animate-spin text-cyan-500" /></div>);

  const paid = inv.status === 'paid';
  const [badge, statusLabel] = STATUS[inv.status] || STATUS.pending;
  const pct = Math.round(inv.gst_rate * 50 * 100) / 100; // CGST and SGST are half the GST rate each
  const plan = inv.plan || 'Membership';

  return shell(
    <div className="max-w-4xl mx-auto space-y-5 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link to="/admin/fees" className="inline-flex items-center gap-2 text-sm font-semibold text-cyan-700"><ArrowLeft className="w-4 h-4" /> Fee records</Link>
        <button onClick={() => window.print()} className="btn-primary"><Printer className="w-4 h-4" /> Print / Save as PDF</button>
      </div>

      <article className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden print:border-0 print:shadow-none print:rounded-none">
        <div className="brand-gradient h-2 print:[print-color-adjust:exact]" />
        <div className="p-8 md:p-10">
          {/* Header */}
          <header className="flex flex-wrap justify-between gap-6">
            <div className="flex items-start gap-3">
              <span className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-600 via-cyan-500 to-emerald-500 flex items-center justify-center print:[print-color-adjust:exact]"><Zap className="w-6 h-6 text-white" /></span>
              <div>
                <p className="text-xl font-bold text-slate-900 font-[Space_Grotesk]">{inv.gym.name}</p>
                {inv.gym.address && <p className="text-sm text-slate-500 max-w-xs">{inv.gym.address}</p>}
                <p className="text-sm text-slate-500">{[inv.gym.phone, inv.gym.email].filter(Boolean).join(' · ')}</p>
                {inv.gym.gstin && <p className="text-sm font-semibold text-slate-700 mt-1">GSTIN: {inv.gym.gstin}</p>}
              </div>
            </div>
            <div className="text-right">
              <p className="text-3xl font-bold text-slate-900 font-[Space_Grotesk] tracking-tight">{paid ? 'TAX INVOICE' : 'PROFORMA INVOICE'}</p>
              <dl className="mt-2 text-sm">
                <div><dt className="inline text-slate-500">Invoice no: </dt><dd className="inline font-bold text-slate-900">{inv.invoice_no}</dd></div>
                <div><dt className="inline text-slate-500">Invoice date: </dt><dd className="inline font-semibold">{d(inv.invoice_date)}</dd></div>
                <div><dt className="inline text-slate-500">Member ID: </dt><dd className="inline font-semibold">M{String(inv.member_id).padStart(4, '0')}</dd></div>
              </dl>
              <span className={`mt-2 inline-block ${badge} print:[print-color-adjust:exact]`}>{statusLabel}</span>
            </div>
          </header>

          {/* Parties */}
          <div className="mt-8 grid sm:grid-cols-2 gap-6 rounded-2xl bg-[#f4f7fb] p-5 print:[print-color-adjust:exact]">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Billed to</p>
              <p className="mt-1 font-bold text-slate-900">{inv.member_name}</p>
              {inv.member_address && <p className="text-sm text-slate-600">{inv.member_address}</p>}
              {inv.member_email && <p className="text-sm text-slate-600">{inv.member_email}</p>}
              <p className="text-sm text-slate-600">{inv.member_phone}</p>
              {inv.trainer_name && <p className="text-sm text-slate-600 mt-1">Trainer: <span className="font-semibold text-slate-800">{inv.trainer_name}</span></p>}
            </div>
            <div className="sm:text-right">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Payment</p>
              {paid ? (
                <>
                  <p className="mt-1 font-semibold text-slate-900">{inv.payment_mode || 'Cash'} at the gym</p>
                  <p className="text-sm text-slate-600">Paid on {d(inv.paid_date)}</p>
                  {inv.receipt_no && <p className="text-sm text-slate-600">Receipt no: <span className="font-mono">{inv.receipt_no}</span></p>}
                </>
              ) : (
                <>
                  <p className="mt-1 font-semibold text-slate-900">Not paid yet</p>
                  {inv.due_date && <p className="text-sm text-slate-600">Please pay by {d(inv.due_date)}</p>}
                </>
              )}
            </div>
          </div>

          {/* Line */}
          <div className="mt-8 overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-sm">
              <thead>
                <tr className="th-gradient print:[print-color-adjust:exact]">
                  {['#', 'Description', 'SAC', 'Qty', 'Amount'].map((h, i) => <th key={h} className={`th-cell ${i >= 3 ? 'text-right' : ''}`}>{h}</th>)}
                </tr>
              </thead>
              <tbody>
                <tr className="border-t border-slate-100">
                  <td className="px-4 py-3 text-slate-500">1</td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-slate-900">{plan} Membership Plan</p>
                    <p className="text-xs text-slate-500">
                      {inv.valid_from && inv.due_date ? `Valid ${d(inv.valid_from)} – ${d(inv.due_date)}` : 'Gym membership'}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-slate-500">999723</td>
                  <td className="px-4 py-3 text-right">1</td>
                  <td className="px-4 py-3 text-right font-semibold text-slate-900">{inr(inv.taxable)}</td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Totals */}
          <div className="mt-6 flex flex-wrap justify-between gap-6">
            <p className="text-sm text-slate-600 max-w-sm"><span className="font-semibold text-slate-800">Amount in words:</span><br />{inWords(inv.total)}</p>
            <dl className="w-full sm:w-72 text-sm space-y-2">
              <div className="flex justify-between"><dt className="text-slate-500">Taxable value</dt><dd className="font-semibold">{inr(inv.taxable)}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-500">CGST @ {pct}%</dt><dd className="font-semibold">{inr(inv.cgst)}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-500">SGST @ {pct}%</dt><dd className="font-semibold">{inr(inv.sgst)}</dd></div>
              <div className="flex justify-between border-t-2 border-slate-900 pt-2">
                <dt className="font-bold text-slate-900">{paid ? 'Total paid' : 'Amount due'}</dt>
                <dd className="text-lg font-bold text-slate-900">{inr(inv.total)}</dd>
              </div>
            </dl>
          </div>

          <footer className="mt-10 pt-6 border-t border-slate-200 flex flex-wrap justify-between gap-4 text-xs text-slate-500">
            <p>This is a computer-generated invoice and does not require a signature.<br />Thank you for training with {inv.gym.name}!</p>
            <p className="text-right">SAC 999723: Physical well-being services<br />(sports & fitness centres)</p>
          </footer>
        </div>
      </article>
    </div>
  );
}

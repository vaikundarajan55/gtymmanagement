import { useEffect, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { ArrowLeft, Printer, Loader2, CircleAlert } from 'lucide-react';
import api from '../../services/api';
import BookingInvoiceDoc from '../../components/common/BookingInvoiceDoc';

// Admin copy of a website booking's tax invoice (plan and class bookings).
// Rendered outside the admin layout so the whole page prints cleanly.
export default function BookingInvoice() {
  const { id } = useParams();
  const [booking, setBooking] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get(`/bookings/${id}/invoice`)
      .then(({ data }) => setBooking(data))
      .catch((err) => setError(err.response?.data?.message || 'Could not load the invoice'));
  }, [id]);

  if (!localStorage.getItem('gym_token')) return <Navigate to="/admin/login" replace />;

  return (
    <div className="min-h-screen bg-[#f4f7fb] print:bg-white py-8 px-4">
      {error ? (
        <div className="card max-w-md mx-auto text-center py-14">
          <CircleAlert className="w-10 h-10 mx-auto text-rose-500" />
          <p className="mt-3 font-semibold text-slate-800">{error}</p>
          <Link to="/admin/bookings" className="btn-secondary mt-5">Back to bookings</Link>
        </div>
      ) : !booking ? (
        <div className="py-24 flex justify-center"><Loader2 className="w-8 h-8 animate-spin text-cyan-500" /></div>
      ) : (
        <div className="max-w-4xl mx-auto space-y-5 animate-fade-in">
          <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
            <Link to="/admin/bookings" className="inline-flex items-center gap-2 text-sm font-semibold text-cyan-700"><ArrowLeft className="w-4 h-4" /> Bookings</Link>
            <button onClick={() => window.print()} className="btn-primary"><Printer className="w-4 h-4" /> Print / Save as PDF</button>
          </div>
          <BookingInvoiceDoc booking={booking} />
        </div>
      )}
    </div>
  );
}

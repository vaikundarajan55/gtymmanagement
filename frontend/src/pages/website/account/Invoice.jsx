import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Printer, Loader2, CircleAlert } from 'lucide-react';
import { useMyBooking } from './BookingDetail';
import BookingInvoiceDoc from '../../../components/common/BookingInvoiceDoc';

export default function Invoice() {
  const { bookingNo } = useParams();
  const { booking: b, error } = useMyBooking(bookingNo);

  if (error) return <div className="card text-center py-14"><p className="font-semibold text-slate-800">{error}</p><Link to="/account/bookings" className="btn-secondary mt-5">Back to bookings</Link></div>;
  if (!b) return <div className="py-24 flex justify-center"><Loader2 className="w-8 h-8 animate-spin text-cyan-500" /></div>;
  if (b.status !== 'paid') {
    return (
      <div className="card text-center py-14">
        <CircleAlert className="w-10 h-10 mx-auto text-amber-500" />
        <p className="mt-3 font-semibold text-slate-800">An invoice is available once the booking is paid.</p>
        <Link to={`/payment/${b.public_id}`} className="btn-primary mt-5">Complete payment</Link>
      </div>
    );
  }

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link to={`/account/bookings/${b.booking_no}`} className="inline-flex items-center gap-2 text-sm font-semibold text-cyan-700"><ArrowLeft className="w-4 h-4" /> Booking details</Link>
        <button onClick={() => window.print()} className="btn-primary"><Printer className="w-4 h-4" /> Print / Save as PDF</button>
      </div>

      <BookingInvoiceDoc booking={b} />
    </div>
  );
}

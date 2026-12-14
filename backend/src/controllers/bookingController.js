import crypto from 'crypto';
import * as Booking from '../models/BookingModel.js';
import * as Class from '../models/ClassModel.js';
import * as Customer from '../models/CustomerModel.js';
import * as Gym from '../models/GymModel.js';
import { PLANS, GST_RATE, MAX_BOOKING_DAYS_AHEAD } from '../config/plans.js';
import * as razorpay from '../utils/razorpay.js';
import { fail, listParams, pickFields, isBadValueError } from '../utils/http.js';
import { notifyAdmins, publishSiteUpdate } from '../utils/realtime.js';
import { sendBookingEmails } from '../utils/mailer.js';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DUMMY_METHODS = ['upi', 'card', 'netbanking', 'wallet'];
// Bookings are created by customers at checkout; admins only change status/notes
const ADMIN_FIELDS = ['status', 'notes'];

const round2 = (n) => Math.round(n * 100) / 100;
const csvList = (csv) => String(csv || '').split(',').map((s) => s.trim()).filter(Boolean);
const localDate = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

// "6:30 PM" → minutes since midnight
const slotMinutes = (slot) => {
  const m = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(slot);
  if (!m) return null;
  return ((+m[1] % 12) + (m[3].toUpperCase() === 'PM' ? 12 : 0)) * 60 + +m[2];
};

// PAYMENT_MODE=dummy switches checkout to the built-in demo gateway (no real money moves)
const paymentMode = () => (process.env.PAYMENT_MODE === 'dummy' ? 'dummy' : 'razorpay');
const paymentsEnabled = () => paymentMode() === 'dummy' || razorpay.isConfigured();

/**
 * Helper: booking row by its unguessable public id (all columns)
 */
const findByPublicId = (publicId) => Booking.findByPublicId(publicId);

/**
 * Helper: booking as shown on the payment/confirmation pages, with its items.
 * Class duration/trainer power the confirmation page's session tickets and calendar links.
 */
const findPublic = async (publicId) => {
  const b = await Booking.findPublicByPublicId(publicId);
  if (!b) return null;

  const items = await Booking.findPublicItems(b.id);
  const { id, ...rest } = b;
  return { ...rest, items };
};

/**
 * Helper: public booking plus the Razorpay key the website needs to open checkout
 */
const loadPublic = async (publicId) => {
  const booking = await findPublic(publicId);
  if (!booking) throw fail(404, 'Booking not found');
  return { ...booking, razorpay_key_id: booking.gateway === 'razorpay' ? razorpay.publicKeyId() || null : null };
};

/**
 * Helper: seats already taken by paid bookings, keyed "classId|date|slot"
 */
const bookedSeats = async (classIds, dates) => {
  if (!classIds.length || !dates.length) return {};
  const rows = await Booking.bookedSeats(classIds, dates);
  return Object.fromEntries(rows.map((r) => [`${r.class_id}|${r.d}|${r.time_slot}`, Number(r.n)]));
};

/**
 * Helper: marks a booking paid
 */
const markPaid = (id, payment) => Booking.markPaid(id, payment);

/**
 * Helper: a paid booking takes seats. Tell admins, tell website tabs to refresh seat counts,
 * and email the confirmation to the customer and the office.
 */
const announcePaid = async (b) => {
  notifyAdmins('new_booking', { booking_no: b.booking_no, name: b.customer_name, total: Number(b.total) });
  publishSiteUpdate('availability');
  const full = await findPublic(b.public_id);
  if (full) sendBookingEmails(full);
};

/**
 * Helper: validates the cart against live prices/schedule/capacity and returns priced line items.
 * Throws an error with a .status for anything the customer must fix.
 */
const priceItems = async (items) => {
  if (!Array.isArray(items) || !items.length) throw fail(400, 'Your cart is empty');
  if (items.length > 20) throw fail(400, 'Too many items in one order');

  const classIds = [...new Set(items.filter((i) => i.type === 'class').map((i) => +i.class_id))];
  const classRows = await Class.findActiveByIds(classIds);
  const classes = Object.fromEntries(classRows.map((c) => [c.id, c]));

  const now = new Date();
  const today = localDate(now);
  const lastDay = localDate(new Date(now.getFullYear(), now.getMonth(), now.getDate() + MAX_BOOKING_DAYS_AHEAD));
  const nowMin = now.getHours() * 60 + now.getMinutes();

  const lines = [];
  const wanted = {}; // seats requested per session across the whole cart
  for (const it of items) {
    if (it.type === 'plan') {
      const plan = PLANS[it.plan];
      if (!plan) throw fail(400, `Unknown plan: ${it.plan}`);
      lines.push({ item_type: 'plan', class_id: null, plan: it.plan, title: `${it.plan} Membership`, session_date: null, time_slot: null, qty: 1, unit_price: plan.price });
      continue;
    }
    if (it.type !== 'class') throw fail(400, 'Invalid cart item');

    const cls = classes[+it.class_id];
    if (!cls) throw fail(400, 'A class in your cart is no longer available');
    const qty = Number.parseInt(it.qty, 10);
    if (!(qty >= 1 && qty <= 10)) throw fail(400, 'You can book 1 to 10 people per session');
    const date = String(it.date || '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date < today || date > lastDay)
      throw fail(400, `${cls.name}: choose a date within the next ${MAX_BOOKING_DAYS_AHEAD} days`);
    const weekday = DAYS[new Date(`${date}T00:00:00`).getDay()];
    if (!csvList(cls.days).includes(weekday)) throw fail(400, `${cls.name} does not run on ${weekday}`);
    if (!csvList(cls.time_slots).includes(it.time)) throw fail(400, `${cls.name} has no ${it.time} session`);
    if (date === today && slotMinutes(it.time) <= nowMin) throw fail(400, `${cls.name} at ${it.time} today has already started`);

    const key = `${cls.id}|${date}|${it.time}`;
    wanted[key] = (wanted[key] || 0) + qty;
    lines.push({ item_type: 'class', class_id: cls.id, plan: null, title: cls.name, session_date: date, time_slot: it.time, qty, unit_price: Number(cls.price), _key: key, _capacity: cls.capacity });
  }

  const keys = Object.keys(wanted);
  if (keys.length) {
    const booked = await bookedSeats([...new Set(keys.map((k) => +k.split('|')[0]))], [...new Set(keys.map((k) => k.split('|')[1]))]);
    for (const l of lines.filter((x) => x._key)) {
      const left = l._capacity - (booked[l._key] || 0);
      if (wanted[l._key] > left) throw fail(409, `${l.title} on ${l.session_date} at ${l.time_slot} has only ${Math.max(0, left)} spot(s) left`);
    }
  }

  return lines.map(({ _key, _capacity, ...l }) => ({ ...l, amount: round2(l.unit_price * l.qty) }));
};

// ── Public ────────────────────────────────────────────────────────────────

/**
 * @desc Get bookable classes, plan prices, GST rate and payment mode
 * @route GET /api/catalog
 * @access Public
 */
export const catalog = async (_req, res) => {
  try {
    const rows = await Class.findCatalog();
    res.json({
      message: 'Catalog fetched successfully',
      classes: rows.map((c) => ({ ...c, price: Number(c.price), days: csvList(c.days), time_slots: csvList(c.time_slots) })),
      plans: Object.entries(PLANS).map(([name, p]) => ({ name, price: p.price, months: p.months })),
      gstRate: GST_RATE,
      maxDaysAhead: MAX_BOOKING_DAYS_AHEAD,
      paymentsEnabled: paymentsEnabled(),
      paymentMode: paymentMode(),
    });
  } catch (error) {
    console.error('Error fetching catalog:', error);
    res.status(500).json({ message: 'Server error fetching catalog.' });
  }
};

/**
 * @desc Create a booking from the cart and start payment
 * @route POST /api/bookings
 * @access Private (customer)
 */
export const create = async (req, res) => {
  const { customer = {}, items } = req.body;

  try {
    // Checkout requires a website account; contact fields default to the account's details
    const account = await Customer.findContactById(req.user.id);
    if (!account) return res.status(401).json({ message: 'Please log in again' });

    const name = String(customer.name || account.name || '').trim();
    const email = String(customer.email || account.email || '').trim();
    const phone = String(customer.phone || account.phone || '').replace(/[\s-]/g, '');
    const notes = String(customer.notes || '').trim().slice(0, 500) || null;
    if (name.length < 2) return res.status(400).json({ message: 'Please enter your name' });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ message: 'Please enter a valid email' });
    if (!/^\+?\d{10,15}$/.test(phone)) return res.status(400).json({ message: 'Please enter a valid phone number' });

    const lines = await priceItems(items);
    if (!paymentsEnabled()) {
      return res.status(503).json({ message: 'Online payment is not set up yet. Please try again later or call the gym.' });
    }

    const gateway = paymentMode();
    const subtotal = round2(lines.reduce((n, l) => n + l.amount, 0));
    const tax = round2(subtotal * GST_RATE);
    const total = round2(subtotal + tax);
    const publicId = crypto.randomBytes(16).toString('hex');

    // Insert the booking and its line items in one transaction
    const { id, bookingNo } = await Booking.createWithItems(
      { publicId, customerId: account.id, name, email, phone, notes, subtotal, tax, total, gateway },
      lines
    );

    if (gateway === 'dummy') {
      await Booking.setOrderId(id, `dummy_order_${crypto.randomBytes(8).toString('hex')}`);
    } else {
      // Create the Razorpay order last; if it fails, drop the unpayable booking
      try {
        const order = await razorpay.createOrder({ amount: total, receipt: bookingNo, notes: { booking_no: bookingNo } });
        await Booking.setOrderId(id, order.id);
      } catch (err) {
        await Booking.remove(id);
        return res.status(502).json({ message: `Could not start payment: ${err.message}` });
      }
    }

    res.status(201).json({ message: 'Booking created successfully', public_id: publicId, booking_no: bookingNo, total });
  } catch (error) {
    console.error('Error creating booking:', error);
    if (error.status) return res.status(error.status).json({ message: error.message });
    res.status(500).json({ message: 'Server error creating booking.' });
  }
};

/**
 * @desc Get a booking for the payment/confirmation page
 * @route GET /api/bookings/public/:publicId
 * @access Public (unguessable id)
 */
export const getPublic = async (req, res) => {
  try {
    res.json({ message: 'Booking fetched successfully', ...(await loadPublic(req.params.publicId)) });
  } catch (error) {
    console.error('Error fetching booking:', error);
    if (error.status) return res.status(error.status).json({ message: error.message });
    res.status(500).json({ message: 'Server error fetching booking.' });
  }
};

/**
 * @desc Verify a Razorpay payment and mark the booking paid
 * @route POST /api/bookings/verify
 * @access Public
 */
export const verifyPayment = async (req, res) => {
  const { public_id, razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

  try {
    const b = await findByPublicId(public_id);
    if (!b) return res.status(404).json({ message: 'Booking not found' });
    if (b.status === 'paid') return res.json({ message: 'Payment already confirmed', ...(await loadPublic(public_id)) });
    if (!['pending', 'failed'].includes(b.status)) return res.status(409).json({ message: `This booking is ${b.status}` });
    if (b.gateway !== 'razorpay') return res.status(400).json({ message: 'This booking is not a Razorpay payment' });
    if (razorpay_order_id !== b.razorpay_order_id) return res.status(400).json({ message: 'Payment does not belong to this booking' });
    if (!razorpay.verifySignature({ orderId: razorpay_order_id, paymentId: razorpay_payment_id, signature: razorpay_signature })) {
      return res.status(400).json({ message: 'Payment signature verification failed' });
    }

    // Double-check with Razorpay that the money matches this order
    const payment = await razorpay.fetchPayment(razorpay_payment_id);
    if (payment.order_id !== b.razorpay_order_id || payment.amount !== Math.round(Number(b.total) * 100) || !['captured', 'authorized'].includes(payment.status)) {
      return res.status(400).json({ message: 'Payment could not be confirmed' });
    }

    await markPaid(b.id, { paymentId: razorpay_payment_id, signature: razorpay_signature, method: payment.method });
    await announcePaid(b);
    res.json({ message: 'Payment verified successfully', ...(await loadPublic(public_id)) });
  } catch (error) {
    console.error('Error verifying payment:', error);
    if (error.status) return res.status(error.status).json({ message: error.message });
    res.status(500).json({ message: 'Server error verifying payment.' });
  }
};

/**
 * @desc Settle a booking through the demo gateway (only bookings created in dummy mode, only while dummy mode is on)
 * @route POST /api/bookings/dummy-pay
 * @access Public
 */
export const dummyPay = async (req, res) => {
  const { public_id, method, outcome, detail } = req.body;

  if (paymentMode() !== 'dummy') return res.status(403).json({ message: 'The demo payment gateway is switched off' });
  if (!DUMMY_METHODS.includes(method)) return res.status(400).json({ message: 'Choose a payment method' });

  try {
    const b = await findByPublicId(public_id);
    if (!b) return res.status(404).json({ message: 'Booking not found' });
    if (b.gateway !== 'dummy') return res.status(400).json({ message: 'This booking must be paid through Razorpay' });
    if (b.status === 'paid') return res.json({ message: 'Payment already confirmed', ...(await loadPublic(public_id)) });
    if (!['pending', 'failed'].includes(b.status)) return res.status(409).json({ message: `This booking is ${b.status}` });

    const paymentId = `dummy_pay_${crypto.randomBytes(8).toString('hex')}`;
    if (outcome === 'success') {
      await markPaid(b.id, { paymentId, method });
      await announcePaid(b);
    } else {
      const reason = `Payment declined by the bank (demo)${detail ? ` · ${String(detail).slice(0, 60)}` : ''}`;
      await Booking.markFailed(b.id, { paymentId, method, reason });
    }
    const message = outcome === 'success' ? 'Payment successful' : 'Payment failed';
    res.json({ message, ...(await loadPublic(public_id)) });
  } catch (error) {
    console.error('Error processing demo payment:', error);
    if (error.status) return res.status(error.status).json({ message: error.message });
    res.status(500).json({ message: 'Server error processing payment.' });
  }
};

/**
 * @desc Record a failed payment reported by the browser (never downgrades a paid booking)
 * @route POST /api/bookings/failed
 * @access Public
 */
export const recordFailure = async (req, res) => {
  const { public_id, reason, razorpay_payment_id } = req.body;
  try {
    await Booking.recordFailure(public_id ?? null, {
      reason: String(reason || 'Payment failed').slice(0, 255),
      paymentId: razorpay_payment_id || null,
    });
    res.json({ message: 'Payment failure recorded', ok: true });
  } catch (error) {
    console.error('Error recording payment failure:', error);
    res.status(500).json({ message: 'Server error recording failure.' });
  }
};

// ── Admin ─────────────────────────────────────────────────────────────────

/**
 * @desc Get all bookings (paginated, searchable)
 * @route GET /api/bookings
 * @access Private (admin)
 */
export const listAdmin = async (req, res) => {
  const { like, page, limit } = listParams(req.query);
  try {
    const result = await Booking.listAdmin({ like, page, limit });
    res.json({ message: 'Bookings fetched successfully', ...result });
  } catch (error) {
    console.error('Error fetching bookings:', error);
    res.status(500).json({ message: 'Server error fetching bookings.' });
  }
};

/**
 * @desc Get the line items of a booking
 * @route GET /api/bookings/:id/items
 * @access Private (admin)
 */
export const items = async (req, res) => {
  try {
    const rows = await Booking.findItems(req.params.id);
    res.json({ message: 'Booking items fetched successfully', data: rows });
  } catch (error) {
    console.error('Error fetching booking items:', error);
    res.status(500).json({ message: 'Server error fetching booking items.' });
  }
};

/**
 * @desc Update a booking's status/notes (cancelling a paid booking frees seats on the website)
 * @route PUT /api/bookings/:id
 * @access Private (admin)
 */
export const update = async (req, res) => {
  const data = pickFields(req.body, ADMIN_FIELDS);
  const cols = Object.keys(data);
  if (!cols.length) return res.status(400).json({ message: 'Nothing to update' });

  try {
    const updated = await Booking.update(req.params.id, data);
    if (!updated) return res.status(404).json({ message: 'Record not found' });

    publishSiteUpdate('availability');
    res.json({ message: 'Updated successfully' });
  } catch (error) {
    console.error('Error updating booking:', error);
    if (isBadValueError(error)) return res.status(400).json({ message: 'Invalid value in one of the fields' });
    res.status(500).json({ message: 'Server error updating booking.' });
  }
};

/**
 * @desc Delete a booking (frees its seats on the website)
 * @route DELETE /api/bookings/:id
 * @access Private (admin)
 */
export const remove = async (req, res) => {
  try {
    const deleted = await Booking.remove(req.params.id);
    if (!deleted) return res.status(404).json({ message: 'Record not found' });

    publishSiteUpdate('availability');
    res.json({ message: 'Deleted successfully' });
  } catch (error) {
    console.error('Error deleting booking:', error);
    res.status(500).json({ message: 'Server error deleting booking.' });
  }
};

/**
 * @desc Get a paid booking as a printable tax invoice (same data the customer's invoice page uses)
 * @route GET /api/bookings/:id/invoice
 * @access Private (admin)
 */
export const invoice = async (req, res) => {
  try {
    const row = await Booking.findInvoiceById(req.params.id);
    if (!row) return res.status(404).json({ message: 'Booking not found' });
    if (row.status !== 'paid') return res.status(409).json({ message: 'An invoice is available once the booking is paid' });
    const { id, customer_id, ...booking } = row;

    const [items, gym, c] = await Promise.all([
      Booking.findItems(id),
      Gym.getInvoiceDetails(),
      customer_id ? Customer.findAddressById(customer_id) : null,
    ]);

    res.json({
      message: 'Invoice fetched successfully',
      ...booking,
      items,
      gym: gym || {},
      billing_address: [c?.address, c?.city].filter(Boolean).join(', '),
    });
  } catch (error) {
    console.error('Error fetching booking invoice:', error);
    res.status(500).json({ message: 'Server error fetching invoice.' });
  }
};

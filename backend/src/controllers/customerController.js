import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import * as Customer from '../models/CustomerModel.js';
import * as Booking from '../models/BookingModel.js';
import * as Gym from '../models/GymModel.js';
import { corsOrigins, isAllowedOrigin } from '../config/cors.js';
import { isBadValueError } from '../utils/http.js';
import { sendWelcomeEmail, sendPasswordResetEmail } from '../utils/mailer.js';

const JWT_SECRET = () => process.env.JWT_SECRET || 'gym_secret_key_2024';
const RESET_MINUTES = 30;
const isProd = () => process.env.NODE_ENV === 'production';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^\+?\d{10,15}$/;

const cleanPhone = (p) => String(p || '').replace(/[\s-]/g, '');
const sha256 = (v) => crypto.createHash('sha256').update(v).digest('hex');
const issueToken = (c) => jwt.sign({ id: c.id, email: c.email, role: 'customer' }, JWT_SECRET(), { expiresIn: '7d' });

/**
 * Helper: returns an error message for a weak password, or null when it is acceptable
 */
const passwordError = (p) => {
  if (String(p || '').length < 8) return 'Password must be at least 8 characters';
  if (!/[A-Za-z]/.test(p) || !/\d/.test(p)) return 'Password must include letters and numbers';
  return null;
};

/**
 * Helper: customer profile without password or reset fields
 */
const findCustomer = (id) => Customer.findById(id);

/**
 * Helper: picks the website origin the request came from (if allowed) for the reset link
 */
const siteOrigin = (req) => {
  const origin = req.headers.origin;
  return isAllowedOrigin(origin) ? origin : corsOrigins[0];
};

// ── Auth ──────────────────────────────────────────────────────────────────

/**
 * @desc Register a website customer account
 * @route POST /api/customer/register
 * @access Public
 */
export const register = async (req, res) => {
  const name = String(req.body.name || '').trim();
  const email = String(req.body.email || '').trim().toLowerCase();
  const phone = cleanPhone(req.body.phone);
  const { password } = req.body;

  if (name.length < 2) return res.status(400).json({ message: 'Please enter your full name' });
  if (!EMAIL_RE.test(email)) return res.status(400).json({ message: 'Please enter a valid email' });
  if (!PHONE_RE.test(phone)) return res.status(400).json({ message: 'Please enter a valid mobile number' });
  const weak = passwordError(password);
  if (weak) return res.status(400).json({ message: weak });

  try {
    const existing = await Customer.findIdByEmail(email);
    if (existing) {
      return res.status(409).json({ message: 'An account with this email already exists. Try logging in.' });
    }

    const hash = await bcrypt.hash(password, 12);
    const id = await Customer.create({ name, email, phone, hash });

    const customer = await findCustomer(id);
    sendWelcomeEmail(customer);
    res.status(201).json({ message: 'Account created successfully', token: issueToken(customer), customer });
  } catch (error) {
    console.error('Error registering customer:', error);
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'An account with this email already exists. Try logging in.' });
    }
    res.status(500).json({ message: 'Server error creating account.' });
  }
};

/**
 * @desc Customer login
 * @route POST /api/customer/login
 * @access Public
 */
export const login = async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const { password } = req.body;

  if (!email || !password) return res.status(400).json({ message: 'Email and password are required' });

  try {
    const row = await Customer.findLoginByEmail(email);

    // Same message whether the email or the password is wrong
    if (!row || !(await bcrypt.compare(password, row.password))) {
      return res.status(401).json({ message: 'Incorrect email or password' });
    }

    await Customer.touchLogin(row.id);
    const customer = await findCustomer(row.id);
    res.json({ message: 'Login successful', token: issueToken(customer), customer });
  } catch (error) {
    console.error('Error during customer login:', error);
    res.status(500).json({ message: 'Server error during login.' });
  }
};

/**
 * @desc Email a password reset link
 * @route POST /api/customer/forgot-password
 * @access Public
 */
export const forgotPassword = async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  if (!EMAIL_RE.test(email)) return res.status(400).json({ message: 'Please enter a valid email' });

  const generic = { message: `If an account exists for ${email}, a reset link has been sent. It expires in ${RESET_MINUTES} minutes.` };

  try {
    const row = await Customer.findNameByEmail(email);
    if (!row) return res.json(generic);

    const token = crypto.randomBytes(32).toString('hex');
    await Customer.setResetToken(row.id, sha256(token), RESET_MINUTES);

    const url = `${siteOrigin(req)}/reset-password/${token}`;
    sendPasswordResetEmail({ name: row.name, email, url, minutes: RESET_MINUTES });
    // In development also log the link and hand it back so the flow can be tested without a mailbox
    if (!isProd()) console.log(`[Password reset] ${email}: ${url}`);
    res.json(isProd() ? generic : { ...generic, devResetUrl: url });
  } catch (error) {
    console.error('Error starting password reset:', error);
    res.status(500).json({ message: 'Server error sending reset link.' });
  }
};

/**
 * @desc Set a new password using a reset link token
 * @route POST /api/customer/reset-password
 * @access Public
 */
export const resetPassword = async (req, res) => {
  const { token, password } = req.body;

  if (!/^[a-f0-9]{64}$/.test(String(token || ''))) return res.status(400).json({ message: 'This reset link is invalid' });
  const weak = passwordError(password);
  if (weak) return res.status(400).json({ message: weak });

  try {
    const row = await Customer.findByResetToken(sha256(token));
    if (!row) {
      return res.status(400).json({ message: 'This reset link is invalid or has expired. Please request a new one.' });
    }

    // Setting a password always invalidates any outstanding reset link
    await Customer.setPassword(row.id, await bcrypt.hash(password, 12));
    res.json({ message: 'Password updated. You can now log in.' });
  } catch (error) {
    console.error('Error resetting password:', error);
    res.status(500).json({ message: 'Server error resetting password.' });
  }
};

// ── Account ───────────────────────────────────────────────────────────────

/**
 * @desc Get the logged-in customer's profile
 * @route GET /api/customer/me
 * @access Private (customer)
 */
export const getProfile = async (req, res) => {
  try {
    const customer = await findCustomer(req.user.id);
    if (!customer) return res.status(404).json({ message: 'Account not found' });
    res.json({ message: 'Profile fetched successfully', customer });
  } catch (error) {
    console.error('Error fetching profile:', error);
    res.status(500).json({ message: 'Server error fetching profile.' });
  }
};

/**
 * @desc Update the logged-in customer's profile (email is the login id and is not editable)
 * @route PUT /api/customer/me
 * @access Private (customer)
 */
export const updateProfile = async (req, res) => {
  const b = req.body;
  const data = {};

  if ('name' in b) {
    data.name = String(b.name || '').trim();
    if (data.name.length < 2) return res.status(400).json({ message: 'Please enter your full name' });
  }
  if ('phone' in b) {
    data.phone = cleanPhone(b.phone);
    if (!PHONE_RE.test(data.phone)) return res.status(400).json({ message: 'Please enter a valid mobile number' });
  }
  if ('gender' in b) {
    data.gender = b.gender || null;
    if (data.gender && !['male', 'female', 'other'].includes(data.gender)) return res.status(400).json({ message: 'Invalid gender' });
  }
  if ('dob' in b) {
    data.dob = b.dob || null;
    if (data.dob && !/^\d{4}-\d{2}-\d{2}$/.test(data.dob)) return res.status(400).json({ message: 'Invalid date of birth' });
  }
  if ('address' in b) data.address = String(b.address || '').trim().slice(0, 255) || null;
  if ('city' in b) data.city = String(b.city || '').trim().slice(0, 80) || null;

  const cols = Object.keys(data);
  if (!cols.length) return res.status(400).json({ message: 'Nothing to update' });

  try {
    await Customer.updateProfile(req.user.id, data);
    const customer = await findCustomer(req.user.id);
    if (!customer) return res.status(404).json({ message: 'Account not found' });
    res.json({ message: 'Profile updated', customer });
  } catch (error) {
    console.error('Error updating profile:', error);
    if (isBadValueError(error)) return res.status(400).json({ message: 'Invalid value in one of the fields' });
    res.status(500).json({ message: 'Server error updating profile.' });
  }
};

/**
 * @desc Change the logged-in customer's password
 * @route PUT /api/customer/password
 * @access Private (customer)
 */
export const changePassword = async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  try {
    const hash = (await Customer.findPasswordById(req.user.id))?.password;
    if (!hash) return res.status(404).json({ message: 'Account not found' });

    if (!(await bcrypt.compare(String(currentPassword || ''), hash))) {
      return res.status(400).json({ message: 'Current password is incorrect' });
    }
    const weak = passwordError(newPassword);
    if (weak) return res.status(400).json({ message: weak });
    if (currentPassword === newPassword) {
      return res.status(400).json({ message: 'New password must be different from the current one' });
    }

    await Customer.setPassword(req.user.id, await bcrypt.hash(newPassword, 12));
    res.json({ message: 'Password changed successfully' });
  } catch (error) {
    console.error('Error changing customer password:', error);
    res.status(500).json({ message: 'Server error changing password.' });
  }
};

// ── Bookings ──────────────────────────────────────────────────────────────

/**
 * @desc Get the customer's dashboard: totals, upcoming sessions and recent bookings
 * @route GET /api/customer/dashboard
 * @access Private (customer)
 */
export const getDashboard = async (req, res) => {
  const customerId = req.user.id;
  try {
    const totals = await Booking.customerTotals(customerId);
    const upcoming = await Booking.customerUpcoming(customerId);
    const sessions = await Booking.customerUpcomingSessions(customerId);
    const recent = await Booking.customerRecent(customerId);

    res.json({
      message: 'Dashboard fetched successfully',
      bookings: Number(totals.bookings || 0),
      paid: Number(totals.paid || 0),
      unpaid: Number(totals.unpaid || 0),
      spent: Number(totals.spent || 0),
      upcomingSessions: Number(sessions || 0),
      upcoming,
      recent,
    });
  } catch (error) {
    console.error('Error fetching customer dashboard:', error);
    res.status(500).json({ message: 'Server error fetching dashboard.' });
  }
};

/**
 * @desc Get the customer's bookings, optionally filtered by ?status=
 * @route GET /api/customer/bookings
 * @access Private (customer)
 */
export const myBookings = async (req, res) => {
  const status = String(req.query.status || '');
  try {
    const rows = await Booking.customerList(req.user.id, status);
    res.json({ message: 'Bookings fetched successfully', data: rows });
  } catch (error) {
    console.error('Error fetching customer bookings:', error);
    res.status(500).json({ message: 'Server error fetching bookings.' });
  }
};

/**
 * @desc Get one booking with items, gym details and billing address (detail page and invoice)
 * @route GET /api/customer/bookings/:bookingNo
 * @access Private (customer)
 */
export const myBooking = async (req, res) => {
  try {
    const row = await Booking.findCustomerBooking(req.params.bookingNo, req.user.id);
    if (!row) return res.status(404).json({ message: 'Booking not found' });
    const { id, ...booking } = row;

    const [items, gym, c] = await Promise.all([
      Booking.findItems(id),
      Gym.getInvoiceDetails(),
      Customer.findAddressById(req.user.id),
    ]);

    res.json({
      message: 'Booking fetched successfully',
      ...booking,
      items,
      gym: gym || {},
      billing_address: [c?.address, c?.city].filter(Boolean).join(', '),
    });
  } catch (error) {
    console.error('Error fetching customer booking:', error);
    res.status(500).json({ message: 'Server error fetching booking.' });
  }
};

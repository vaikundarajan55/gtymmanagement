import * as Dashboard from '../models/DashboardModel.js';
import * as Member from '../models/MemberModel.js';
import * as Membership from '../models/MembershipModel.js';

// The top-of-page ticker looks this many days ahead (birthdays, plan ends) and back (plans ended)
const TICKER_DAYS = 2;

/**
 * @desc Get dashboard counters
 * @route GET /api/dashboard
 * @access Private (admin)
 */
export const getDashboard = async (_req, res) => {
  try {
    res.json({ message: 'Dashboard fetched successfully', ...(await Dashboard.counters()) });
  } catch (error) {
    console.error('Error fetching dashboard:', error);
    res.status(500).json({ message: 'Server error fetching dashboard.' });
  }
};

/**
 * @desc Get collections (paid gym fees + paid online bookings) for the dashboard charts:
 *       daily = last 7 days, monthly = last 12 months, oldest first.
 *       Keys are built from the database's CURDATE() so they match the dates stored by MySQL.
 * @route GET /api/dashboard/charts
 * @access Private (admin)
 */
export const getCharts = async (_req, res) => {
  try {
    const today = await Dashboard.today();
    const [dailyRows, monthlyRows] = await Promise.all([Dashboard.dailyCollections(), Dashboard.monthlyCollections()]);

    const byKey = (rows, key) => Object.fromEntries(rows.map((r) => [r[key], r]));
    const days = byKey(dailyRows, 'd');
    const months = byKey(monthlyRows, 'm');
    const base = new Date(`${today}T00:00:00Z`);
    const iso = (dt) => dt.toISOString().slice(0, 10);

    const daily = Array.from({ length: 7 }, (_, i) => {
      const dt = new Date(base);
      dt.setUTCDate(base.getUTCDate() - (6 - i));
      const r = days[iso(dt)];
      return { date: iso(dt), fees: Number(r?.fees || 0), online: Number(r?.online || 0), payments: Number(r?.payments || 0) };
    });
    const monthly = Array.from({ length: 12 }, (_, i) => {
      const dt = new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth() - (11 - i), 1));
      const key = iso(dt).slice(0, 7);
      const r = months[key];
      return { month: key, fees: Number(r?.fees || 0), online: Number(r?.online || 0) };
    });

    res.json({ message: 'Charts fetched successfully', today, daily, monthly });
  } catch (error) {
    console.error('Error fetching dashboard charts:', error);
    res.status(500).json({ message: 'Server error fetching charts.' });
  }
};

/**
 * @desc Get counts (and amount totals where the table has one) grouped by status, for page metric cards
 * @route GET /api/stats/:resource
 * @access Private (admin)
 */
export const getStats = async (req, res) => {
  if (!Dashboard.hasStats(req.params.resource)) return res.status(404).json({ message: 'Unknown resource' });

  try {
    const rows = await Dashboard.statusCounts(req.params.resource);
    res.json({
      message: 'Stats fetched successfully',
      total: rows.reduce((n, r) => n + r.count, 0),
      amount: rows.reduce((n, r) => n + Number(r.amount || 0), 0),
      byStatus: Object.fromEntries(rows.map((r) => [r.status, { count: r.count, amount: Number(r.amount || 0) }])),
    });
  } catch (error) {
    console.error(`Error fetching ${req.params.resource} stats:`, error);
    res.status(500).json({ message: 'Server error fetching stats.' });
  }
};

/**
 * @desc Get small id/name lists for dropdowns in admin forms
 * @route GET /api/options
 * @access Private (admin)
 */
export const getOptions = async (_req, res) => {
  try {
    const [trainers, members] = await Promise.all([Dashboard.trainerOptions(), Dashboard.memberOptions()]);
    res.json({ message: 'Options fetched successfully', trainers, members });
  } catch (error) {
    console.error('Error fetching form options:', error);
    res.status(500).json({ message: 'Server error fetching options.' });
  }
};

/**
 * @desc Names for the admin ticker: birthdays in the next 2 days, plans ending in the next 2 days
 *       and plans that ended in the last 2 days
 * @route GET /api/dashboard/ticker
 * @access Private (admin)
 */
export const getTicker = async (_req, res) => {
  try {
    const [birthdays, plans] = await Promise.all([Member.findBirthdaysWithin(TICKER_DAYS), Membership.findEndingAround(TICKER_DAYS)]);
    res.json({
      message: 'Ticker fetched successfully',
      days: TICKER_DAYS,
      birthdays: birthdays.map((b) => ({ ...b, days_away: Number(b.days_away), turning: Number(b.turning) })),
      expiring: plans.filter((p) => p.days_left >= 0).map((p) => ({ ...p, days_left: Number(p.days_left) })),
      completed: plans.filter((p) => p.days_left < 0).map((p) => ({ ...p, days_ago: -Number(p.days_left) })),
    });
  } catch (error) {
    console.error('Error fetching ticker:', error);
    res.status(500).json({ message: 'Server error fetching ticker.' });
  }
};

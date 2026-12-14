import { query } from '../config/db.js';

// /stats/:resource names used by the admin pages' metric cards.
// amountCol is summed per status where the table has a money column.
const STATS = {
  trainers: { table: 'trainers', amountCol: null },
  users: { table: 'members', amountCol: null },
  fees: { table: 'fees', amountCol: 'amount' },
  orders: { table: 'orders', amountCol: 'amount' },
  contacts: { table: 'contacts', amountCol: null },
  enquiries: { table: 'enquiries', amountCol: null },
  classes: { table: 'classes', amountCol: null },
  bookings: { table: 'bookings', amountCol: 'total' },
  banners: { table: 'banners', amountCol: null },
};

export const hasStats = (resource) => Object.hasOwn(STATS, resource);

// First column of the first row of a single-value query
const one = async (sql) => {
  const [row] = await query(sql);
  return Object.values(row)[0];
};

export const counters = async () => {
  const [totalUsers, totalTrainers, revenue, feesDue, totalOrders, birthdaysToday, newEnquiries] = await Promise.all([
    one(`SELECT COUNT(*) FROM members WHERE status = 'active'`),
    one(`SELECT COUNT(*) FROM trainers WHERE status = 'active'`),
    one(`SELECT COALESCE(SUM(amount),0) FROM fees WHERE MONTH(paid_date) = MONTH(NOW()) AND YEAR(paid_date) = YEAR(NOW()) AND status = 'paid'`),
    one(`SELECT COUNT(*) FROM fees WHERE status IN ('pending','overdue')`),
    one('SELECT COUNT(*) FROM orders WHERE MONTH(order_date) = MONTH(NOW())'),
    one('SELECT COUNT(*) FROM members WHERE DAY(dob) = DAY(NOW()) AND MONTH(dob) = MONTH(NOW())'),
    one('SELECT COUNT(*) FROM enquiries WHERE created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)'),
  ]);
  return { totalUsers, totalTrainers, revenue, feesDue, totalOrders, birthdaysToday, newEnquiries };
};

// The database's today as YYYY-MM-DD
export const today = () => one("SELECT DATE_FORMAT(CURDATE(), '%Y-%m-%d') AS today");

// Paid fees + paid bookings per day for the last 7 days: [{ d, fees, online, payments }]
export const dailyCollections = () =>
  query(
    `SELECT d, SUM(fees) AS fees, SUM(online) AS online, SUM(n) AS payments FROM (
       SELECT DATE_FORMAT(paid_date, '%Y-%m-%d') AS d, amount AS fees, 0 AS online, 1 AS n
       FROM fees WHERE status = 'paid' AND paid_date BETWEEN CURDATE() - INTERVAL 6 DAY AND CURDATE()
       UNION ALL
       SELECT DATE_FORMAT(paid_at, '%Y-%m-%d'), 0, total, 1
       FROM bookings WHERE status = 'paid' AND paid_at >= CURDATE() - INTERVAL 6 DAY AND paid_at < CURDATE() + INTERVAL 1 DAY
     ) x GROUP BY d`
  );

// Paid fees + paid bookings per month for the last 12 months: [{ m, fees, online }]
export const monthlyCollections = () =>
  query(
    `SELECT m, SUM(fees) AS fees, SUM(online) AS online FROM (
       SELECT DATE_FORMAT(paid_date, '%Y-%m') AS m, amount AS fees, 0 AS online
       FROM fees WHERE status = 'paid' AND paid_date >= DATE_FORMAT(CURDATE() - INTERVAL 11 MONTH, '%Y-%m-01') AND paid_date <= CURDATE()
       UNION ALL
       SELECT DATE_FORMAT(paid_at, '%Y-%m'), 0, total
       FROM bookings WHERE status = 'paid' AND paid_at >= DATE_FORMAT(CURDATE() - INTERVAL 11 MONTH, '%Y-%m-01')
     ) x GROUP BY m`
  );

// [{ status, count, amount? }] for a resource listed in STATS
export const statusCounts = (resource) => {
  const { table, amountCol } = STATS[resource];
  return query(
    `SELECT status, COUNT(*) AS count${amountCol ? `, COALESCE(SUM(${amountCol}), 0) AS amount` : ''}
     FROM ${table} GROUP BY status`
  );
};

export const trainerOptions = () => query('SELECT id, name FROM trainers ORDER BY name');
export const memberOptions = () => query('SELECT id, name, phone FROM members ORDER BY name');

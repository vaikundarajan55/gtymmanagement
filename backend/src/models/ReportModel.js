import { query, paginate } from '../config/db.js';

// One row per plan payment from either source:
//   gym    – fee records entered on the admin Fees page (dated by payment, or due date while unpaid)
//   online – membership plans bought on the website (paid bookings only). The amount is the plan's
//            share of what the customer paid, GST included, so both sources compare like for like.
const PLAN_ROWS = `
  SELECT 'gym' AS source, f.id AS ref_id, COALESCE(f.receipt_no, CONCAT('FEE-', LPAD(f.id, 6, '0'))) AS ref_no,
         m.name AS member_name, m.phone AS member_phone, m.trainer_id, t.name AS trainer_name,
         f.plan, f.amount, f.status, f.payment_mode, f.paid_date, f.due_date,
         COALESCE(f.paid_date, f.due_date) AS report_date
  FROM fees f
  LEFT JOIN members m ON m.id = f.member_id
  LEFT JOIN trainers t ON t.id = m.trainer_id
  UNION ALL
  SELECT 'online', b.id, b.booking_no,
         b.customer_name, b.customer_phone, NULL, NULL,
         bi.plan, COALESCE(ROUND(bi.amount * b.total / NULLIF(b.subtotal, 0), 2), bi.amount), 'paid', b.payment_method,
         DATE(b.paid_at), NULL,
         DATE(b.paid_at)
  FROM booking_items bi
  JOIN bookings b ON b.id = bi.booking_id
  WHERE bi.item_type = 'plan' AND b.status = 'paid'`;

// Grouped report: the SQL key, label and sort for each "group by" option
const GROUPS = {
  member: { key: "CONCAT(COALESCE(r.member_name, ''), '|', COALESCE(r.member_phone, ''))", label: "COALESCE(r.member_name, 'Deleted member')", sub: 'MAX(r.member_phone)', order: 'collected DESC, label' },
  month: { key: "DATE_FORMAT(r.report_date, '%Y-%m')", label: "DATE_FORMAT(r.report_date, '%Y-%m')", sub: 'NULL', order: 'group_key DESC' },
  year: { key: 'YEAR(r.report_date)', label: 'YEAR(r.report_date)', sub: 'NULL', order: 'group_key DESC' },
  plan: { key: "COALESCE(r.plan, 'No plan')", label: "COALESCE(r.plan, 'No plan')", sub: 'NULL', order: 'collected DESC, label' },
};
export const GROUP_NAMES = Object.keys(GROUPS);

// Builds the WHERE clause from filters the controller has already validated:
// { from, to, month, year, trainerId, search, plan, source } — trainerId 'none' means gym members with no trainer.
const buildWhere = ({ from, to, month, year, trainerId, search, plan, source }) => {
  const conds = [];
  const params = [];
  if (from) { conds.push('r.report_date >= ?'); params.push(from); }
  if (to) { conds.push('r.report_date <= ?'); params.push(to); }
  if (month) { conds.push('MONTH(r.report_date) = ?'); params.push(month); }
  if (year) { conds.push('YEAR(r.report_date) = ?'); params.push(year); }
  // Trainers only exist on gym members, so a trainer filter narrows the report to gym fees
  if (trainerId === 'none') conds.push("r.source = 'gym' AND r.trainer_id IS NULL");
  else if (trainerId) { conds.push('r.trainer_id = ?'); params.push(trainerId); }
  if (search) { conds.push('(r.member_name LIKE ? OR r.member_phone LIKE ?)'); params.push(`%${search}%`, `%${search}%`); }
  if (plan) { conds.push('r.plan = ?'); params.push(plan); }
  if (source) { conds.push('r.source = ?'); params.push(source); }
  return { sql: conds.length ? `WHERE ${conds.join(' AND ')}` : '', params };
};

const MONEY = `COALESCE(SUM(CASE WHEN r.status = 'paid' THEN r.amount END), 0) AS collected,
               COALESCE(SUM(CASE WHEN r.status <> 'paid' THEN r.amount END), 0) AS outstanding`;

// Detailed rows, newest first
export const planList = (filters, page, limit) => {
  const w = buildWhere(filters);
  return paginate(
    `SELECT r.source, r.ref_id, r.ref_no, r.member_name, r.member_phone, r.trainer_name, r.plan, r.amount, r.status, r.payment_mode,
            DATE_FORMAT(r.paid_date, '%Y-%m-%d') AS paid_date, DATE_FORMAT(r.due_date, '%Y-%m-%d') AS due_date,
            DATE_FORMAT(r.report_date, '%Y-%m-%d') AS report_date
     FROM (${PLAN_ROWS}) r ${w.sql}
     ORDER BY r.report_date DESC, r.source, r.ref_id DESC`,
    w.params, page, limit
  );
};

// Totals per member / month / year / plan
export const planGroups = (group, filters, page, limit) => {
  const g = GROUPS[group];
  const w = buildWhere(filters);
  return paginate(
    `SELECT ${g.key} AS group_key, ${g.label} AS label, ${g.sub} AS sub,
            COUNT(*) AS records,
            COUNT(DISTINCT CONCAT(COALESCE(r.member_name, ''), '|', COALESCE(r.member_phone, ''))) AS members,
            ${MONEY}
     FROM (${PLAN_ROWS}) r ${w.sql}
     GROUP BY group_key, label
     ORDER BY ${g.order}`,
    w.params, page, limit
  );
};

// { records, members, collected, outstanding, gym_collected, online_collected } (raw values)
export const planSummary = async (filters) => {
  const w = buildWhere(filters);
  const [row] = await query(
    `SELECT COUNT(*) AS records,
            COUNT(DISTINCT CONCAT(COALESCE(r.member_name, ''), '|', COALESCE(r.member_phone, ''))) AS members,
            ${MONEY},
            COALESCE(SUM(CASE WHEN r.status = 'paid' AND r.source = 'gym' THEN r.amount END), 0) AS gym_collected,
            COALESCE(SUM(CASE WHEN r.source = 'online' THEN r.amount END), 0) AS online_collected
     FROM (${PLAN_ROWS}) r ${w.sql}`,
    w.params
  );
  return row;
};

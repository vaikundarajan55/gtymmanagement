import { query, paginate } from '../config/db.js';
import { insertRow, updateRow, deleteRow } from './base.js';

const TABLE = 'fees';

export const list = ({ like, page, limit }) =>
  paginate(
    `SELECT f.*, m.name AS member_name FROM fees f JOIN members m ON f.member_id = m.id
     WHERE m.name LIKE ? OR f.status LIKE ? ORDER BY f.id DESC`,
    [like, like], page, limit
  );

export const create = (data) => insertRow(TABLE, data);
export const update = (id, data) => updateRow(TABLE, id, data);
export const remove = (id) => deleteRow(TABLE, id);

// One fee with the member, their trainer and the plan validity window (for the printable invoice).
// The plan runs up to the due date; it starts one plan length earlier.
export const findInvoice = async (id) => {
  const [row] = await query(
    `SELECT f.id, f.plan, f.amount, f.status, f.payment_mode, f.receipt_no,
            DATE_FORMAT(f.paid_date, '%Y-%m-%d') AS paid_date, DATE_FORMAT(f.due_date, '%Y-%m-%d') AS due_date,
            DATE_FORMAT(DATE_ADD(f.due_date, INTERVAL -(
              CASE f.plan WHEN 'Monthly' THEN 1 WHEN 'Quarterly' THEN 3 WHEN 'Half-Yearly' THEN 6 WHEN 'Yearly' THEN 12 END
            ) MONTH), '%Y-%m-%d') AS valid_from,
            DATE_FORMAT(f.created_at, '%Y-%m-%d') AS created_at,
            m.id AS member_id, m.name AS member_name, m.email AS member_email, m.phone AS member_phone, m.address AS member_address,
            t.name AS trainer_name
     FROM fees f
     JOIN members m ON m.id = f.member_id
     LEFT JOIN trainers t ON t.id = m.trainer_id
     WHERE f.id = ?`,
    [id]
  );
  return row || null;
};

import { query, paginate } from '../config/db.js';
import { insertRow, updateRow, deleteRow } from './base.js';

const TABLE = 'enquiries';

export const list = ({ page, limit }) => paginate('SELECT * FROM enquiries ORDER BY id DESC', [], page, limit);

// Website enquiry form; returns the new id
export const submit = async ({ name, email, phone, interest, plan, message, source }) => {
  const result = await query(
    `INSERT INTO enquiries (name, email, phone, interest, plan, message, source, status, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'new', NOW())`,
    [name, email, phone, interest, plan, message, source].map((v) => v ?? null)
  );
  return result.insertId;
};

export const create = (data) => insertRow(TABLE, data);
export const update = (id, data) => updateRow(TABLE, id, data);
export const remove = (id) => deleteRow(TABLE, id);

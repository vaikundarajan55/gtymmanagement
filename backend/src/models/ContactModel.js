import { query, paginate } from '../config/db.js';
import { insertRow, updateRow, deleteRow } from './base.js';

const TABLE = 'contacts';

export const list = ({ page, limit }) => paginate('SELECT * FROM contacts ORDER BY id DESC', [], page, limit);

// Website contact form; returns the new id
export const submit = async ({ name, email, phone, subject, message }) => {
  const result = await query(
    `INSERT INTO contacts (name, email, phone, subject, message, status, created_at)
     VALUES (?, ?, ?, ?, ?, 'unread', NOW())`,
    [name, email, phone, subject, message].map((v) => v ?? null)
  );
  return result.insertId;
};

export const create = (data) => insertRow(TABLE, data);
export const update = (id, data) => updateRow(TABLE, id, data);
export const remove = (id) => deleteRow(TABLE, id);

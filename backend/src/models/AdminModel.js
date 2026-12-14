import { query } from '../config/db.js';

export const findByEmail = async (email) => {
  const [row] = await query('SELECT * FROM admins WHERE email = ?', [email]);
  return row || null;
};

export const findById = async (id) => {
  const [row] = await query('SELECT * FROM admins WHERE id = ?', [id]);
  return row || null;
};

export const updatePassword = (id, hash) =>
  query('UPDATE admins SET password = ?, updated_at = NOW() WHERE id = ?', [hash, id]);

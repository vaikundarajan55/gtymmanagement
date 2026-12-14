import { query } from '../config/db.js';

// Password hashes and reset tokens never leave this model through findById
const PUBLIC_FIELDS = `id, name, email, phone, gender, DATE_FORMAT(dob, '%Y-%m-%d') AS dob, address, city, created_at, last_login_at`;

const first = async (sql, params) => {
  const [row] = await query(sql, params);
  return row || null;
};

// Profile without password or reset fields
export const findById = (id) => first(`SELECT ${PUBLIC_FIELDS} FROM customers WHERE id = ?`, [id]);

export const findContactById = (id) => first('SELECT id, name, email, phone FROM customers WHERE id = ?', [id]);
export const findAddressById = (id) => first('SELECT address, city FROM customers WHERE id = ?', [id]);
export const findPasswordById = (id) => first('SELECT password FROM customers WHERE id = ?', [id]);

export const findIdByEmail = (email) => first('SELECT id FROM customers WHERE email = ?', [email]);
export const findLoginByEmail = (email) => first('SELECT id, password FROM customers WHERE email = ?', [email]);
export const findNameByEmail = (email) => first('SELECT id, name FROM customers WHERE email = ?', [email]);

export const findByResetToken = (tokenHash) =>
  first('SELECT id FROM customers WHERE reset_token_hash = ? AND reset_expires > NOW()', [tokenHash]);

// Returns the new id
export const create = async ({ name, email, phone, hash }) => {
  const result = await query(
    'INSERT INTO customers (name, email, phone, password, last_login_at) VALUES (?, ?, ?, ?, NOW())',
    [name, email, phone, hash]
  );
  return result.insertId;
};

export const touchLogin = (id) => query('UPDATE customers SET last_login_at = NOW() WHERE id = ?', [id]);

export const setResetToken = (id, tokenHash, minutes) =>
  query(
    'UPDATE customers SET reset_token_hash = ?, reset_expires = DATE_ADD(NOW(), INTERVAL ? MINUTE) WHERE id = ?',
    [tokenHash, minutes, id]
  );

// Setting a password always invalidates any outstanding reset link
export const setPassword = (id, hash) =>
  query('UPDATE customers SET password = ?, reset_token_hash = NULL, reset_expires = NULL WHERE id = ?', [hash, id]);

export const updateProfile = (id, data) => {
  const cols = Object.keys(data);
  return query(`UPDATE customers SET ${cols.map((c) => `${c} = ?`).join(', ')} WHERE id = ?`, [...Object.values(data), id]);
};

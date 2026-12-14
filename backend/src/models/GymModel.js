import { query } from '../config/db.js';

// Single-row settings table (id = 1)
export const get = async () => {
  const [row] = await query('SELECT * FROM gym_settings WHERE id = 1');
  return row || null;
};

// Gym name/contact used on invoices
export const getInvoiceDetails = async () => {
  const [row] = await query('SELECT name, address, phone, email, gstin FROM gym_settings WHERE id = 1');
  return row || null;
};

// Upsert keeps "update only" semantics even if the row was removed manually
export const save = (data) => {
  const cols = Object.keys(data);
  return query(
    `INSERT INTO gym_settings (id, ${cols.join(', ')}) VALUES (1, ${cols.map(() => '?').join(', ')})
     ON DUPLICATE KEY UPDATE ${cols.map((c) => `${c} = VALUES(${c})`).join(', ')}`,
    Object.values(data)
  );
};

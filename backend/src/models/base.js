import { query } from '../config/db.js';

// Shared SQL for simple tables. `data` must already be limited to whitelisted columns by the controller.

export const findRow = async (table, id) => {
  const [row] = await query(`SELECT * FROM ${table} WHERE id = ?`, [id]);
  return row || null;
};

// Returns the new row id
export const insertRow = async (table, data) => {
  const cols = Object.keys(data);
  const result = await query(
    `INSERT INTO ${table} (${cols.join(', ')}) VALUES (${cols.map(() => '?').join(', ')})`,
    Object.values(data)
  );
  return result.insertId;
};

// Returns the number of rows changed (0 = not found)
export const updateRow = async (table, id, data) => {
  const cols = Object.keys(data);
  const result = await query(
    `UPDATE ${table} SET ${cols.map((c) => `${c} = ?`).join(', ')} WHERE id = ?`,
    [...Object.values(data), id]
  );
  return result.affectedRows;
};

// Returns the number of rows deleted (0 = not found)
export const deleteRow = async (table, id) => {
  const result = await query(`DELETE FROM ${table} WHERE id = ?`, [id]);
  return result.affectedRows;
};

import { query, paginate } from '../config/db.js';
import { insertRow, updateRow, deleteRow } from './base.js';

const TABLE = 'classes';

export const list = ({ like, page, limit }) =>
  paginate(
    `SELECT c.*, t.name AS trainer_name FROM classes c LEFT JOIN trainers t ON t.id = c.trainer_id
     WHERE c.name LIKE ? OR c.category LIKE ? OR c.slug LIKE ? ORDER BY c.id`,
    [like, like, like], page, limit
  );

export const findActiveById = async (id) => {
  const [row] = await query("SELECT * FROM classes WHERE id = ? AND status = 'active'", [id]);
  return row || null;
};

export const findActiveByIds = (ids) =>
  ids.length
    ? query(`SELECT * FROM classes WHERE status = 'active' AND id IN (${ids.map(() => '?').join(',')})`, ids)
    : Promise.resolve([]);

// Public catalog: active classes with their trainer's name
export const findCatalog = () =>
  query(
    `SELECT c.id, c.slug, c.name, c.category, c.level, c.price, c.duration_min, c.capacity, c.days, c.time_slots,
            c.description, t.name AS trainer_name
     FROM classes c LEFT JOIN trainers t ON t.id = c.trainer_id
     WHERE c.status = 'active' ORDER BY c.id`
  );

// Seats taken by paid bookings per time slot of one class on one date: [{ time_slot, n }]
export const bookedBySlot = (classId, date) =>
  query(
    `SELECT bi.time_slot, SUM(bi.qty) AS n
     FROM booking_items bi JOIN bookings b ON b.id = bi.booking_id
     WHERE b.status = 'paid' AND bi.class_id = ? AND bi.session_date = ?
     GROUP BY bi.time_slot`,
    [classId, date]
  );

export const create = (data) => insertRow(TABLE, data);
export const update = (id, data) => updateRow(TABLE, id, data);
export const remove = (id) => deleteRow(TABLE, id);

import { paginate } from '../config/db.js';
import { insertRow, updateRow, deleteRow } from './base.js';

const TABLE = 'orders';

export const list = ({ like, page, limit }) =>
  paginate(
    `SELECT o.*, m.name AS customer_name FROM orders o JOIN members m ON o.member_id = m.id
     WHERE m.name LIKE ? OR o.product_name LIKE ? OR o.status LIKE ? ORDER BY o.id DESC`,
    [like, like, like], page, limit
  );

export const create = (data) => insertRow(TABLE, data);
export const update = (id, data) => updateRow(TABLE, id, data);
export const remove = (id) => deleteRow(TABLE, id);

import { query, paginate } from '../config/db.js';
import { findRow, insertRow, updateRow, deleteRow } from './base.js';

const TABLE = 'banners';

export const findActive = () =>
  query(
    `SELECT id, tag, title, highlight, subtitle, image_url, button_text, button_link
     FROM banners WHERE status = 'active' ORDER BY sort_order, id`
  );

export const list = ({ like, page, limit }) =>
  paginate(
    'SELECT * FROM banners WHERE title LIKE ? OR tag LIKE ? OR highlight LIKE ? ORDER BY sort_order, id',
    [like, like, like], page, limit
  );

export const findById = (id) => findRow(TABLE, id);
export const create = (data) => insertRow(TABLE, data);
export const update = (id, data) => updateRow(TABLE, id, data);
export const remove = (id) => deleteRow(TABLE, id);

import { query, paginate } from '../config/db.js';
import { insertRow, updateRow, deleteRow } from './base.js';

const TABLE = 'trainers';

export const list = ({ like, page, limit }) =>
  paginate(
    'SELECT * FROM trainers WHERE name LIKE ? OR email LIKE ? OR specialization LIKE ? ORDER BY id DESC',
    [like, like, like], page, limit
  );

// Website "Meet the team": no contact details or salary
export const findTeam = () =>
  query(`SELECT id, name, specialization, experience FROM trainers WHERE status = 'active' ORDER BY experience DESC, name`);

// Members of a deleted trainer keep their record, with no trainer
export const unassignMembers = (id) => query('UPDATE members SET trainer_id = NULL WHERE trainer_id = ?', [id]);

export const create = (data) => insertRow(TABLE, data);
export const update = (id, data) => updateRow(TABLE, id, data);
export const remove = (id) => deleteRow(TABLE, id);

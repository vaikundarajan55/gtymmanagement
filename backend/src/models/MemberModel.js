import { query, paginate } from '../config/db.js';
import { insertRow, updateRow, deleteRow } from './base.js';

const TABLE = 'members';

export const list = ({ like, page, limit }) =>
  paginate(
    `SELECT m.*, t.name AS trainer_name FROM members m LEFT JOIN trainers t ON m.trainer_id = t.id
     WHERE m.name LIKE ? OR m.email LIKE ? OR m.phone LIKE ? ORDER BY m.id DESC`,
    [like, like, like], page, limit
  );

// Active members with a birthday this month
export const findBirthdays = () =>
  query(
    `SELECT id, name, phone, plan, dob FROM members
     WHERE MONTH(dob) = MONTH(NOW()) AND status = 'active'
     ORDER BY DAY(dob) ASC`
  );

// Number of fee + order rows pointing at a member
export const countLinked = async (id) => {
  const [{ n }] = await query(
    'SELECT (SELECT COUNT(*) FROM fees WHERE member_id = ?) + (SELECT COUNT(*) FROM orders WHERE member_id = ?) AS n',
    [id, id]
  );
  return n;
};

export const create = (data) => insertRow(TABLE, data);
export const update = (id, data) => updateRow(TABLE, id, data);
export const remove = (id) => deleteRow(TABLE, id);

// Active members whose birthday falls today or in the next `days` days.
// days_away: 0 = today, 1 = tomorrow, ...; turning = the age they reach on that birthday.
export const findBirthdaysWithin = (days) =>
  query(
    `SELECT id, name, phone, plan, days_away,
            TIMESTAMPDIFF(YEAR, dob, CURDATE() + INTERVAL days_away DAY) AS turning
     FROM (
       SELECT m.*, (SELECT d.n FROM (SELECT 0 AS n UNION ALL SELECT 1 UNION ALL SELECT 2 UNION ALL SELECT 3
                                     UNION ALL SELECT 4 UNION ALL SELECT 5 UNION ALL SELECT 6 UNION ALL SELECT 7) d
                    WHERE d.n <= ? AND DATE_FORMAT(m.dob, '%m-%d') = DATE_FORMAT(CURDATE() + INTERVAL d.n DAY, '%m-%d')
                    LIMIT 1) AS days_away
       FROM members m
       WHERE m.status = 'active' AND m.dob IS NOT NULL
     ) b
     WHERE days_away IS NOT NULL
     ORDER BY days_away, name`,
    [days]
  );

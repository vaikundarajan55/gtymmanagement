import * as Membership from '../models/MembershipModel.js';
import { listParams } from '../utils/http.js';

/**
 * @desc Get members whose plan period has ended (?filter=completed) or ends within 7 days (?filter=expiring)
 * @route GET /api/memberships/completed
 * @access Private (admin)
 */
export const completed = async (req, res) => {
  const { like, page, limit } = listParams(req.query);
  const filter = req.query.filter || 'completed';

  try {
    const result = await Membership.list({ filter, like, page, limit });
    res.json({ message: 'Memberships fetched successfully', ...result });
  } catch (error) {
    console.error('Error fetching memberships:', error);
    res.status(500).json({ message: 'Server error fetching memberships.' });
  }
};

/**
 * @desc Get membership counts: total, completed, expiring within 7 days, running
 * @route GET /api/memberships/stats
 * @access Private (admin)
 */
export const stats = async (_req, res) => {
  try {
    const row = await Membership.stats();
    res.json({ message: 'Membership stats fetched successfully', ...Object.fromEntries(Object.entries(row).map(([k, v]) => [k, Number(v || 0)])) });
  } catch (error) {
    console.error('Error fetching membership stats:', error);
    res.status(500).json({ message: 'Server error fetching membership stats.' });
  }
};

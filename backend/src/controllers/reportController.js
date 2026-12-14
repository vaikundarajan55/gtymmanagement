import * as Report from '../models/ReportModel.js';
import { listParams } from '../utils/http.js';
import { PLANS } from '../config/plans.js';

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const SOURCES = ['gym', 'online'];

/**
 * Helper: validates ?from=&to=&month=&year=&trainer_id=&search=&plan=&source= for the report model.
 * Every filter is optional; trainer_id=none means gym members with no trainer.
 * Returns { error } for a bad filter, otherwise { filters }.
 */
const buildFilters = (q) => {
  const filters = {};

  if (q.from) {
    if (!DATE.test(q.from)) return { error: 'Invalid from date' };
    filters.from = q.from;
  }
  if (q.to) {
    if (!DATE.test(q.to)) return { error: 'Invalid to date' };
    filters.to = q.to;
  }
  if (q.from && q.to && q.from > q.to) return { error: 'From date must be before To date' };
  if (q.month) {
    const month = Number.parseInt(q.month, 10);
    if (!(month >= 1 && month <= 12)) return { error: 'Invalid month' };
    filters.month = month;
  }
  if (q.year) {
    const year = Number.parseInt(q.year, 10);
    if (!(year >= 2000 && year <= 2100)) return { error: 'Invalid year' };
    filters.year = year;
  }
  if (q.trainer_id === 'none') {
    filters.trainerId = 'none';
  } else if (q.trainer_id) {
    const trainerId = Number.parseInt(q.trainer_id, 10);
    if (!(trainerId > 0)) return { error: 'Invalid trainer' };
    filters.trainerId = trainerId;
  }
  if (q.search) filters.search = String(q.search).trim().slice(0, 100);
  if (q.plan) {
    if (!Object.hasOwn(PLANS, q.plan)) return { error: 'Invalid plan' };
    filters.plan = q.plan;
  }
  if (q.source) {
    if (!SOURCES.includes(q.source)) return { error: 'Invalid source' };
    filters.source = q.source;
  }

  return { filters };
};

/**
 * @desc Plan collections report: gym fee records plus membership plans bought online.
 *       Filter by date range / month / year / trainer / member name / plan / source;
 *       ?group=member|month|year|plan returns totals per group instead of individual records.
 * @route GET /api/reports/fees
 * @access Private (admin)
 */
export const fees = async (req, res) => {
  const { page, limit } = listParams(req.query);
  const w = buildFilters(req.query);
  if (w.error) return res.status(400).json({ message: w.error });
  const group = String(req.query.group || '');
  if (group && !Report.GROUP_NAMES.includes(group)) return res.status(400).json({ message: 'Invalid group' });

  try {
    const list = group
      ? await Report.planGroups(group, w.filters, page, limit)
      : await Report.planList(w.filters, page, limit);
    const s = await Report.planSummary(w.filters);

    res.json({
      message: 'Report fetched successfully',
      group: group || null,
      ...list,
      summary: {
        records: Number(s.records),
        members: Number(s.members),
        collected: Number(s.collected),
        outstanding: Number(s.outstanding),
        gym_collected: Number(s.gym_collected),
        online_collected: Number(s.online_collected),
      },
    });
  } catch (error) {
    console.error('Error fetching plan report:', error);
    res.status(500).json({ message: 'Server error fetching report.' });
  }
};

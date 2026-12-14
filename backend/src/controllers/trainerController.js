import * as Trainer from '../models/TrainerModel.js';
import { listParams, pickFields, isBadValueError } from '../utils/http.js';
import { publishSiteUpdate } from '../utils/realtime.js';

const FIELDS = ['name', 'email', 'phone', 'specialization', 'experience', 'salary', 'status', 'joined_date'];
const REQUIRED = ['name'];

// Trainer names/experience appear on the website (team, class coach), so changes are published
const changed = () => publishSiteUpdate('trainers');

/**
 * @desc Get all trainers (paginated, searchable)
 * @route GET /api/trainers
 * @access Private (admin)
 */
export const list = async (req, res) => {
  const { like, page, limit } = listParams(req.query);
  try {
    const result = await Trainer.list({ like, page, limit });
    res.json({ message: 'Trainers fetched successfully', ...result });
  } catch (error) {
    console.error('Error fetching trainers:', error);
    res.status(500).json({ message: 'Server error fetching trainers.' });
  }
};

/**
 * @desc Get active trainers for the website "Meet the team" (no contact details or salary)
 * @route GET /api/trainers/team
 * @access Public
 */
export const team = async (_req, res) => {
  try {
    const rows = await Trainer.findTeam();
    res.json({ message: 'Team fetched successfully', data: rows });
  } catch (error) {
    console.error('Error fetching team:', error);
    res.status(500).json({ message: 'Server error fetching team.' });
  }
};

/**
 * @desc Create a trainer
 * @route POST /api/trainers
 * @access Private (admin)
 */
export const create = async (req, res) => {
  const data = pickFields(req.body, FIELDS);
  const missing = REQUIRED.filter((f) => data[f] == null);
  if (missing.length) return res.status(400).json({ message: `Required: ${missing.join(', ')}` });

  try {
    const id = await Trainer.create(data);
    changed();
    res.status(201).json({ message: 'Created successfully', id });
  } catch (error) {
    console.error('Error creating trainer:', error);
    if (error.code === 'ER_DUP_ENTRY') return res.status(409).json({ message: 'A trainer with this email already exists' });
    if (isBadValueError(error)) return res.status(400).json({ message: 'Invalid value in one of the fields' });
    res.status(500).json({ message: 'Server error creating trainer.' });
  }
};

/**
 * @desc Update a trainer
 * @route PUT /api/trainers/:id
 * @access Private (admin)
 */
export const update = async (req, res) => {
  const data = pickFields(req.body, FIELDS);
  const cleared = REQUIRED.filter((f) => f in data && data[f] == null);
  if (cleared.length) return res.status(400).json({ message: `Required: ${cleared.join(', ')}` });
  const cols = Object.keys(data);
  if (!cols.length) return res.status(400).json({ message: 'Nothing to update' });

  try {
    const updated = await Trainer.update(req.params.id, data);
    if (!updated) return res.status(404).json({ message: 'Record not found' });

    changed();
    res.json({ message: 'Updated successfully' });
  } catch (error) {
    console.error('Error updating trainer:', error);
    if (error.code === 'ER_DUP_ENTRY') return res.status(409).json({ message: 'A trainer with this email already exists' });
    if (isBadValueError(error)) return res.status(400).json({ message: 'Invalid value in one of the fields' });
    res.status(500).json({ message: 'Server error updating trainer.' });
  }
};

/**
 * @desc Delete a trainer (their members keep their record, with no trainer)
 * @route DELETE /api/trainers/:id
 * @access Private (admin)
 */
export const remove = async (req, res) => {
  const { id } = req.params;
  try {
    await Trainer.unassignMembers(id);

    const deleted = await Trainer.remove(id);
    if (!deleted) return res.status(404).json({ message: 'Record not found' });

    changed();
    res.json({ message: 'Deleted successfully' });
  } catch (error) {
    console.error('Error deleting trainer:', error);
    res.status(500).json({ message: 'Server error deleting trainer.' });
  }
};

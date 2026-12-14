import * as Member from '../models/MemberModel.js';
import { listParams, pickFields, isBadValueError } from '../utils/http.js';

const FIELDS = ['name', 'email', 'phone', 'dob', 'address', 'plan', 'trainer_id', 'status', 'join_date'];
const REQUIRED = ['name', 'phone'];

/**
 * @desc Get all members with trainer name (paginated, searchable)
 * @route GET /api/users
 * @access Private (admin)
 */
export const list = async (req, res) => {
  const { like, page, limit } = listParams(req.query);
  try {
    const result = await Member.list({ like, page, limit });
    res.json({ message: 'Members fetched successfully', ...result });
  } catch (error) {
    console.error('Error fetching members:', error);
    res.status(500).json({ message: 'Server error fetching members.' });
  }
};

/**
 * @desc Get active members with a birthday this month
 * @route GET /api/users/birthdays
 * @access Private (admin)
 */
export const birthdays = async (_req, res) => {
  try {
    const rows = await Member.findBirthdays();
    res.json({ message: 'Birthdays fetched successfully', data: rows });
  } catch (error) {
    console.error('Error fetching birthdays:', error);
    res.status(500).json({ message: 'Server error fetching birthdays.' });
  }
};

/**
 * @desc Create a member
 * @route POST /api/users
 * @access Private (admin)
 */
export const create = async (req, res) => {
  const data = pickFields(req.body, FIELDS);
  const missing = REQUIRED.filter((f) => data[f] == null);
  if (missing.length) return res.status(400).json({ message: `Required: ${missing.join(', ')}` });

  try {
    const id = await Member.create(data);
    res.status(201).json({ message: 'Created successfully', id });
  } catch (error) {
    console.error('Error creating member:', error);
    if (isBadValueError(error)) return res.status(400).json({ message: 'Invalid value in one of the fields' });
    res.status(500).json({ message: 'Server error creating member.' });
  }
};

/**
 * @desc Update a member
 * @route PUT /api/users/:id
 * @access Private (admin)
 */
export const update = async (req, res) => {
  const data = pickFields(req.body, FIELDS);
  const cleared = REQUIRED.filter((f) => f in data && data[f] == null);
  if (cleared.length) return res.status(400).json({ message: `Required: ${cleared.join(', ')}` });
  const cols = Object.keys(data);
  if (!cols.length) return res.status(400).json({ message: 'Nothing to update' });

  try {
    const updated = await Member.update(req.params.id, data);
    if (!updated) return res.status(404).json({ message: 'Record not found' });
    res.json({ message: 'Updated successfully' });
  } catch (error) {
    console.error('Error updating member:', error);
    if (isBadValueError(error)) return res.status(400).json({ message: 'Invalid value in one of the fields' });
    res.status(500).json({ message: 'Server error updating member.' });
  }
};

/**
 * @desc Delete a member (blocked while fee or order records point to them)
 * @route DELETE /api/users/:id
 * @access Private (admin)
 */
export const remove = async (req, res) => {
  const { id } = req.params;
  try {
    // The schema has no enforced foreign keys, so guard linked rows here
    const n = await Member.countLinked(id);
    if (n > 0) {
      return res.status(409).json({ message: 'This member has fee or order records. Delete those first, or mark the member inactive.' });
    }

    const deleted = await Member.remove(id);
    if (!deleted) return res.status(404).json({ message: 'Record not found' });
    res.json({ message: 'Deleted successfully' });
  } catch (error) {
    console.error('Error deleting member:', error);
    res.status(500).json({ message: 'Server error deleting member.' });
  }
};

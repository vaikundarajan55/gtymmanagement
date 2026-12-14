import * as Enquiry from '../models/EnquiryModel.js';
import { listParams, pickFields, isBadValueError } from '../utils/http.js';
import { notifyAdmins } from '../utils/realtime.js';

const FIELDS = ['name', 'email', 'phone', 'interest', 'plan', 'message', 'source', 'status'];
const REQUIRED = ['name'];

/**
 * @desc Get all enquiries (paginated)
 * @route GET /api/enquiries
 * @access Private (admin)
 */
export const list = async (req, res) => {
  const { page, limit } = listParams(req.query);
  try {
    const result = await Enquiry.list({ page, limit });
    res.json({ message: 'Enquiries fetched successfully', ...result });
  } catch (error) {
    console.error('Error fetching enquiries:', error);
    res.status(500).json({ message: 'Server error fetching enquiries.' });
  }
};

/**
 * @desc Submit the website enquiry form
 * @route POST /api/enquiries
 * @access Public
 */
export const submit = async (req, res) => {
  const { name, email, phone, interest, plan, message, source = 'Website' } = req.body;

  if (!String(name || '').trim()) {
    return res.status(400).json({ message: 'Please enter your name' });
  }

  try {
    const id = await Enquiry.submit({ name, email, phone, interest, plan, message, source });
    notifyAdmins('new_enquiry', { id, name });
    res.status(201).json({ message: 'Enquiry submitted successfully', id });
  } catch (error) {
    console.error('Error submitting enquiry:', error);
    if (isBadValueError(error)) return res.status(400).json({ message: 'Invalid value in one of the fields' });
    res.status(500).json({ message: 'Server error submitting enquiry.' });
  }
};

/**
 * @desc Create an enquiry from the admin panel
 * @route POST /api/enquiries/admin
 * @access Private (admin)
 */
export const create = async (req, res) => {
  const data = pickFields(req.body, FIELDS);
  const missing = REQUIRED.filter((f) => data[f] == null);
  if (missing.length) return res.status(400).json({ message: `Required: ${missing.join(', ')}` });

  try {
    const id = await Enquiry.create(data);
    res.status(201).json({ message: 'Created successfully', id });
  } catch (error) {
    console.error('Error creating enquiry:', error);
    if (isBadValueError(error)) return res.status(400).json({ message: 'Invalid value in one of the fields' });
    res.status(500).json({ message: 'Server error creating enquiry.' });
  }
};

/**
 * @desc Update an enquiry
 * @route PUT /api/enquiries/:id
 * @access Private (admin)
 */
export const update = async (req, res) => {
  const data = pickFields(req.body, FIELDS);
  const cleared = REQUIRED.filter((f) => f in data && data[f] == null);
  if (cleared.length) return res.status(400).json({ message: `Required: ${cleared.join(', ')}` });
  const cols = Object.keys(data);
  if (!cols.length) return res.status(400).json({ message: 'Nothing to update' });

  try {
    const updated = await Enquiry.update(req.params.id, data);
    if (!updated) return res.status(404).json({ message: 'Record not found' });
    res.json({ message: 'Updated successfully' });
  } catch (error) {
    console.error('Error updating enquiry:', error);
    if (isBadValueError(error)) return res.status(400).json({ message: 'Invalid value in one of the fields' });
    res.status(500).json({ message: 'Server error updating enquiry.' });
  }
};

/**
 * @desc Delete an enquiry
 * @route DELETE /api/enquiries/:id
 * @access Private (admin)
 */
export const remove = async (req, res) => {
  try {
    const deleted = await Enquiry.remove(req.params.id);
    if (!deleted) return res.status(404).json({ message: 'Record not found' });
    res.json({ message: 'Deleted successfully' });
  } catch (error) {
    console.error('Error deleting enquiry:', error);
    res.status(500).json({ message: 'Server error deleting enquiry.' });
  }
};

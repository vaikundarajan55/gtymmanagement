import * as Contact from '../models/ContactModel.js';
import { listParams, pickFields, isBadValueError } from '../utils/http.js';
import { notifyAdmins } from '../utils/realtime.js';

const FIELDS = ['name', 'email', 'phone', 'subject', 'message', 'status'];
const REQUIRED = ['name', 'message'];

/**
 * @desc Get all contact messages (paginated)
 * @route GET /api/contacts
 * @access Private (admin)
 */
export const list = async (req, res) => {
  const { page, limit } = listParams(req.query);
  try {
    const result = await Contact.list({ page, limit });
    res.json({ message: 'Contacts fetched successfully', ...result });
  } catch (error) {
    console.error('Error fetching contacts:', error);
    res.status(500).json({ message: 'Server error fetching contacts.' });
  }
};

/**
 * @desc Submit the website contact form
 * @route POST /api/contacts
 * @access Public
 */
export const submit = async (req, res) => {
  const { name, email, phone, subject, message } = req.body;

  if (!String(name || '').trim() || !String(message || '').trim()) {
    return res.status(400).json({ message: 'Please enter your name and message' });
  }

  try {
    const id = await Contact.submit({ name, email, phone, subject, message });
    notifyAdmins('new_contact', { id, name, email });
    res.status(201).json({ message: 'Message sent successfully', id });
  } catch (error) {
    console.error('Error submitting contact form:', error);
    if (isBadValueError(error)) return res.status(400).json({ message: 'Invalid value in one of the fields' });
    res.status(500).json({ message: 'Server error sending message.' });
  }
};

/**
 * @desc Create a contact record from the admin panel
 * @route POST /api/contacts/admin
 * @access Private (admin)
 */
export const create = async (req, res) => {
  const data = pickFields(req.body, FIELDS);
  const missing = REQUIRED.filter((f) => data[f] == null);
  if (missing.length) return res.status(400).json({ message: `Required: ${missing.join(', ')}` });

  try {
    const id = await Contact.create(data);
    res.status(201).json({ message: 'Created successfully', id });
  } catch (error) {
    console.error('Error creating contact:', error);
    if (isBadValueError(error)) return res.status(400).json({ message: 'Invalid value in one of the fields' });
    res.status(500).json({ message: 'Server error creating contact.' });
  }
};

/**
 * @desc Update a contact record
 * @route PUT /api/contacts/:id
 * @access Private (admin)
 */
export const update = async (req, res) => {
  const data = pickFields(req.body, FIELDS);
  const cleared = REQUIRED.filter((f) => f in data && data[f] == null);
  if (cleared.length) return res.status(400).json({ message: `Required: ${cleared.join(', ')}` });
  const cols = Object.keys(data);
  if (!cols.length) return res.status(400).json({ message: 'Nothing to update' });

  try {
    const updated = await Contact.update(req.params.id, data);
    if (!updated) return res.status(404).json({ message: 'Record not found' });
    res.json({ message: 'Updated successfully' });
  } catch (error) {
    console.error('Error updating contact:', error);
    if (isBadValueError(error)) return res.status(400).json({ message: 'Invalid value in one of the fields' });
    res.status(500).json({ message: 'Server error updating contact.' });
  }
};

/**
 * @desc Delete a contact record
 * @route DELETE /api/contacts/:id
 * @access Private (admin)
 */
export const remove = async (req, res) => {
  try {
    const deleted = await Contact.remove(req.params.id);
    if (!deleted) return res.status(404).json({ message: 'Record not found' });
    res.json({ message: 'Deleted successfully' });
  } catch (error) {
    console.error('Error deleting contact:', error);
    res.status(500).json({ message: 'Server error deleting contact.' });
  }
};

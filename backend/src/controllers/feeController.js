import * as Fee from '../models/FeeModel.js';
import * as Gym from '../models/GymModel.js';
import { GST_RATE } from '../config/plans.js';
import { listParams, pickFields, isBadValueError } from '../utils/http.js';

const FIELDS = ['member_id', 'plan', 'amount', 'paid_date', 'due_date', 'status', 'payment_mode', 'receipt_no'];
const REQUIRED = ['member_id', 'amount'];

/**
 * @desc Get all fees with member name (paginated, searchable)
 * @route GET /api/fees
 * @access Private (admin)
 */
export const list = async (req, res) => {
  const { like, page, limit } = listParams(req.query);
  try {
    const result = await Fee.list({ like, page, limit });
    res.json({ message: 'Fees fetched successfully', ...result });
  } catch (error) {
    console.error('Error fetching fees:', error);
    res.status(500).json({ message: 'Server error fetching fees.' });
  }
};

/**
 * @desc Create a fee record
 * @route POST /api/fees
 * @access Private (admin)
 */
export const create = async (req, res) => {
  const data = pickFields(req.body, FIELDS);
  const missing = REQUIRED.filter((f) => data[f] == null);
  if (missing.length) return res.status(400).json({ message: `Required: ${missing.join(', ')}` });

  try {
    const id = await Fee.create(data);
    res.status(201).json({ message: 'Created successfully', id });
  } catch (error) {
    console.error('Error creating fee:', error);
    if (isBadValueError(error)) return res.status(400).json({ message: 'Invalid value in one of the fields' });
    res.status(500).json({ message: 'Server error creating fee.' });
  }
};

/**
 * @desc Update a fee record
 * @route PUT /api/fees/:id
 * @access Private (admin)
 */
export const update = async (req, res) => {
  const data = pickFields(req.body, FIELDS);
  const cleared = REQUIRED.filter((f) => f in data && data[f] == null);
  if (cleared.length) return res.status(400).json({ message: `Required: ${cleared.join(', ')}` });
  const cols = Object.keys(data);
  if (!cols.length) return res.status(400).json({ message: 'Nothing to update' });

  try {
    const updated = await Fee.update(req.params.id, data);
    if (!updated) return res.status(404).json({ message: 'Record not found' });
    res.json({ message: 'Updated successfully' });
  } catch (error) {
    console.error('Error updating fee:', error);
    if (isBadValueError(error)) return res.status(400).json({ message: 'Invalid value in one of the fields' });
    res.status(500).json({ message: 'Server error updating fee.' });
  }
};

/**
 * @desc Delete a fee record
 * @route DELETE /api/fees/:id
 * @access Private (admin)
 */
export const remove = async (req, res) => {
  try {
    const deleted = await Fee.remove(req.params.id);
    if (!deleted) return res.status(404).json({ message: 'Record not found' });
    res.json({ message: 'Deleted successfully' });
  } catch (error) {
    console.error('Error deleting fee:', error);
    res.status(500).json({ message: 'Server error deleting fee.' });
  }
};

/**
 * @desc Get a fee as a printable plan invoice: member, plan validity, gym details and GST breakup.
 *       Fee amounts are what the member pays, so GST is taken as included in the amount.
 * @route GET /api/fees/:id/invoice
 * @access Private (admin)
 */
export const invoice = async (req, res) => {
  try {
    const fee = await Fee.findInvoice(req.params.id);
    if (!fee) return res.status(404).json({ message: 'Fee record not found' });

    const total = Number(fee.amount);
    const taxable = Math.round((total / (1 + GST_RATE)) * 100) / 100;
    const tax = Math.round((total - taxable) * 100) / 100;
    const cgst = Math.round((tax / 2) * 100) / 100;

    res.json({
      message: 'Invoice fetched successfully',
      invoice_no: fee.receipt_no || `FEE-${String(fee.id).padStart(6, '0')}`,
      invoice_date: fee.paid_date || fee.created_at,
      ...fee,
      gst_rate: GST_RATE,
      taxable,
      cgst,
      sgst: Math.round((tax - cgst) * 100) / 100,
      total,
      gym: (await Gym.getInvoiceDetails()) || {},
    });
  } catch (error) {
    console.error('Error fetching fee invoice:', error);
    res.status(500).json({ message: 'Server error fetching invoice.' });
  }
};

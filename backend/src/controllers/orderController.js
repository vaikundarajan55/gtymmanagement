import * as Order from '../models/OrderModel.js';
import { listParams, pickFields, isBadValueError } from '../utils/http.js';

const FIELDS = ['member_id', 'product_name', 'quantity', 'amount', 'status', 'order_date'];
const REQUIRED = ['member_id', 'product_name', 'amount'];

/**
 * @desc Get all orders with customer name (paginated, searchable)
 * @route GET /api/orders
 * @access Private (admin)
 */
export const list = async (req, res) => {
  const { like, page, limit } = listParams(req.query);
  try {
    const result = await Order.list({ like, page, limit });
    res.json({ message: 'Orders fetched successfully', ...result });
  } catch (error) {
    console.error('Error fetching orders:', error);
    res.status(500).json({ message: 'Server error fetching orders.' });
  }
};

/**
 * @desc Create an order
 * @route POST /api/orders
 * @access Private (admin)
 */
export const create = async (req, res) => {
  const data = pickFields(req.body, FIELDS);
  const missing = REQUIRED.filter((f) => data[f] == null);
  if (missing.length) return res.status(400).json({ message: `Required: ${missing.join(', ')}` });

  try {
    const id = await Order.create(data);
    res.status(201).json({ message: 'Created successfully', id });
  } catch (error) {
    console.error('Error creating order:', error);
    if (isBadValueError(error)) return res.status(400).json({ message: 'Invalid value in one of the fields' });
    res.status(500).json({ message: 'Server error creating order.' });
  }
};

/**
 * @desc Update an order
 * @route PUT /api/orders/:id
 * @access Private (admin)
 */
export const update = async (req, res) => {
  const data = pickFields(req.body, FIELDS);
  const cleared = REQUIRED.filter((f) => f in data && data[f] == null);
  if (cleared.length) return res.status(400).json({ message: `Required: ${cleared.join(', ')}` });
  const cols = Object.keys(data);
  if (!cols.length) return res.status(400).json({ message: 'Nothing to update' });

  try {
    const updated = await Order.update(req.params.id, data);
    if (!updated) return res.status(404).json({ message: 'Record not found' });
    res.json({ message: 'Updated successfully' });
  } catch (error) {
    console.error('Error updating order:', error);
    if (isBadValueError(error)) return res.status(400).json({ message: 'Invalid value in one of the fields' });
    res.status(500).json({ message: 'Server error updating order.' });
  }
};

/**
 * @desc Delete an order
 * @route DELETE /api/orders/:id
 * @access Private (admin)
 */
export const remove = async (req, res) => {
  try {
    const deleted = await Order.remove(req.params.id);
    if (!deleted) return res.status(404).json({ message: 'Record not found' });
    res.json({ message: 'Deleted successfully' });
  } catch (error) {
    console.error('Error deleting order:', error);
    res.status(500).json({ message: 'Server error deleting order.' });
  }
};

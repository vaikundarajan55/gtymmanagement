import * as Class from '../models/ClassModel.js';
import { listParams, pickFields, isBadValueError } from '../utils/http.js';
import { publishSiteUpdate } from '../utils/realtime.js';

const FIELDS = ['name', 'slug', 'category', 'level', 'price', 'duration_min', 'capacity', 'days', 'time_slots', 'trainer_id', 'description', 'status'];
const REQUIRED = ['name', 'slug', 'price', 'days', 'time_slots'];
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const csvList = (csv) => String(csv || '').split(',').map((s) => s.trim()).filter(Boolean);

// The booking page and timetable refresh as soon as a class is added, edited or hidden
const changed = () => publishSiteUpdate('classes');

/**
 * Helper: class schedules are free text in the admin form; normalise them so the booking page can parse them.
 * Returns an error message, or null when valid.
 */
const normaliseClass = (data) => {
  if (data.days != null) {
    const days = String(data.days).split(',').map((d) => d.trim().slice(0, 3).toLowerCase()).filter(Boolean)
      .map((d) => WEEKDAYS.find((w) => w.toLowerCase() === d));
    if (!days.length || days.includes(undefined)) return 'Days must be a comma list like Mon,Wed,Fri';
    data.days = WEEKDAYS.filter((w) => days.includes(w)).join(',');
  }
  if (data.time_slots != null) {
    const slots = String(data.time_slots).split(',').map((t) => t.trim().toUpperCase().replace(/\s+/g, ' ')).filter(Boolean)
      .map((t) => { const m = /^(\d{1,2}):(\d{2}) ?(AM|PM)$/.exec(t); return m && +m[1] >= 1 && +m[1] <= 12 && +m[2] < 60 ? `${+m[1]}:${m[2]} ${m[3]}` : null; });
    if (!slots.length || slots.includes(null)) return 'Times must be a comma list like 6:00 AM,6:30 PM';
    data.time_slots = [...new Set(slots)].join(',');
  }
  if (data.slug != null) {
    data.slug = String(data.slug).trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    if (!data.slug) return 'Slug must contain letters or numbers';
  }
  return null;
};

/**
 * @desc Get all classes with trainer name (paginated, searchable)
 * @route GET /api/classes
 * @access Private (admin)
 */
export const listAdmin = async (req, res) => {
  const { like, page, limit } = listParams(req.query);
  try {
    const result = await Class.list({ like, page, limit });
    res.json({ message: 'Classes fetched successfully', ...result });
  } catch (error) {
    console.error('Error fetching classes:', error);
    res.status(500).json({ message: 'Server error fetching classes.' });
  }
};

/**
 * @desc Get seats left per time slot of a class on a date
 * @route GET /api/classes/:id/availability?date=YYYY-MM-DD
 * @access Public
 */
export const availability = async (req, res) => {
  const { date } = req.query;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '')) {
    return res.status(400).json({ message: 'date must be YYYY-MM-DD' });
  }

  try {
    const cls = await Class.findActiveById(req.params.id);
    if (!cls) return res.status(404).json({ message: 'Class not found' });

    // Seats already taken by paid bookings for this class on this date
    const rows = await Class.bookedBySlot(cls.id, date);
    const booked = Object.fromEntries(rows.map((r) => [r.time_slot, Number(r.n)]));

    res.json({
      message: 'Availability fetched successfully',
      data: Object.fromEntries(csvList(cls.time_slots).map((s) => [s, Math.max(0, cls.capacity - (booked[s] || 0))])),
    });
  } catch (error) {
    console.error('Error fetching class availability:', error);
    res.status(500).json({ message: 'Server error fetching availability.' });
  }
};

/**
 * @desc Create a class
 * @route POST /api/classes
 * @access Private (admin)
 */
export const create = async (req, res) => {
  const data = pickFields(req.body, FIELDS);

  const invalid = normaliseClass(data);
  if (invalid) return res.status(400).json({ message: invalid });
  const missing = REQUIRED.filter((f) => data[f] == null);
  if (missing.length) return res.status(400).json({ message: `Required: ${missing.join(', ')}` });

  try {
    const id = await Class.create(data);
    changed();
    res.status(201).json({ message: 'Created successfully', id });
  } catch (error) {
    console.error('Error creating class:', error);
    if (error.code === 'ER_DUP_ENTRY') return res.status(409).json({ message: 'A class with this slug already exists' });
    if (isBadValueError(error)) return res.status(400).json({ message: 'Invalid value in one of the fields' });
    res.status(500).json({ message: 'Server error creating class.' });
  }
};

/**
 * @desc Update a class
 * @route PUT /api/classes/:id
 * @access Private (admin)
 */
export const update = async (req, res) => {
  const data = pickFields(req.body, FIELDS);

  const invalid = normaliseClass(data);
  if (invalid) return res.status(400).json({ message: invalid });
  const cleared = REQUIRED.filter((f) => f in data && data[f] == null);
  if (cleared.length) return res.status(400).json({ message: `Required: ${cleared.join(', ')}` });
  const cols = Object.keys(data);
  if (!cols.length) return res.status(400).json({ message: 'Nothing to update' });

  try {
    const updated = await Class.update(req.params.id, data);
    if (!updated) return res.status(404).json({ message: 'Record not found' });

    changed();
    res.json({ message: 'Updated successfully' });
  } catch (error) {
    console.error('Error updating class:', error);
    if (error.code === 'ER_DUP_ENTRY') return res.status(409).json({ message: 'A class with this slug already exists' });
    if (isBadValueError(error)) return res.status(400).json({ message: 'Invalid value in one of the fields' });
    res.status(500).json({ message: 'Server error updating class.' });
  }
};

/**
 * @desc Delete a class
 * @route DELETE /api/classes/:id
 * @access Private (admin)
 */
export const remove = async (req, res) => {
  try {
    const deleted = await Class.remove(req.params.id);
    if (!deleted) return res.status(404).json({ message: 'Record not found' });

    changed();
    res.json({ message: 'Deleted successfully' });
  } catch (error) {
    console.error('Error deleting class:', error);
    res.status(500).json({ message: 'Server error deleting class.' });
  }
};

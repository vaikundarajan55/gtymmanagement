import * as Gym from '../models/GymModel.js';
import { pickFields, isBadValueError } from '../utils/http.js';
import { publishSiteUpdate } from '../utils/realtime.js';

// Single-row settings table (id = 1): update only
const GYM_FIELDS = [
  'name', 'tagline', 'phone', 'email', 'address', 'gstin', 'weekday_hours', 'saturday_hours', 'sunday_hours',
  'about_heading', 'about_story', 'mission', 'vision', 'core_values', 'founded_year',
  'members_count', 'trainers_count', 'machines_count',
];

/**
 * @desc Get gym details (name, contact, hours, About Us) shown on every website page
 * @route GET /api/gym
 * @access Public
 */
export const get = async (_req, res) => {
  try {
    res.json({ message: 'Gym details fetched successfully', ...((await Gym.get()) || {}) });
  } catch (error) {
    console.error('Error fetching gym details:', error);
    res.status(500).json({ message: 'Server error fetching gym details.' });
  }
};

/**
 * @desc Update gym details
 * @route PUT /api/gym
 * @access Private (admin)
 */
export const update = async (req, res) => {
  const data = pickFields(req.body, GYM_FIELDS);

  if ('name' in data && !data.name) return res.status(400).json({ message: 'Gym name is required' });
  const cols = Object.keys(data);
  if (!cols.length) return res.status(400).json({ message: 'Nothing to update' });

  try {
    await Gym.save(data);
    const gym = await Gym.get();

    publishSiteUpdate('gym');
    res.json({ message: 'Gym details updated', gym: gym || {} });
  } catch (error) {
    console.error('Error updating gym details:', error);
    if (isBadValueError(error)) return res.status(400).json({ message: 'Invalid value in one of the fields' });
    res.status(500).json({ message: 'Server error updating gym details.' });
  }
};

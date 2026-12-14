import * as Banner from '../models/BannerModel.js';
import { listParams, pickFields, isBadValueError } from '../utils/http.js';
import { saveImage, removeUpload } from '../utils/uploads.js';
import { publishSiteUpdate } from '../utils/realtime.js';

const FOLDER = 'banners';
const FIELDS = ['tag', 'title', 'highlight', 'subtitle', 'image_url', 'button_text', 'button_link', 'sort_order', 'status'];
const REQUIRED = ['title', 'image_url'];

// Button links go straight into <a href>: allow only site paths and http(s) URLs (never javascript:)
const SAFE_LINK = /^(\/(?!\/)[^\s]*|https?:\/\/[^\s]+)$/i;
const SAFE_IMAGE = /^(\/uploads\/banners\/[a-f0-9]+\.(png|jpe?g|webp)|https:\/\/[^\s]+)$/i;

const changed = () => publishSiteUpdate('banners');

/**
 * Helper: trims text fields and checks links/images. Returns an error message, or null when valid.
 */
const normaliseBanner = (data) => {
  for (const f of ['tag', 'title', 'highlight', 'subtitle', 'button_text', 'button_link', 'image_url']) {
    if (typeof data[f] === 'string') data[f] = data[f].trim() || null;
  }
  if (data.image_url != null && !SAFE_IMAGE.test(data.image_url)) return 'Image must be an uploaded file or an https:// URL';
  if (data.button_link != null && !SAFE_LINK.test(data.button_link)) return 'Button link must start with / (a site page) or http(s)://';
  if (data.button_text && !data.button_link && 'button_link' in data) return 'Add a button link or clear the button text';
  if (data.sort_order != null) {
    const n = Number.parseInt(data.sort_order, 10);
    if (Number.isNaN(n)) return 'Order must be a number';
    data.sort_order = n;
  }
  return null;
};

/**
 * @desc Get active banners for the home page slider
 * @route GET /api/banners/active
 * @access Public
 */
export const active = async (_req, res) => {
  try {
    const rows = await Banner.findActive();
    res.json({ message: 'Banners fetched successfully', data: rows });
  } catch (error) {
    console.error('Error fetching active banners:', error);
    res.status(500).json({ message: 'Server error fetching banners.' });
  }
};

/**
 * @desc Get all banners (paginated, searchable)
 * @route GET /api/banners
 * @access Private (admin)
 */
export const list = async (req, res) => {
  const { like, page, limit } = listParams(req.query);
  try {
    const result = await Banner.list({ like, page, limit });
    res.json({ message: 'Banners fetched successfully', ...result });
  } catch (error) {
    console.error('Error fetching banners:', error);
    res.status(500).json({ message: 'Server error fetching banners.' });
  }
};

/**
 * @desc Upload a banner image; returns the path to store in image_url
 * @route POST /api/banners/upload
 * @access Private (admin)
 */
export const upload = async (req, res) => {
  try {
    const url = await saveImage(req.body.image, FOLDER);
    res.status(201).json({ message: 'Image uploaded successfully', url });
  } catch (error) {
    console.error('Error uploading banner image:', error);
    if (error.status) return res.status(error.status).json({ message: error.message });
    res.status(500).json({ message: 'Server error uploading image.' });
  }
};

/**
 * @desc Create a banner
 * @route POST /api/banners
 * @access Private (admin)
 */
export const create = async (req, res) => {
  const data = pickFields(req.body, FIELDS);

  const invalid = normaliseBanner(data);
  if (invalid) return res.status(400).json({ message: invalid });
  const missing = REQUIRED.filter((f) => data[f] == null);
  if (missing.length) return res.status(400).json({ message: `Required: ${missing.join(', ')}` });

  try {
    const id = await Banner.create(data);
    changed();
    res.status(201).json({ message: 'Created successfully', id });
  } catch (error) {
    console.error('Error creating banner:', error);
    if (isBadValueError(error)) return res.status(400).json({ message: 'Invalid value in one of the fields' });
    res.status(500).json({ message: 'Server error creating banner.' });
  }
};

/**
 * @desc Update a banner (when the image is replaced, the old uploaded file is deleted)
 * @route PUT /api/banners/:id
 * @access Private (admin)
 */
export const update = async (req, res) => {
  const { id } = req.params;
  const data = pickFields(req.body, FIELDS);

  const invalid = normaliseBanner(data);
  if (invalid) return res.status(400).json({ message: invalid });
  const cleared = REQUIRED.filter((f) => f in data && data[f] == null);
  if (cleared.length) return res.status(400).json({ message: `Required: ${cleared.join(', ')}` });
  const cols = Object.keys(data);
  if (!cols.length) return res.status(400).json({ message: 'Nothing to update' });

  try {
    const before = await Banner.findById(id);
    if (!before) return res.status(404).json({ message: 'Record not found' });

    await Banner.update(id, data);
    if ('image_url' in req.body && req.body.image_url !== before.image_url) await removeUpload(before.image_url, FOLDER);

    changed();
    res.json({ message: 'Updated successfully' });
  } catch (error) {
    console.error('Error updating banner:', error);
    if (isBadValueError(error)) return res.status(400).json({ message: 'Invalid value in one of the fields' });
    res.status(500).json({ message: 'Server error updating banner.' });
  }
};

/**
 * @desc Delete a banner and its uploaded image
 * @route DELETE /api/banners/:id
 * @access Private (admin)
 */
export const remove = async (req, res) => {
  const { id } = req.params;
  try {
    const before = await Banner.findById(id);
    if (!before) return res.status(404).json({ message: 'Record not found' });

    await Banner.remove(id);
    await removeUpload(before.image_url, FOLDER);

    changed();
    res.json({ message: 'Deleted successfully' });
  } catch (error) {
    console.error('Error deleting banner:', error);
    res.status(500).json({ message: 'Server error deleting banner.' });
  }
};

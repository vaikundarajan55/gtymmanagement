import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import * as Admin from '../models/AdminModel.js';

const JWT_SECRET = () => process.env.JWT_SECRET || 'gym_secret_key_2024';
const JWT_EXPIRES = () => process.env.JWT_EXPIRES || '7d';

/**
 * @desc Admin login
 * @route POST /api/auth/login
 * @access Public
 */
export const login = async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: 'Email and password required' });
  }

  try {
    const admin = await Admin.findByEmail(email);

    if (!admin || !(await bcrypt.compare(password, admin.password))) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const token = jwt.sign({ id: admin.id, email: admin.email, role: 'admin' }, JWT_SECRET(), { expiresIn: JWT_EXPIRES() });
    const { password: _, ...user } = admin;
    res.json({ message: 'Login successful', token, user });
  } catch (error) {
    console.error('Error during admin login:', error);
    res.status(500).json({ message: 'Server error during login.' });
  }
};

/**
 * @desc Change the logged-in admin's password
 * @route PUT /api/auth/change-password
 * @access Private (admin)
 */
export const changePassword = async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  try {
    const admin = await Admin.findById(req.user.id);

    if (!admin) {
      return res.status(404).json({ message: 'Admin not found' });
    }
    if (!(await bcrypt.compare(String(currentPassword || ''), admin.password))) {
      return res.status(400).json({ message: 'Current password is incorrect' });
    }
    if (String(newPassword || '').length < 6) {
      return res.status(400).json({ message: 'New password must be at least 6 characters' });
    }

    const hash = await bcrypt.hash(newPassword, 12);
    await Admin.updatePassword(req.user.id, hash);

    res.json({ message: 'Password changed successfully' });
  } catch (error) {
    console.error('Error changing admin password:', error);
    res.status(500).json({ message: 'Server error changing password.' });
  }
};

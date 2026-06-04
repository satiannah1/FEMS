import express from 'express';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import crypto from 'crypto';
import User from '../models/User.js';
import PasswordResetToken from '../models/PasswordResetToken.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validateUserData, validatePasswordChange, hasValidationErrors } from '../utils/validate.js';
import { parsePagination, paginationMeta } from '../utils/pagination.js';
import { sendPasswordResetEmail, isSmtpConfigured } from '../services/mailer.js';

const router = express.Router();

// Blacklisted tokens (in-memory for simplicity; use Redis in production)
const tokenBlacklist = new Set();

function signToken(userId) {
  return jwt.sign({ userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
}

/**
 * @swagger
 * /api/auth/register:
 *   post:
 *     summary: Register a new user account
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [firstName, lastName, email, password]
 *             properties:
 *               firstName:
 *                 type: string
 *                 example: "John"
 *               lastName:
 *                 type: string
 *                 example: "Doe"
 *               email:
 *                 type: string
 *                 format: email
 *                 example: "john.doe@twzltd.com"
 *               password:
 *                 type: string
 *                 minLength: 6
 *                 example: "password123"
 *               role:
 *                 type: string
 *                 enum: [admin, inspector, user]
 *                 default: user
 *                 example: "user"
 *     responses:
 *       201:
 *         description: User registered successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 user:
 *                   $ref: '#/components/schemas/User'
 *                 token:
 *                   type: string
 *                 message:
 *                   type: string
 *       400:
 *         $ref: '#/components/responses/ValidationError'
 *       409:
 *         description: Email already exists
 */
router.post('/register', async (req, res) => {
  try {
    const { firstName, lastName, email, password, role, companyId } = req.body;

    // Validate input data
    const validationErrors = validateUserData({ firstName, lastName, email, password, role }, true);
    if (hasValidationErrors(validationErrors)) {
      return res.status(400).json({ message: 'Validation failed', errors: validationErrors });
    }

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(409).json({ message: 'Email already registered' });
    }

    // Public registration is restricted to 'user' role only.
    // admin / inspector accounts must be created by an existing admin via POST /admin/create-user
    const assignedRole = 'user';

    const user = await User.create({
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      email: email.toLowerCase().trim(),
      password,
      role: assignedRole,
      company: companyId || null,
    });

    const token = signToken(user._id);
    res.status(201).json({ user, token });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/**
 * @swagger
 * /api/auth/login:
 *   post:
 *     summary: Login and receive JWT
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email:
 *                 type: string
 *               password:
 *                 type: string
 *     responses:
 *       200:
 *         description: Login successful, returns token
 *       401:
 *         description: Invalid credentials
 */
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    // Basic email format validation
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ message: 'Invalid email format' });
    }

    const user = await User.findOne({ email: email.toLowerCase() }).populate('company', 'name registrationId');
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    if (!user.isActive) {
      return res.status(403).json({ message: 'Account is deactivated. Contact admin.' });
    }

    const token = signToken(user._id);
    res.json({ user, token });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/**
 * @swagger
 * /api/auth/logout:
 *   post:
 *     summary: Logout - invalidate the token
 *     tags: [Auth]
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: Logged out successfully
 */
router.post('/logout', authenticate, (req, res) => {
  const header = req.headers.authorization;
  if (header?.startsWith('Bearer ')) {
    const token = header.split(' ')[1];
    tokenBlacklist.add(token);
  }
  res.json({ message: 'Logged out successfully' });
});

/**
 * @swagger
 * /api/auth/me:
 *   get:
 *     summary: Get current user profile
 *     tags: [Auth]
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: Current user profile
 */
router.get('/me', authenticate, (req, res) => {
  res.json({ user: req.user });
});

/** List inspectors — for scheduling inspections (all authenticated roles) */
router.get('/inspectors', authenticate, async (_req, res) => {
  try {
    const inspectors = await User.find({ role: 'inspector', isActive: true })
      .select('firstName lastName email company')
      .populate('company', 'name')
      .sort({ firstName: 1 });
    res.json({ inspectors });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/**
 * @swagger
 * /api/auth/users:
 *   get:
 *     summary: List all users (admin only)
 *     tags: [Auth]
 *     security:
 *       - BearerAuth: []
 */
router.get('/users', authenticate, authorize('admin'), async (req, res) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);

    const filter = {};
    if (req.query.role) filter.role = req.query.role;
    if (req.query.search) {
      filter.$or = [
        { firstName: { $regex: req.query.search, $options: 'i' } },
        { lastName: { $regex: req.query.search, $options: 'i' } },
        { email: { $regex: req.query.search, $options: 'i' } },
      ];
    }

    const [users, total] = await Promise.all([
      User.find(filter)
        .select('-password')
        .populate('company', 'name')
        .skip(skip)
        .limit(limit)
        .sort({ createdAt: -1 }),
      User.countDocuments(filter),
    ]);

    res.json({
      users,
      pagination: paginationMeta(page, limit, total),
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/**
 * @swagger
 * /api/auth/users/{id}:
 *   patch:
 *     summary: Update a user (admin only)
 *     tags: [Auth]
 *     security:
 *       - BearerAuth: []
 */
router.patch('/users/:id', authenticate, authorize('admin'), async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const { role, isActive, companyId } = req.body;
    if (role && ['admin', 'inspector', 'user'].includes(role)) user.role = role;
    if (typeof isActive === 'boolean') user.isActive = isActive;
    if (companyId !== undefined) user.company = companyId || null;

    await user.save();
    res.json({ user });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/**
 * @swagger
 * /api/auth/admin/create-user:
 *   post:
 *     summary: Admin creates an admin or inspector account with credentials
 *     tags: [Auth]
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [firstName, lastName, email, password, role]
 *             properties:
 *               firstName:
 *                 type: string
 *               lastName:
 *                 type: string
 *               email:
 *                 type: string
 *               password:
 *                 type: string
 *                 minLength: 6
 *               role:
 *                 type: string
 *                 enum: [admin, inspector]
 *               companyId:
 *                 type: string
 *     responses:
 *       201:
 *         description: Account created by admin
 *       400:
 *         description: Validation error
 *       409:
 *         description: Email already registered
 */
router.post('/admin/create-user', authenticate, authorize('admin'), async (req, res) => {
  try {
    const { firstName, lastName, email, password, role, companyId } = req.body;

    // Validate input data
    const validationErrors = validateUserData({ firstName, lastName, email, password, role }, true);
    if (hasValidationErrors(validationErrors)) {
      return res.status(400).json({ message: 'Validation failed', errors: validationErrors });
    }

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(409).json({ message: 'Email already registered' });
    }

    const user = await User.create({
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      email: email.toLowerCase().trim(),
      password,
      role,
      company: companyId || null,
    });

    const populated = await User.findById(user._id)
      .select('-password')
      .populate('company', 'name registrationId');

    res.status(201).json({
      user: populated,
      message: `${role.charAt(0).toUpperCase() + role.slice(1)} account created successfully`,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/**
 * @swagger
 * /api/auth/profile:
 *   put:
 *     summary: Update own profile (firstName, lastName, email)
 *     tags: [Auth]
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               firstName:
 *                 type: string
 *               lastName:
 *                 type: string
 *               email:
 *                 type: string
 *     responses:
 *       200:
 *         description: Profile updated
 *       409:
 *         description: Email already in use
 */
router.put('/profile', authenticate, async (req, res) => {
  try {
    const { firstName, lastName, email } = req.body;

    // Validate input data (excluding password since it's a profile update)
    const validationErrors = validateUserData({ firstName, lastName, email }, false);
    if (hasValidationErrors(validationErrors)) {
      return res.status(400).json({ message: 'Validation failed', errors: validationErrors });
    }

    const user = await User.findById(req.user._id);

    if (firstName) user.firstName = firstName.trim();
    if (lastName) user.lastName = lastName.trim();

    if (email && email.toLowerCase() !== user.email) {
      const existing = await User.findOne({ email: email.toLowerCase(), _id: { $ne: user._id } });
      if (existing) {
        return res.status(409).json({ message: 'Email is already in use by another account' });
      }
      user.email = email.toLowerCase().trim();
    }

    await user.save();
    // Return fresh populated user
    const updated = await User.findById(user._id).select('-password').populate('company', 'name registrationId');
    res.json({ user: updated, message: 'Profile updated successfully' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/**
 * @swagger
 * /api/auth/change-password:
 *   post:
 *     summary: Change own password (must know current password)
 *     tags: [Auth]
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [currentPassword, newPassword]
 *             properties:
 *               currentPassword:
 *                 type: string
 *               newPassword:
 *                 type: string
 *                 minLength: 6
 *     responses:
 *       200:
 *         description: Password changed successfully
 *       400:
 *         description: Current password incorrect or validation error
 */
router.post('/change-password', authenticate, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    // Validate password change data
    const validationErrors = validatePasswordChange({ currentPassword, newPassword });
    if (hasValidationErrors(validationErrors)) {
      return res.status(400).json({ message: 'Validation failed', errors: validationErrors });
    }

    // Need the password field which is stripped by default
    const user = await User.findById(req.user._id).select('+password');
    const isCorrect = await user.comparePassword(currentPassword);
    if (!isCorrect) {
      return res.status(400).json({ message: 'Current password is incorrect' });
    }

    user.password = newPassword; // pre-save hook will hash it
    await user.save();

    // Blacklist current token so user must log in again with new password
    const header = req.headers.authorization;
    if (header?.startsWith('Bearer ')) {
      tokenBlacklist.add(header.split(' ')[1]);
    }

    res.json({ message: 'Password changed successfully. Please log in again with your new password.' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

function generateResetCode() {
  return crypto.randomInt(100000, 999999).toString();
}

/**
 * @swagger
 * /api/auth/forgot-password:
 *   post:
 *     summary: Request a password reset code (sent via SMTP email)
 *     tags: [Auth]
 */
router.post('/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ message: 'Email is required' });
    }

    const genericMessage =
      'If that email is registered, a password reset code has been sent to your inbox.';

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.json({ message: genericMessage });
    }

    if (!user.isActive) {
      return res.json({ message: genericMessage });
    }

    const resetToken = generateResetCode();
    const tokenHash = await bcrypt.hash(resetToken, 10);
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

    await PasswordResetToken.updateMany({ user: user._id, used: false }, { used: true });

    await PasswordResetToken.create({
      user: user._id,
      tokenHash,
      expiresAt,
    });

    if (!isSmtpConfigured()) {
      console.log(`[forgot-password] SMTP not configured. Dev reset code for ${user.email}: ${resetToken}`);
      return res.json({
        message: `${genericMessage} (SMTP is not configured — see server console for the reset code.)`,
        expiresIn: '15 minutes',
        emailSent: false,
        smtpConfigured: false,
      });
    }

    await sendPasswordResetEmail({
      to: user.email,
      firstName: user.firstName,
      resetToken,
    });

    res.json({
      message: genericMessage,
      expiresIn: '15 minutes',
      emailSent: true,
      smtpConfigured: true,
    });
  } catch (err) {
    console.error('[forgot-password]', err);
    res.status(503).json({
      message: err.message || 'Unable to send reset email. Check SMTP settings and restart the server.',
      emailSent: false,
      smtpConfigured: isSmtpConfigured(),
    });
  }
});

/**
 * @swagger
 * /api/auth/reset-password:
 *   post:
 *     summary: Reset password using code from email
 *     tags: [Auth]
 */
router.post('/reset-password', async (req, res) => {
  try {
    const { email, resetToken, newPassword } = req.body;

    if (!email || !resetToken || !newPassword) {
      return res.status(400).json({ message: 'Email, reset code, and new password are required' });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ message: 'New password must be at least 6 characters' });
    }

    if (newPassword.length > 128) {
      return res.status(400).json({ message: 'Password is too long (max 128 characters)' });
    }

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(400).json({ message: 'Invalid or expired reset code' });
    }

    const candidates = await PasswordResetToken.find({
      user: user._id,
      used: false,
      expiresAt: { $gt: new Date() },
    }).sort({ createdAt: -1 });

    let matched = null;
    for (const record of candidates) {
      if (await bcrypt.compare(resetToken.trim(), record.tokenHash)) {
        matched = record;
        break;
      }
    }

    if (!matched) {
      return res.status(400).json({ message: 'Invalid or expired reset code' });
    }

    user.password = newPassword;
    await user.save();

    matched.used = true;
    await matched.save();
    await PasswordResetToken.updateMany(
      { user: user._id, used: false },
      { used: true }
    );

    res.json({ message: 'Password reset successfully. You can now log in with your new password.' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export { tokenBlacklist };
export default router;

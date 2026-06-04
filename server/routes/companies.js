import express from 'express';
import Company from '../models/Company.js';
import FireExtinguisher from '../models/FireExtinguisher.js';
import Notification from '../models/Notification.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validateCompanyData, hasValidationErrors } from '../utils/validate.js';
import { parsePagination, paginationMeta } from '../utils/pagination.js';

const router = express.Router();
router.use(authenticate);

/**
 * @swagger
 * /api/companies:
 *   get:
 *     summary: List all companies
 *     tags: [Companies]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema: { type: integer }
 *       - in: query
 *         name: limit
 *         schema: { type: integer }
 *     responses:
 *       200:
 *         description: List of companies
 */
router.get('/', async (req, res) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);

    let filter = {};
    if (req.user.role === 'user') {
      if (!req.user.company) return res.json({ companies: [], pagination: { page, limit, total: 0, pages: 0 } });
      filter._id = req.user.company._id || req.user.company;
    }
    // admin & inspector: all companies (inspector needs visibility for field work)

    const [companies, total] = await Promise.all([
      Company.find(filter).sort({ name: 1 }).skip(skip).limit(limit),
      Company.countDocuments(filter),
    ]);

    res.json({ companies, pagination: paginationMeta(page, limit, total) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/**
 * @swagger
 * /api/companies/{id}:
 *   get:
 *     summary: Get company details with extinguishers
 *     tags: [Companies]
 *     security:
 *       - BearerAuth: []
 */
router.get('/:id', async (req, res) => {
  try {
    const company = await Company.findById(req.params.id);
    if (!company) return res.status(404).json({ message: 'Company not found' });

    if (req.user.role !== 'admin') {
      const userCompany = String(req.user.company?._id || req.user.company);
      if (userCompany !== String(company._id)) {
        return res.status(403).json({ message: 'Access denied' });
      }
    }

    const extinguishers = await FireExtinguisher.find({ company: company._id }).sort({ expiryDate: 1 });
    res.json({ company, extinguishers });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/**
 * @swagger
 * /api/companies:
 *   post:
 *     summary: Create a company
 *     tags: [Companies]
 *     security:
 *       - BearerAuth: []
 */
router.post('/', authorize('admin'), async (req, res) => {
  try {
    const { name, registrationId, address, contactEmail, phone } = req.body;
    
    // Validate company data
    const validationErrors = validateCompanyData({ name, registrationId, address, contactEmail, phone }, false);
    if (hasValidationErrors(validationErrors)) {
      return res.status(400).json({ message: 'Validation failed', errors: validationErrors });
    }

    const company = await Company.create({ name: name.trim(), registrationId: registrationId.trim(), address, contactEmail, phone });

    res.status(201).json(company);
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: 'Registration ID already exists' });
    }
    res.status(500).json({ message: err.message });
  }
});

/**
 * @swagger
 * /api/companies/{id}:
 *   put:
 *     summary: Update a company
 *     tags: [Companies]
 *     security:
 *       - BearerAuth: []
 */
router.put('/:id', authorize('admin'), async (req, res) => {
  try {
    const company = await Company.findById(req.params.id);
    if (!company) return res.status(404).json({ message: 'Company not found' });

    const { name, address, contactEmail, phone } = req.body;
    
    // Validate company data (for edit, so no registration ID required)
    const validationErrors = validateCompanyData({ name, address, contactEmail, phone }, true);
    if (hasValidationErrors(validationErrors)) {
      return res.status(400).json({ message: 'Validation failed', errors: validationErrors });
    }

    if (name) company.name = name.trim();
    if (address !== undefined) company.address = address;
    if (contactEmail) company.contactEmail = contactEmail;
    if (phone !== undefined) company.phone = phone;
    await company.save();
    res.json(company);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/**
 * @swagger
 * /api/companies/{id}/notify-police:
 *   post:
 *     summary: Log police contact for expired extinguishers
 *     tags: [Companies]
 *     security:
 *       - BearerAuth: []
 */
router.post('/:id/notify-police', authorize('inspector'), async (req, res) => {
  try {
    const company = await Company.findById(req.params.id);
    if (!company) return res.status(404).json({ message: 'Company not found' });

    const expiredCount = await FireExtinguisher.countDocuments({ company: company._id, status: 'expired' });
    if (expiredCount === 0) {
      return res.status(400).json({ message: 'No expired extinguishers for this company' });
    }

    const expiredNotifications = await Notification.find({ company: company._id, type: 'expired' });
    if (expiredNotifications.length > 0 && !expiredNotifications.every((n) => n.seen)) {
      return res.status(400).json({
        message: 'All expired extinguisher notifications must be marked as seen before logging police contact',
      });
    }

    company.policeNotifiedAt = new Date();
    company.policeNotifiedBy = req.user._id;
    await company.save();

    res.json({
      message: `Police contact logged for ${company.name}. ${expiredCount} expired extinguisher(s) on record.`,
      company,
      expiredCount,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;

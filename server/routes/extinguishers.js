import express from 'express';
import FireExtinguisher from '../models/FireExtinguisher.js';
import Company from '../models/Company.js';
import MaintenanceLog from '../models/MaintenanceLog.js';
import Inspection from '../models/Inspection.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { computeExtinguisherStatus } from '../utils/status.js';
import { parsePagination, paginationMeta } from '../utils/pagination.js';

const router = express.Router();
const warningDays = () => Number(process.env.EXPIRY_WARNING_DAYS) || 30;

router.use(authenticate);

async function syncCompanyCount(companyId) {
  const count = await FireExtinguisher.countDocuments({ company: companyId });
  await Company.findByIdAndUpdate(companyId, { extinguisherCount: count });
}

function canAccessCompany(user, companyId) {
  if (user.role === 'admin') return true;
  return String(user.company?._id || user.company) === String(companyId);
}

/**
 * @swagger
 * /api/extinguishers:
 *   get:
 *     summary: List all extinguishers with pagination
 *     tags: [Extinguishers]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [active, expiring_soon, expired]
 *       - in: query
 *         name: company
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Paginated list of extinguishers
 */
router.get('/', async (req, res) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);

    const filter = {};
    if (req.query.company) {
      filter.company = req.query.company;
    } else if (req.user.role !== 'admin' && req.user.company) {
      filter.company = req.user.company._id || req.user.company;
    }

    if (req.query.status) filter.status = req.query.status;
    if (req.query.type) filter.type = req.query.type;
    if (req.query.search) {
      filter.$or = [
        { serialNumber: { $regex: req.query.search, $options: 'i' } },
        { location: { $regex: req.query.search, $options: 'i' } },
      ];
    }

    const [extinguishers, total] = await Promise.all([
      FireExtinguisher.find(filter)
        .populate('company', 'name registrationId')
        .sort({ expiryDate: 1 })
        .skip(skip)
        .limit(limit),
      FireExtinguisher.countDocuments(filter),
    ]);

    res.json({
      extinguishers,
      pagination: paginationMeta(page, limit, total),
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/**
 * @swagger
 * /api/extinguishers/{id}:
 *   get:
 *     summary: Get extinguisher by ID
 *     tags: [Extinguishers]
 *     security:
 *       - BearerAuth: []
 */
router.get('/:id', async (req, res) => {
  try {
    const extinguisher = await FireExtinguisher.findById(req.params.id).populate(
      'company',
      'name registrationId address contactEmail phone'
    );
    if (!extinguisher) {
      return res.status(404).json({ message: 'Extinguisher not found' });
    }

    if (!canAccessCompany(req.user, extinguisher.company._id)) {
      return res.status(403).json({ message: 'Access denied' });
    }

    // Include recent maintenance logs
    const maintenanceLogs = await MaintenanceLog.find({ extinguisher: extinguisher._id })
      .populate('inspector', 'firstName lastName email')
      .sort({ dateOfAction: -1 })
      .limit(5);

    // Include upcoming inspections
    const inspections = await Inspection.find({
      extinguisher: extinguisher._id,
      status: 'scheduled',
      scheduledDate: { $gte: new Date() },
    })
      .populate('assignedInspector', 'firstName lastName email')
      .sort({ scheduledDate: 1 })
      .limit(3);

    res.json({ extinguisher, maintenanceLogs, inspections });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/**
 * @swagger
 * /api/extinguishers:
 *   post:
 *     summary: Register a new extinguisher
 *     tags: [Extinguishers]
 *     security:
 *       - BearerAuth: []
 */
router.post('/', authorize('admin'), async (req, res) => {
  try {
    const { serialNumber, location, type, size, installationDate, expiryDate, companyId, lastInspectionDate } = req.body;

    if (!serialNumber || !location || !expiryDate || !companyId || !size || !installationDate) {
      return res.status(400).json({
        message: 'Serial number, location, type, size, installation date, expiry date, and company are required',
      });
    }

    const validTypes = ['Water', 'CO2', 'Foam', 'Dry Chemical'];
    if (type && !validTypes.includes(type)) {
      return res.status(400).json({ message: `Type must be one of: ${validTypes.join(', ')}` });
    }

    const validSizes = ['2.5 lbs', '5 lbs', '9 lbs', '12 lbs'];
    if (!validSizes.includes(size)) {
      return res.status(400).json({ message: `Size must be one of: ${validSizes.join(', ')}` });
    }

    if (new Date(installationDate) > new Date(expiryDate)) {
      return res.status(400).json({ message: 'Installation date cannot be after expiry date' });
    }

    if (!canAccessCompany(req.user, companyId)) {
      return res.status(403).json({ message: 'Access denied for this company' });
    }

    const companyExists = await Company.findById(companyId);
    if (!companyExists) {
      return res.status(404).json({ message: 'Company not found' });
    }

    const status = computeExtinguisherStatus(expiryDate, warningDays());

    const extinguisher = await FireExtinguisher.create({
      serialNumber: serialNumber.trim(),
      location: location.trim(),
      type: type || 'Dry Chemical',
      size,
      installationDate,
      expiryDate,
      company: companyId,
      lastInspectionDate: lastInspectionDate || null,
      status,
    });

    await syncCompanyCount(companyId);
    const populated = await extinguisher.populate('company', 'name registrationId');
    res.status(201).json(populated);
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: 'Serial number already exists for this company' });
    }
    res.status(500).json({ message: err.message });
  }
});

/**
 * @swagger
 * /api/extinguishers/{id}:
 *   put:
 *     summary: Update extinguisher information
 *     tags: [Extinguishers]
 *     security:
 *       - BearerAuth: []
 */
router.put('/:id', authorize('admin'), async (req, res) => {
  try {
    const extinguisher = await FireExtinguisher.findById(req.params.id);
    if (!extinguisher) return res.status(404).json({ message: 'Extinguisher not found' });

    if (!canAccessCompany(req.user, extinguisher.company)) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const { serialNumber, location, type, size, installationDate, expiryDate, lastInspectionDate } = req.body;

    const validTypes = ['Water', 'CO2', 'Foam', 'Dry Chemical'];
    if (type && !validTypes.includes(type)) {
      return res.status(400).json({ message: `Type must be one of: ${validTypes.join(', ')}` });
    }

    const validSizes = ['2.5 lbs', '5 lbs', '9 lbs', '12 lbs'];
    if (size && !validSizes.includes(size)) {
      return res.status(400).json({ message: `Size must be one of: ${validSizes.join(', ')}` });
    }

    if (serialNumber) extinguisher.serialNumber = serialNumber.trim();
    if (location) extinguisher.location = location.trim();
    if (type) extinguisher.type = type;
    if (size) extinguisher.size = size;
    if (installationDate) extinguisher.installationDate = installationDate;
    if (expiryDate) extinguisher.expiryDate = expiryDate;
    if (lastInspectionDate !== undefined) extinguisher.lastInspectionDate = lastInspectionDate;

    extinguisher.status = computeExtinguisherStatus(extinguisher.expiryDate, warningDays());
    await extinguisher.save();

    const populated = await extinguisher.populate('company', 'name registrationId');
    res.json(populated);
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: 'Serial number already exists for this company' });
    }
    res.status(500).json({ message: err.message });
  }
});

/**
 * @swagger
 * /api/extinguishers/{id}:
 *   delete:
 *     summary: Remove extinguisher record
 *     tags: [Extinguishers]
 *     security:
 *       - BearerAuth: []
 */
router.delete('/:id', authorize('admin'), async (req, res) => {
  try {
    const extinguisher = await FireExtinguisher.findById(req.params.id);
    if (!extinguisher) return res.status(404).json({ message: 'Extinguisher not found' });

    const companyId = extinguisher.company;

    // Cascade delete related records
    await Promise.all([
      MaintenanceLog.deleteMany({ extinguisher: extinguisher._id }),
      Inspection.deleteMany({ extinguisher: extinguisher._id }),
      extinguisher.deleteOne(),
    ]);

    await syncCompanyCount(companyId);
    res.json({ message: 'Extinguisher and related records deleted successfully' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;

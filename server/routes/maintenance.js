import express from 'express';
import MaintenanceLog from '../models/MaintenanceLog.js';
import FireExtinguisher from '../models/FireExtinguisher.js';
import Inspection from '../models/Inspection.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { parsePagination, paginationMeta } from '../utils/pagination.js';

const router = express.Router();
router.use(authenticate);

/**
 * @swagger
 * /api/maintenance:
 *   get:
 *     summary: List all maintenance logs with pagination
 *     tags: [Maintenance]
 *     security:
 *       - BearerAuth: []
 */
router.get('/', async (req, res) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);

    const filter = {};

    if (req.user.role === 'inspector') {
      filter.inspector = req.user._id;
    } else if (req.user.role === 'user') {
      if (!req.user.company) {
        return res.json({ logs: [], pagination: { page, limit, total: 0, pages: 0 } });
      }
      filter.company = req.user.company._id || req.user.company;
    }
    // admin: no filter — read-only oversight of all logs

    if (req.query.extinguisher) filter.extinguisher = req.query.extinguisher;
    if (req.query.company) filter.company = req.query.company;
    if (req.query.status) filter.status = req.query.status;
    if (req.query.maintenanceType) filter.maintenanceType = req.query.maintenanceType;

    const [logs, total] = await Promise.all([
      MaintenanceLog.find(filter)
        .populate('extinguisher', 'serialNumber location type')
        .populate('company', 'name registrationId')
        .populate('inspector', 'firstName lastName email')
        .populate('inspection', 'scheduledDate')
        .sort({ dateOfAction: -1 })
        .skip(skip)
        .limit(limit),
      MaintenanceLog.countDocuments(filter),
    ]);

    res.json({
      logs,
      pagination: paginationMeta(page, limit, total),
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/**
 * @swagger
 * /api/maintenance/{id}:
 *   get:
 *     summary: Get maintenance log by ID
 *     tags: [Maintenance]
 *     security:
 *       - BearerAuth: []
 */
router.get('/:id', async (req, res) => {
  try {
    const log = await MaintenanceLog.findById(req.params.id)
      .populate('extinguisher', 'serialNumber location type size status expiryDate')
      .populate('company', 'name registrationId address')
      .populate('inspector', 'firstName lastName email')
      .populate('inspection', 'scheduledDate scheduledTime status');

    if (!log) return res.status(404).json({ message: 'Maintenance log not found' });
    res.json(log);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/**
 * @swagger
 * /api/maintenance:
 *   post:
 *     summary: Log a maintenance activity
 *     tags: [Maintenance]
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [extinguisherId, actionTaken, dateOfAction, conditionsNoted, status]
 *             properties:
 *               extinguisherId:
 *                 type: string
 *               actionTaken:
 *                 type: string
 *               dateOfAction:
 *                 type: string
 *                 format: date
 *               conditionsNoted:
 *                 type: string
 *               status:
 *                 type: string
 *                 enum: [passed, failed, needs_repair, replaced]
 *               maintenanceType:
 *                 type: string
 *                 enum: [inspection, repair, recharge, replacement, testing, other]
 *               inspectionId:
 *                 type: string
 */
router.post('/', authorize('inspector'), async (req, res) => {
  try {
    const { extinguisherId, actionTaken, dateOfAction, conditionsNoted, status, maintenanceType, inspectionId } = req.body;

    if (!extinguisherId || !actionTaken || !dateOfAction || !conditionsNoted || !status) {
      return res.status(400).json({
        message: 'Extinguisher ID, action taken, date of action, conditions noted, and status are required',
      });
    }

    const validStatuses = ['passed', 'failed', 'needs_repair', 'replaced'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: `Status must be one of: ${validStatuses.join(', ')}` });
    }

    const validMaintenanceTypes = ['inspection', 'repair', 'recharge', 'replacement', 'testing', 'other'];
    if (maintenanceType && !validMaintenanceTypes.includes(maintenanceType)) {
      return res.status(400).json({ message: `Maintenance type must be one of: ${validMaintenanceTypes.join(', ')}` });
    }

    const extinguisher = await FireExtinguisher.findById(extinguisherId).populate('company');
    if (!extinguisher) return res.status(404).json({ message: 'Extinguisher not found' });

    const actionDate = new Date(dateOfAction);
    if (isNaN(actionDate.getTime())) {
      return res.status(400).json({ message: 'Invalid date of action' });
    }

    if (actionDate > new Date()) {
      return res.status(400).json({ message: 'Date of action cannot be in the future' });
    }

    let linkedInspection = null;
    if (inspectionId) {
      linkedInspection = await Inspection.findById(inspectionId);
      if (!linkedInspection) {
        return res.status(404).json({ message: 'Inspection not found' });
      }
      // Mark inspection as completed
      if (linkedInspection.status === 'scheduled') {
        linkedInspection.status = 'completed';
        await linkedInspection.save();
      }
    }

    const log = await MaintenanceLog.create({
      extinguisher: extinguisherId,
      company: extinguisher.company._id || extinguisher.company,
      inspector: req.user._id,
      inspection: inspectionId || null,
      actionTaken: actionTaken.trim(),
      dateOfAction: actionDate,
      conditionsNoted: conditionsNoted.trim(),
      status,
      maintenanceType: maintenanceType || 'inspection',
    });

    // Update extinguisher's last inspection date
    extinguisher.lastInspectionDate = actionDate;
    await extinguisher.save();

    const populated = await log.populate([
      { path: 'extinguisher', select: 'serialNumber location type status' },
      { path: 'company', select: 'name registrationId' },
      { path: 'inspector', select: 'firstName lastName email' },
      { path: 'inspection', select: 'scheduledDate scheduledTime' },
    ]);

    res.status(201).json(populated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/**
 * @swagger
 * /api/maintenance/{id}:
 *   patch:
 *     summary: Update a maintenance log
 *     tags: [Maintenance]
 *     security:
 *       - BearerAuth: []
 */
router.patch('/:id', authorize('inspector'), async (req, res) => {
  try {
    const log = await MaintenanceLog.findById(req.params.id);
    if (!log) return res.status(404).json({ message: 'Maintenance log not found' });

    if (String(log.inspector) !== String(req.user._id)) {
      return res.status(403).json({ message: 'You can only update maintenance logs you created' });
    }

    const { actionTaken, conditionsNoted, status, maintenanceType } = req.body;

    if (actionTaken) log.actionTaken = actionTaken.trim();
    if (conditionsNoted) log.conditionsNoted = conditionsNoted.trim();
    if (status) {
      const validStatuses = ['passed', 'failed', 'needs_repair', 'replaced'];
      if (!validStatuses.includes(status)) {
        return res.status(400).json({ message: `Status must be one of: ${validStatuses.join(', ')}` });
      }
      log.status = status;
    }
    if (maintenanceType) {
      const validTypes = ['inspection', 'repair', 'recharge', 'replacement', 'testing', 'other'];
      if (!validTypes.includes(maintenanceType)) {
        return res.status(400).json({ message: `Maintenance type must be one of: ${validTypes.join(', ')}` });
      }
      log.maintenanceType = maintenanceType;
    }

    await log.save();

    const populated = await log.populate([
      { path: 'extinguisher', select: 'serialNumber location type status' },
      { path: 'company', select: 'name registrationId' },
      { path: 'inspector', select: 'firstName lastName email' },
      { path: 'inspection', select: 'scheduledDate scheduledTime' },
    ]);

    res.json(populated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/**
 * @swagger
 * /api/maintenance/{id}:
 *   delete:
 *     summary: Delete a maintenance log
 *     tags: [Maintenance]
 *     security:
 *       - BearerAuth: []
 */
router.delete('/:id', authorize('admin'), async (req, res) => {
  try {
    const log = await MaintenanceLog.findById(req.params.id);
    if (!log) return res.status(404).json({ message: 'Maintenance log not found' });

    await log.deleteOne();
    res.json({ message: 'Maintenance log deleted successfully' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;

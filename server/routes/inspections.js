import express from 'express';
import Inspection from '../models/Inspection.js';
import FireExtinguisher from '../models/FireExtinguisher.js';
import User from '../models/User.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { parsePagination, paginationMeta } from '../utils/pagination.js';
import { rejectUserWriteExceptCancel } from '../middleware/roleGuards.js';

const router = express.Router();
router.use(authenticate);

/**
 * @swagger
 * /api/inspections:
 *   get:
 *     summary: List all inspections with pagination
 *     tags: [Inspections]
 *     security:
 *       - BearerAuth: []
 */
router.get('/', async (req, res) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);

    const filter = {};

    if (req.user.role === 'admin') {
      // full visibility for system oversight
    } else if (req.user.role === 'inspector') {
      filter.$or = [
        { assignedInspector: req.user._id },
        { scheduledBy: req.user._id },
        { assignedInspector: null, status: 'scheduled' },
      ];
    } else if (req.user.role === 'user') {
      if (!req.user.company) return res.json({ inspections: [], pagination: { page, limit, total: 0, pages: 0 } });
      filter.company = req.user.company._id || req.user.company;
    }

    if (req.query.status) filter.status = req.query.status;
    if (req.query.company) filter.company = req.query.company;
    if (req.query.extinguisher) filter.extinguisher = req.query.extinguisher;

    const [inspections, total] = await Promise.all([
      Inspection.find(filter)
        .populate('extinguisher', 'serialNumber location type status')
        .populate('company', 'name registrationId')
        .populate('scheduledBy', 'firstName lastName email')
        .populate('assignedInspector', 'firstName lastName email')
        .sort({ scheduledDate: 1 })
        .skip(skip)
        .limit(limit),
      Inspection.countDocuments(filter),
    ]);

    res.json({
      inspections,
      pagination: paginationMeta(page, limit, total),
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/**
 * @swagger
 * /api/inspections/{id}:
 *   get:
 *     summary: Get inspection by ID
 *     tags: [Inspections]
 *     security:
 *       - BearerAuth: []
 */
router.get('/:id', async (req, res) => {
  try {
    const inspection = await Inspection.findById(req.params.id)
      .populate('extinguisher', 'serialNumber location type size status expiryDate')
      .populate('company', 'name registrationId address')
      .populate('scheduledBy', 'firstName lastName email')
      .populate('assignedInspector', 'firstName lastName email');

    if (!inspection) return res.status(404).json({ message: 'Inspection not found' });
    res.json(inspection);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/**
 * @swagger
 * /api/inspections:
 *   post:
 *     summary: Schedule a new inspection
 *     tags: [Inspections]
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [extinguisherId, scheduledDate, scheduledTime]
 *             properties:
 *               extinguisherId:
 *                 type: string
 *               scheduledDate:
 *                 type: string
 *                 format: date
 *               scheduledTime:
 *                 type: string
 *                 example: "09:00"
 *               assignedInspectorId:
 *                 type: string
 *               notes:
 *                 type: string
 */
router.post('/', authorize('inspector', 'user'), async (req, res) => {
  try {
    const { extinguisherId, scheduledDate, scheduledTime, assignedInspectorId, notes } = req.body;

    if (!extinguisherId || !scheduledDate || !scheduledTime) {
      return res.status(400).json({
        message: 'Extinguisher ID, scheduled date, and scheduled time are required',
      });
    }

    const extinguisher = await FireExtinguisher.findById(extinguisherId).populate('company');
    if (!extinguisher) return res.status(404).json({ message: 'Extinguisher not found' });

    const scheduledDateTime = new Date(scheduledDate);
    if (isNaN(scheduledDateTime.getTime())) {
      return res.status(400).json({ message: 'Invalid scheduled date' });
    }

    if (scheduledDateTime < new Date(new Date().setHours(0, 0, 0, 0))) {
      return res.status(400).json({ message: 'Scheduled date cannot be in the past' });
    }

    // Validate time format HH:mm
    if (!/^\d{2}:\d{2}$/.test(scheduledTime)) {
      return res.status(400).json({ message: 'Time must be in HH:mm format' });
    }

    let inspectorId = assignedInspectorId;
    if (inspectorId) {
      const inspector = await User.findById(inspectorId);
      if (!inspector || inspector.role !== 'inspector') {
        return res.status(400).json({ message: 'Assigned user must have inspector role' });
      }
    }

    const inspection = await Inspection.create({
      extinguisher: extinguisherId,
      company: extinguisher.company._id || extinguisher.company,
      scheduledBy: req.user._id,
      assignedInspector: inspectorId || null,
      scheduledDate: scheduledDateTime,
      scheduledTime,
      notes: notes || '',
    });

    const populated = await inspection.populate([
      { path: 'extinguisher', select: 'serialNumber location type status' },
      { path: 'company', select: 'name registrationId' },
      { path: 'scheduledBy', select: 'firstName lastName email' },
      { path: 'assignedInspector', select: 'firstName lastName email' },
    ]);

    res.status(201).json(populated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/**
 * @swagger
 * /api/inspections/{id}:
 *   patch:
 *     summary: Update inspection status or details
 *     tags: [Inspections]
 *     security:
 *       - BearerAuth: []
 */
router.patch('/:id', rejectUserWriteExceptCancel, async (req, res) => {
  try {
    const inspection = await Inspection.findById(req.params.id);
    if (!inspection) return res.status(404).json({ message: 'Inspection not found' });

    const { status, scheduledDate, scheduledTime, assignedInspectorId, notes } = req.body;

    const validStatuses = ['scheduled', 'completed', 'cancelled', 'missed'];
    if (status && !validStatuses.includes(status)) {
      return res.status(400).json({ message: `Status must be one of: ${validStatuses.join(', ')}` });
    }

    if (req.user.role === 'admin') {
      return res.status(403).json({
        message: 'Administrators cannot update inspections. Assign an inspector to conduct field work.',
      });
    }

    if (req.user.role === 'user') {
      if (String(inspection.scheduledBy) !== String(req.user._id)) {
        return res.status(403).json({ message: 'You can only cancel inspections you scheduled' });
      }
      if (status !== 'cancelled') {
        return res.status(403).json({ message: 'Users may only cancel scheduled inspections' });
      }
      inspection.status = 'cancelled';
      await inspection.save();
      const populated = await inspection.populate([
        { path: 'extinguisher', select: 'serialNumber location type status' },
        { path: 'company', select: 'name registrationId' },
        { path: 'scheduledBy', select: 'firstName lastName email' },
        { path: 'assignedInspector', select: 'firstName lastName email' },
      ]);
      return res.json(populated);
    }

    // Inspector: conduct inspections and update results
    if (req.user.role === 'inspector') {
      const isAssigned = String(inspection.assignedInspector) === String(req.user._id);
      const isUnassigned = !inspection.assignedInspector;
      if (!isAssigned && !isUnassigned) {
        return res.status(403).json({ message: 'This inspection is assigned to another inspector' });
      }
      if (isUnassigned && assignedInspectorId === undefined && status === 'completed') {
        inspection.assignedInspector = req.user._id;
      }
    }

    if (status) inspection.status = status;
    if (scheduledDate) inspection.scheduledDate = new Date(scheduledDate);
    if (scheduledTime) inspection.scheduledTime = scheduledTime;
    if (notes !== undefined) inspection.notes = notes;
    if (assignedInspectorId !== undefined) inspection.assignedInspector = assignedInspectorId || null;

    await inspection.save();

    const populated = await inspection.populate([
      { path: 'extinguisher', select: 'serialNumber location type status' },
      { path: 'company', select: 'name registrationId' },
      { path: 'scheduledBy', select: 'firstName lastName email' },
      { path: 'assignedInspector', select: 'firstName lastName email' },
    ]);

    res.json(populated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/**
 * @swagger
 * /api/inspections/{id}:
 *   delete:
 *     summary: Cancel/delete an inspection
 *     tags: [Inspections]
 *     security:
 *       - BearerAuth: []
 */
router.delete('/:id', authorize('admin', 'inspector'), async (req, res) => {
  try {
    const inspection = await Inspection.findById(req.params.id);
    if (!inspection) return res.status(404).json({ message: 'Inspection not found' });

    if (req.user.role === 'inspector') {
      const isAssigned = String(inspection.assignedInspector) === String(req.user._id);
      const isScheduledBy = String(inspection.scheduledBy) === String(req.user._id);
      if (!isAssigned && !isScheduledBy) {
        return res.status(403).json({ message: 'Access denied' });
      }
    }

    if (inspection.status === 'completed') {
      return res.status(400).json({ message: 'Cannot delete a completed inspection' });
    }

    await inspection.deleteOne();
    res.json({ message: 'Inspection cancelled and deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;

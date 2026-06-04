import express from 'express';
import { authenticate } from '../middleware/auth.js';
import { buildReportData } from '../services/reportData.js';
import { buildCsvReport, buildPdfReport } from '../services/reportExport.js';
import { PERIODS } from '../utils/dateRanges.js';

const router = express.Router();

router.use(authenticate);

/**
 * @swagger
 * /api/reports/preview:
 *   get:
 *     summary: Real-time report data (JSON preview)
 *     tags: [Reports]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: query
 *         name: period
 *         schema:
 *           type: string
 *           enum: [daily, monthly, yearly]
 *     responses:
 *       200:
 *         description: Aggregated report payload
 */
router.get('/preview', async (req, res) => {
  try {
    const period = PERIODS.includes(req.query.period) ? req.query.period : 'daily';
    const data = await buildReportData(req.user, period);
    res.json(data);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/**
 * @swagger
 * /api/reports/export:
 *   get:
 *     summary: Download real-time report as PDF or CSV
 *     tags: [Reports]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: query
 *         name: format
 *         required: true
 *         schema:
 *           type: string
 *           enum: [pdf, csv]
 *       - in: query
 *         name: period
 *         schema:
 *           type: string
 *           enum: [daily, monthly, yearly]
 *     responses:
 *       200:
 *         description: File download
 */
router.get('/export', async (req, res) => {
  try {
    const format = (req.query.format || '').toLowerCase();
    const period = PERIODS.includes(req.query.period) ? req.query.period : 'daily';

    if (!['pdf', 'csv'].includes(format)) {
      return res.status(400).json({ message: 'format must be pdf or csv' });
    }

    const data = await buildReportData(req.user, period);
    const stamp = new Date().toISOString().slice(0, 10);
    const baseName = `twz-fire-report-${period}-${stamp}`;

    if (format === 'csv') {
      const csv = buildCsvReport(data);
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="${baseName}.csv"`);
      res.setHeader('Content-Length', Buffer.byteLength(csv, 'utf8'));
      return res.send('\uFEFF' + csv);
    }

    if (format === 'pdf') {
      const pdfBuffer = await buildPdfReport(data);
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${baseName}.pdf"`);
      res.setHeader('Content-Length', pdfBuffer.length);
      res.setHeader('Cache-Control', 'no-cache');
      return res.end(pdfBuffer, 'binary');
    }
  } catch (err) {
    console.error('[reports/export]', err);
    res.status(500).json({ message: err.message });
  }
});

export default router;

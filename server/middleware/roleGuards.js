/**
 * Role separation helpers — keep admin, inspector, and user duties isolated.
 */

export function rejectAdminOperationalWork(req, res, next) {
  if (req.user?.role === 'admin') {
    return res.status(403).json({
      message: 'Administrators manage system data and accounts. Inspections and maintenance are handled by inspectors.',
    });
  }
  next();
}

export function rejectUserWriteExceptCancel(req, res, next) {
  if (req.user?.role !== 'user') return next();

  const { status } = req.body;
  const allowedFields = ['status'];
  const bodyKeys = Object.keys(req.body).filter((k) => req.body[k] !== undefined);

  if (bodyKeys.some((k) => !allowedFields.includes(k))) {
    return res.status(403).json({ message: 'Users can only cancel their own scheduled inspections.' });
  }

  if (status && status !== 'cancelled') {
    return res.status(403).json({ message: 'Users may only cancel inspections, not complete them.' });
  }

  next();
}

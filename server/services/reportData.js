import FireExtinguisher from '../models/FireExtinguisher.js';
import Inspection from '../models/Inspection.js';
import MaintenanceLog from '../models/MaintenanceLog.js';
import Company from '../models/Company.js';
import { getPeriodRange, periodLabel } from '../utils/dateRanges.js';

/**
 * Build role-scoped MongoDB filters so each role sees appropriate report data.
 */
function companyFilter(user) {
  if (user.role === 'admin' || user.role === 'inspector') return {};
  if (!user.company) return { _id: { $exists: false } };
  const id = user.company._id || user.company;
  return { company: id };
}

function inspectionFilter(user) {
  if (user.role === 'admin') return {};
  if (user.role === 'inspector') {
    return {
      $or: [
        { assignedInspector: user._id },
        { scheduledBy: user._id },
        { assignedInspector: null, status: 'scheduled' },
      ],
    };
  }
  if (!user.company) return { _id: { $exists: false } };
  return { company: user.company._id || user.company };
}

function maintenanceFilter(user) {
  if (user.role === 'admin') return {};
  if (user.role === 'inspector') return { inspector: user._id };
  if (!user.company) return { _id: { $exists: false } };
  return { company: user.company._id || user.company };
}

/**
 * Aggregate real-time report payload used by CSV/PDF exporters and preview API.
 */
export async function buildReportData(user, period = 'daily') {
  const { start, end } = getPeriodRange(period);
  const extBase = companyFilter(user);
  const inspBase = inspectionFilter(user);
  const maintBase = maintenanceFilter(user);

  const [
    totalStock,
    statusAgg,
    addedInPeriod,
    expiredList,
    inspectionStatusAgg,
    inspectionsInPeriod,
    maintenanceInPeriod,
    companyCount,
  ] = await Promise.all([
    FireExtinguisher.countDocuments(extBase),
    FireExtinguisher.aggregate([
      { $match: extBase },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    FireExtinguisher.countDocuments({
      ...extBase,
      createdAt: { $gte: start, $lte: end },
    }),
    FireExtinguisher.find({ ...extBase, status: 'expired' })
      .populate('company', 'name registrationId')
      .sort({ expiryDate: 1 })
      .limit(500),
    Inspection.aggregate([
      { $match: inspBase },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Inspection.find({
      ...inspBase,
      scheduledDate: { $gte: start, $lte: end },
    })
      .populate('extinguisher', 'serialNumber location')
      .populate('company', 'name')
      .sort({ scheduledDate: -1 })
      .limit(200),
    MaintenanceLog.find({
      ...maintBase,
      dateOfAction: { $gte: start, $lte: end },
    })
      .populate('extinguisher', 'serialNumber location')
      .populate('company', 'name')
      .populate('inspector', 'firstName lastName')
      .sort({ dateOfAction: -1 })
      .limit(200),
    user.role === 'admin' ? Company.countDocuments() : Promise.resolve(null),
  ]);

  const statusMap = Object.fromEntries(statusAgg.map((s) => [s._id, s.count]));
  const inspectionMap = Object.fromEntries(inspectionStatusAgg.map((s) => [s._id, s.count]));

  return {
    generatedAt: new Date().toISOString(),
    period,
    periodLabel: periodLabel(period),
    rangeStart: start.toISOString(),
    rangeEnd: end.toISOString(),
    requestedBy: {
      name: `${user.firstName} ${user.lastName}`,
      email: user.email,
      role: user.role,
    },
    stock: {
      totalInStock: totalStock,
      addedInPeriod,
      active: statusMap.active || 0,
      expiringSoon: statusMap.expiring_soon || 0,
      expired: statusMap.expired || 0,
    },
    inspections: {
      scheduled: inspectionMap.scheduled || 0,
      completed: inspectionMap.completed || 0,
      cancelled: inspectionMap.cancelled || 0,
      missed: inspectionMap.missed || 0,
      inPeriod: inspectionsInPeriod.map((i) => ({
        date: i.scheduledDate,
        time: i.scheduledTime,
        status: i.status,
        serial: i.extinguisher?.serialNumber,
        location: i.extinguisher?.location,
        company: i.company?.name,
      })),
    },
    expiredExtinguishers: expiredList.map((e) => ({
      serial: e.serialNumber,
      location: e.location,
      type: e.type,
      expiryDate: e.expiryDate,
      company: e.company?.name,
      registrationId: e.company?.registrationId,
    })),
    maintenanceHistory: maintenanceInPeriod.map((m) => ({
      date: m.dateOfAction,
      type: m.maintenanceType,
      action: m.actionTaken,
      status: m.status,
      conditions: m.conditionsNoted,
      serial: m.extinguisher?.serialNumber,
      company: m.company?.name,
      inspector: m.inspector ? `${m.inspector.firstName} ${m.inspector.lastName}` : '',
    })),
    companiesManaged: companyCount,
  };
}

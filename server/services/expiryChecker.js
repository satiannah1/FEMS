import FireExtinguisher from '../models/FireExtinguisher.js';
import Notification from '../models/Notification.js';
import User from '../models/User.js';
import { computeExtinguisherStatus } from '../utils/status.js';

const warningDays = Number(process.env.EXPIRY_WARNING_DAYS) || 30;

async function notifyUsers(companyId, extinguisher, type, message) {
  // Notify ALL active users in the system
  const users = await User.find({ isActive: { $ne: false } });

  for (const user of users) {
    const exists = await Notification.findOne({
      user: user._id,
      extinguisher: extinguisher._id,
      type,
      seen: false,
    });
    if (exists) continue;

    await Notification.create({
      user: user._id,
      company: companyId,
      extinguisher: extinguisher._id,
      message,
      type,
    });
  }
}

export async function runExpiryCheck() {
  const extinguishers = await FireExtinguisher.find().populate('company', 'name');
  let updated = 0;

  for (const ext of extinguishers) {
    const status = computeExtinguisherStatus(ext.expiryDate, warningDays);
    if (ext.status !== status) {
      ext.status = status;
      await ext.save();
      updated++;
    }

    const companyName = ext.company?.name || 'your company';
    const expiryStr = new Date(ext.expiryDate).toLocaleDateString();

    if (status === 'expiring_soon') {
      await notifyUsers(
        ext.company._id,
        ext,
        'expiring_soon',
        `Fire extinguisher ${ext.serialNumber} at ${ext.location} (${companyName}) expires on ${expiryStr}. Please schedule inspection or replacement.`
      );
    }

    if (status === 'expired') {
      await notifyUsers(
        ext.company._id,
        ext,
        'expired',
        `Fire extinguisher ${ext.serialNumber} at ${ext.location} (${companyName}) has EXPIRED (was due ${expiryStr}). Immediate action required.`
      );
    }
  }

  console.log(
    `[expiry-check] Processed ${extinguishers.length} extinguishers, ${updated} status updates at ${new Date().toISOString()}`
  );
}

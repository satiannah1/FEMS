import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    company: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true },
    extinguisher: { type: mongoose.Schema.Types.ObjectId, ref: 'FireExtinguisher', required: true },
    message: { type: String, required: true },
    type: { type: String, enum: ['expiring_soon', 'expired'], required: true },
    seen: { type: Boolean, default: false },
    seenAt: { type: Date, default: null },
  },
  { timestamps: true }
);

notificationSchema.index({ user: 1, extinguisher: 1, type: 1 });

export default mongoose.model('Notification', notificationSchema);

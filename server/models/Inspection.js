import mongoose from 'mongoose';

const inspectionSchema = new mongoose.Schema(
  {
    extinguisher: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'FireExtinguisher',
      required: true,
    },
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: true,
    },
    scheduledBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    assignedInspector: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    scheduledDate: { type: Date, required: true },
    scheduledTime: { type: String, required: true }, // e.g. "09:00"
    status: {
      type: String,
      enum: ['scheduled', 'completed', 'cancelled', 'missed'],
      default: 'scheduled',
    },
    notes: { type: String, default: '' },
    notificationSent: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.model('Inspection', inspectionSchema);

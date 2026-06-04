import mongoose from 'mongoose';

const maintenanceLogSchema = new mongoose.Schema(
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
    inspector: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    inspection: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Inspection',
      default: null,
    },
    actionTaken: {
      type: String,
      required: true,
      trim: true,
    },
    dateOfAction: {
      type: Date,
      required: true,
    },
    conditionsNoted: {
      type: String,
      required: true,
      trim: true,
    },
    maintenanceType: {
      type: String,
      enum: ['inspection', 'repair', 'recharge', 'replacement', 'testing', 'other'],
      default: 'inspection',
    },
    status: {
      type: String,
      enum: ['passed', 'failed', 'needs_repair', 'replaced'],
      required: true,
    },
  },
  { timestamps: true }
);

maintenanceLogSchema.index({ extinguisher: 1, dateOfAction: -1 });

export default mongoose.model('MaintenanceLog', maintenanceLogSchema);

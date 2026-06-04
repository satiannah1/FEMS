/**
 * Individual fire extinguisher unit — status computed from expiryDate.
 */
import mongoose from 'mongoose';

const fireExtinguisherSchema = new mongoose.Schema(
  {
    serialNumber: { type: String, required: true, trim: true },
    location: { type: String, required: true, trim: true },
    type: {
      type: String,
      enum: ['Water', 'CO2', 'Foam', 'Dry Chemical'],
      default: 'Dry Chemical',
    },
    size: {
      type: String,
      enum: ['2.5 lbs', '5 lbs', '9 lbs', '12 lbs'],
      required: true,
    },
    installationDate: { type: Date, required: true },
    expiryDate: { type: Date, required: true },
    status: {
      type: String,
      enum: ['active', 'expiring_soon', 'expired'],
      default: 'active',
    },
    company: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true },
    lastInspectionDate: { type: Date, default: null },
  },
  { timestamps: true }
);

fireExtinguisherSchema.index({ company: 1, serialNumber: 1 }, { unique: true });

export default mongoose.model('FireExtinguisher', fireExtinguisherSchema);

/**
 * Registered facility / client company tracked by TWZ Ltd.
 */
import mongoose from 'mongoose';

const companySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    registrationId: { type: String, required: true, unique: true, trim: true },
    address: { type: String, default: '' },
    contactEmail: { type: String, required: true, lowercase: true, trim: true },
    phone: { type: String, default: '' },
    extinguisherCount: { type: Number, default: 0 },
    policeNotifiedAt: { type: Date, default: null },
    policeNotifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

export default mongoose.model('Company', companySchema);

/**
 * Export all MongoDB collections to JSON under /database-export/
 * Run: npm run export:db
 */
import 'dotenv/config';
import mongoose from 'mongoose';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

import User from '../models/User.js';
import Company from '../models/Company.js';
import FireExtinguisher from '../models/FireExtinguisher.js';
import Inspection from '../models/Inspection.js';
import MaintenanceLog from '../models/MaintenanceLog.js';
import Notification from '../models/Notification.js';
import PasswordResetToken from '../models/PasswordResetToken.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.join(__dirname, '..', '..', 'database-export');

const COLLECTIONS = [
  { name: 'users', model: User },
  { name: 'companies', model: Company },
  { name: 'fireextinguishers', model: FireExtinguisher },
  { name: 'inspections', model: Inspection },
  { name: 'maintenancelogs', model: MaintenanceLog },
  { name: 'notifications', model: Notification },
  { name: 'passwordresettokens', model: PasswordResetToken },
];

async function exportDb() {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/fire_extinguisher_db';
  await mongoose.connect(uri);
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const manifest = {
    exportedAt: new Date().toISOString(),
    database: uri.replace(/\/\/.*@/, '//***@'),
    collections: {},
  };

  for (const { name, model } of COLLECTIONS) {
    const docs = await model.find().lean();
    const file = path.join(OUT_DIR, `${name}.json`);
    fs.writeFileSync(file, JSON.stringify(docs, null, 2));
    manifest.collections[name] = docs.length;
    console.log(`✓ ${name}: ${docs.length} documents → ${file}`);
  }

  fs.writeFileSync(path.join(OUT_DIR, 'manifest.json'), JSON.stringify(manifest, null, 2));
  console.log(`\nExport complete: ${OUT_DIR}`);
  await mongoose.disconnect();
}

exportDb().catch((err) => {
  console.error(err);
  process.exit(1);
});

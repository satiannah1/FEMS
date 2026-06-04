import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import mongoose from 'mongoose';
import cron from 'node-cron';
import swaggerJsdoc from 'swagger-jsdoc';
import swaggerUi from 'swagger-ui-express';

import authRoutes, { tokenBlacklist } from './routes/auth.js';
import companyRoutes from './routes/companies.js';
import extinguisherRoutes from './routes/extinguishers.js';
import notificationRoutes from './routes/notifications.js';
import inspectionRoutes from './routes/inspections.js';
import maintenanceRoutes from './routes/maintenance.js';
import reportRoutes from './routes/reports.js';
import { runExpiryCheck } from './services/expiryChecker.js';
import { verifySmtpConnection, isSmtpConfigured } from './services/mailer.js';
import { authenticate, authorize, setBlacklistGetter } from './middleware/auth.js';

// Provide the blacklist to auth middleware
setBlacklistGetter(() => tokenBlacklist);

const app = express();
const PORT = process.env.PORT || 5000;

// ─── Security Middleware ─────────────────────────────────────────────────────
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

app.use(
  cors({
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// Rate limiting — global only, no restrictive auth limiter
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 500,
  message: { message: 'Too many requests, please try again later.' },
  standardHeaders: true,
  legacyHeaders: false,
});

app.use(globalLimiter);
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));

// ─── Swagger Documentation Setup ─────────────────────────────────────────────
const swaggerOptions = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'TWZ Ltd Fire Extinguisher Management API',
      version: '2.0.0',
      description:
        'REST API for managing fire extinguishers, inspections, maintenance logs, companies, and notifications for TWZ Ltd.',
      contact: {
        name: 'TWZ Ltd',
        email: 'admin@twzltd.com',
      },
    },
    servers: [
      {
        url: `http://localhost:${PORT}`,
        description: 'Development API server',
      },
      {
        url: 'https://your-production-domain.com',
        description: 'Production API server',
      },
    ],
    components: {
      securitySchemes: {
        BearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'Enter your JWT token in the format: Bearer {token}',
        },
      },
      responses: {
        UnauthorizedError: {
          description: 'Authentication token is missing or invalid',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  message: {
                    type: 'string',
                    example: 'Authentication required'
                  }
                }
              }
            }
          }
        },
        ForbiddenError: {
          description: 'Access denied - insufficient permissions',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  message: {
                    type: 'string',
                    example: 'Access denied'
                  }
                }
              }
            }
          }
        },
        NotFoundError: {
          description: 'Resource not found',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  message: {
                    type: 'string',
                    example: 'Resource not found'
                  }
                }
              }
            }
          }
        },
        ValidationError: {
          description: 'Validation error in request data',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  message: {
                    type: 'string',
                    example: 'Validation failed'
                  },
                  errors: {
                    type: 'object',
                    description: 'Field-specific error messages'
                  }
                }
              }
            }
          }
        }
      },
      schemas: {
        User: {
          type: 'object',
          properties: {
            _id: { type: 'string', format: 'objectid' },
            firstName: { type: 'string', example: 'John' },
            lastName: { type: 'string', example: 'Doe' },
            email: { type: 'string', format: 'email', example: 'john.doe@twzltd.com' },
            role: { type: 'string', enum: ['admin', 'inspector', 'user'], example: 'inspector' },
            company: { $ref: '#/components/schemas/Company' },
            isActive: { type: 'boolean', example: true },
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' }
          }
        },
        Company: {
          type: 'object',
          properties: {
            _id: { type: 'string', format: 'objectid' },
            name: { type: 'string', example: 'ABC Manufacturing Ltd' },
            registrationId: { type: 'string', example: 'ABC-001' },
            contactEmail: { type: 'string', format: 'email', example: 'contact@abcmfg.com' },
            phone: { type: 'string', example: '+1 234 567 8900' },
            address: { type: 'string', example: '123 Industrial St, City' },
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' }
          }
        },
        FireExtinguisher: {
          type: 'object',
          properties: {
            _id: { type: 'string', format: 'objectid' },
            serialNumber: { type: 'string', example: 'FE-2024-001' },
            location: { type: 'string', example: 'Building A - Floor 2 - East Wing' },
            type: { type: 'string', enum: ['Water', 'CO2', 'Foam', 'Dry Chemical'], example: 'CO2' },
            size: { type: 'string', enum: ['2.5 lbs', '5 lbs', '9 lbs', '12 lbs'], example: '5 lbs' },
            installationDate: { type: 'string', format: 'date', example: '2024-01-15' },
            expiryDate: { type: 'string', format: 'date', example: '2026-01-15' },
            lastInspectionDate: { type: 'string', format: 'date', example: '2024-06-15' },
            status: { type: 'string', enum: ['Active', 'Needs Inspection', 'Expired', 'Maintenance Required'], example: 'Active' },
            company: { $ref: '#/components/schemas/Company' },
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' }
          }
        },
        Inspection: {
          type: 'object',
          properties: {
            _id: { type: 'string', format: 'objectid' },
            extinguisher: { $ref: '#/components/schemas/FireExtinguisher' },
            inspector: { $ref: '#/components/schemas/User' },
            scheduledDate: { type: 'string', format: 'date', example: '2024-07-15' },
            scheduledTime: { type: 'string', pattern: '^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$', example: '14:30' },
            completedAt: { type: 'string', format: 'date-time' },
            status: { type: 'string', enum: ['Scheduled', 'In Progress', 'Completed', 'Cancelled'], example: 'Scheduled' },
            notes: { type: 'string', example: 'Regular scheduled inspection' },
            createdBy: { $ref: '#/components/schemas/User' },
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' }
          }
        },
        MaintenanceLog: {
          type: 'object',
          properties: {
            _id: { type: 'string', format: 'objectid' },
            extinguisher: { $ref: '#/components/schemas/FireExtinguisher' },
            actionTaken: { type: 'string', example: 'Pressure check and gauge calibration' },
            conditionsNoted: { type: 'string', example: 'Unit in good condition, minor wear on handle' },
            dateOfAction: { type: 'string', format: 'date', example: '2024-06-15' },
            status: { type: 'string', enum: ['Passed', 'Failed', 'Needs Follow-up'], example: 'Passed' },
            performedBy: { $ref: '#/components/schemas/User' },
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' }
          }
        },
        Notification: {
          type: 'object',
          properties: {
            _id: { type: 'string', format: 'objectid' },
            title: { type: 'string', example: 'Inspection Due' },
            message: { type: 'string', example: 'Fire extinguisher FE-2024-001 requires inspection' },
            type: { type: 'string', enum: ['inspection', 'expiry', 'maintenance', 'system'], example: 'inspection' },
            user: { $ref: '#/components/schemas/User' },
            extinguisher: { $ref: '#/components/schemas/FireExtinguisher' },
            seen: { type: 'boolean', example: false },
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' }
          }
        }
      }
    },
    tags: [
      {
        name: 'Auth',
        description: 'User authentication and account management endpoints. Includes registration, login, profile updates, and user administration.'
      },
      {
        name: 'Companies',
        description: 'Company management endpoints for creating, reading, updating and managing company records and their fire safety equipment.'
      },
      {
        name: 'Extinguishers',
        description: 'Fire extinguisher CRUD operations. Manage equipment inventory, locations, specifications, and status tracking.'
      },
      {
        name: 'Inspections',
        description: 'Schedule, manage and track fire extinguisher inspections. Assign inspectors and monitor completion status.'
      },
      {
        name: 'Maintenance',
        description: 'Log and track maintenance activities performed on fire extinguishers. Record actions, conditions, and results.'
      },
      {
        name: 'Notifications',
        description: 'User notification system for inspection reminders, expiry alerts, and system notifications.'
      },
      {
        name: 'Reports',
        description: 'Generate and export real-time reports in PDF and CSV formats for compliance and analysis.'
      }
    ],
  },
  apis: ['./swagger-docs.js'], // Use the comprehensive documentation file
};

const swaggerSpec = swaggerJsdoc(swaggerOptions);

// Swagger UI Setup
const swaggerUiOptions = {
  explorer: true,
  swaggerOptions: {
    persistAuthorization: true, // Keeps auth token across page refreshes
    displayRequestDuration: true,
    docExpansion: 'none', // Don't expand operations by default
    filter: true, // Enable search filter
    showExtensions: true,
    showCommonExtensions: true,
    tryItOutEnabled: true,
  },
  customCss: `
    .swagger-ui .topbar { display: none; }
    .swagger-ui .info .title { color: #e63946; }
    .swagger-ui .scheme-container { background: #f8f9fa; padding: 10px; border-radius: 5px; }
  `,
  customSiteTitle: "TWZ Ltd Fire Safety API Documentation",
  customfavIcon: "/assets/favicon.ico"
};

app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, swaggerUiOptions));

// JSON endpoint for the OpenAPI spec
app.get('/api-docs.json', (_req, res) => {
  res.setHeader('Content-Type', 'application/json');
  res.json(swaggerSpec);
});

// ─── Routes ───────────────────────────────────────────────────────────────────
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'TWZ Ltd Fire Extinguisher Management API',
    version: '2.0.0',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/companies', companyRoutes);
app.use('/api/extinguishers', extinguisherRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/inspections', inspectionRoutes);
app.use('/api/maintenance', maintenanceRoutes);
app.use('/api/reports', reportRoutes);

// Admin: manual system maintenance (expiry scan)
app.post('/api/admin/run-expiry-check', authenticate, authorize('admin'), async (_req, res) => {
  try {
    await runExpiryCheck();
    res.json({ message: 'Expiry check completed successfully' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ─── 404 & Global Error Handler ───────────────────────────────────────────────
app.use((_req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

app.use((err, _req, res, _next) => {
  console.error('[Error]', err);
  const status = err.status || 500;
  res.status(status).json({ message: err.message || 'Internal server error' });
});

// ─── DB + Start ───────────────────────────────────────────────────────────────
async function start() {
  try {
    const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/fire_extinguisher_db';
    console.log('🔄 Connecting to MongoDB...');
    
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000, // Timeout after 5s instead of 30s
    });
    console.log('✅ Connected to MongoDB');
  } catch (err) {
    console.error('❌ MongoDB connection failed:', err.message);
    console.log('💡 Make sure MongoDB is running on your system');
    console.log('   - Install MongoDB Community Server if not installed');
    console.log('   - Start MongoDB service: `net start MongoDB` (Windows) or `brew services start mongodb-community` (Mac)');
    console.log('   - Or run: `mongod` to start MongoDB manually');
    process.exit(1);
  }

  try {
    if (isSmtpConfigured()) {
      const smtp = await verifySmtpConnection();
      if (smtp.ok) {
        console.log('✅ SMTP connected — password reset emails enabled');
      } else {
        console.warn(`⚠️ SMTP misconfigured: ${smtp.message}`);
      }
    } else {
      console.warn('⚠️ SMTP not configured — set SMTP_* in server/.env for password reset emails');
    }
  } catch (err) {
    console.warn('⚠️ SMTP check failed:', err.message);
  }

  // Daily expiry check at 8am
  cron.schedule('0 8 * * *', () => {
    runExpiryCheck().catch((err) => console.error('[expiry-check]', err));
  });

  // Initial check 3s after startup
  setTimeout(() => {
    runExpiryCheck().catch((err) => console.error('[expiry-check startup]', err));
  }, 3000);

  app.listen(PORT, () => {
    console.log(`🚀 API Server running on http://localhost:${PORT}`);
    console.log(`📚 API Documentation: http://localhost:${PORT}/api-docs`);
    console.log(`📄 OpenAPI JSON spec: http://localhost:${PORT}/api-docs.json`);
    console.log('🔥 TWZ Ltd Fire Safety Management System is ready!');
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

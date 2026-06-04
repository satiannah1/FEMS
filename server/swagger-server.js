import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import swaggerJsdoc from 'swagger-jsdoc';
import swaggerUi from 'swagger-ui-express';

const app = express();
const SWAGGER_PORT = process.env.SWAGGER_PORT || 8000;
const API_PORT = process.env.PORT || 5000;

// CORS for Swagger documentation access
app.use(
  cors({
    origin: '*', // Allow access from anywhere for documentation
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// ─── Swagger Documentation Configuration ─────────────────────────────────────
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
        url: `http://localhost:${API_PORT}`,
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
            recipient: { $ref: '#/components/schemas/User' },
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

// ─── Swagger UI Setup ─────────────────────────────────────────────────────────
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

app.use('/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, swaggerUiOptions));
app.use('/', swaggerUi.serve, swaggerUi.setup(swaggerSpec, swaggerUiOptions)); // Root also serves docs

// JSON endpoint for the OpenAPI spec
app.get('/docs.json', (_req, res) => {
  res.setHeader('Content-Type', 'application/json');
  res.json(swaggerSpec);
});

// Health check for the documentation server
app.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'TWZ Ltd API Documentation Server',
    version: '2.0.0',
    timestamp: new Date().toISOString(),
    api_server: `http://localhost:${API_PORT}`,
  });
});

// ─── Start Documentation Server ───────────────────────────────────────────────
app.listen(SWAGGER_PORT, () => {
  console.log(`📚 API Documentation Server running on http://localhost:${SWAGGER_PORT}`);
  console.log(`📖 Swagger UI available at: http://localhost:${SWAGGER_PORT}/docs`);
  console.log(`📄 OpenAPI JSON spec: http://localhost:${SWAGGER_PORT}/docs.json`);
  console.log(`🔗 API Server: http://localhost:${API_PORT}`);
});
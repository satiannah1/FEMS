/**
 * @swagger
 * components:
 *   securitySchemes:
 *     BearerAuth:
 *       type: http
 *       scheme: bearer
 *       bearerFormat: JWT
 *       description: 'Enter your JWT token in the format: Bearer {token}'
 * 
 *   responses:
 *     UnauthorizedError:
 *       description: Authentication token is missing or invalid
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               message:
 *                 type: string
 *                 example: "Authentication required"
 * 
 *     ForbiddenError:
 *       description: Access denied - insufficient permissions
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               message:
 *                 type: string
 *                 example: "Access denied"
 * 
 *     NotFoundError:
 *       description: Resource not found
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               message:
 *                 type: string
 *                 example: "Resource not found"
 * 
 *     ValidationError:
 *       description: Validation error in request data
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               message:
 *                 type: string
 *                 example: "Validation failed"
 *               errors:
 *                 type: object
 *                 description: "Field-specific error messages"
 * 
 *   schemas:
 *     User:
 *       type: object
 *       properties:
 *         _id:
 *           type: string
 *           format: objectid
 *           example: "60f1234567890abcdef12345"
 *         firstName:
 *           type: string
 *           example: "John"
 *         lastName:
 *           type: string
 *           example: "Doe"
 *         email:
 *           type: string
 *           format: email
 *           example: "john.doe@twzltd.com"
 *         role:
 *           type: string
 *           enum: [admin, inspector, user]
 *           example: "inspector"
 *         company:
 *           $ref: '#/components/schemas/Company'
 *         isActive:
 *           type: boolean
 *           example: true
 *         createdAt:
 *           type: string
 *           format: date-time
 *           example: "2024-01-15T10:30:00Z"
 *         updatedAt:
 *           type: string
 *           format: date-time
 *           example: "2024-06-15T14:45:00Z"
 * 
 *     Company:
 *       type: object
 *       properties:
 *         _id:
 *           type: string
 *           format: objectid
 *           example: "60f1234567890abcdef12345"
 *         name:
 *           type: string
 *           example: "ABC Manufacturing Ltd"
 *         registrationId:
 *           type: string
 *           example: "ABC-001"
 *         contactEmail:
 *           type: string
 *           format: email
 *           example: "contact@abcmfg.com"
 *         phone:
 *           type: string
 *           example: "+1 234 567 8900"
 *         address:
 *           type: string
 *           example: "123 Industrial St, City"
 *         createdAt:
 *           type: string
 *           format: date-time
 *         updatedAt:
 *           type: string
 *           format: date-time
 * 
 *     FireExtinguisher:
 *       type: object
 *       properties:
 *         _id:
 *           type: string
 *           format: objectid
 *           example: "60f1234567890abcdef12345"
 *         serialNumber:
 *           type: string
 *           example: "FE-2024-001"
 *         location:
 *           type: string
 *           example: "Building A - Floor 2 - East Wing"
 *         type:
 *           type: string
 *           enum: [Water, CO2, Foam, Dry Chemical]
 *           example: "CO2"
 *         size:
 *           type: string
 *           enum: [2.5 lbs, 5 lbs, 9 lbs, 12 lbs]
 *           example: "5 lbs"
 *         installationDate:
 *           type: string
 *           format: date
 *           example: "2024-01-15"
 *         expiryDate:
 *           type: string
 *           format: date
 *           example: "2026-01-15"
 *         lastInspectionDate:
 *           type: string
 *           format: date
 *           example: "2024-06-15"
 *         status:
 *           type: string
 *           enum: [Active, Needs Inspection, Expired, Maintenance Required]
 *           example: "Active"
 *         company:
 *           $ref: '#/components/schemas/Company'
 *         createdAt:
 *           type: string
 *           format: date-time
 *         updatedAt:
 *           type: string
 *           format: date-time
 * 
 *     Inspection:
 *       type: object
 *       properties:
 *         _id:
 *           type: string
 *           format: objectid
 *           example: "60f1234567890abcdef12345"
 *         extinguisher:
 *           $ref: '#/components/schemas/FireExtinguisher'
 *         inspector:
 *           $ref: '#/components/schemas/User'
 *         scheduledDate:
 *           type: string
 *           format: date
 *           example: "2024-07-15"
 *         scheduledTime:
 *           type: string
 *           pattern: '^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$'
 *           example: "14:30"
 *         completedAt:
 *           type: string
 *           format: date-time
 *           example: "2024-07-15T14:30:00Z"
 *         status:
 *           type: string
 *           enum: [Scheduled, In Progress, Completed, Cancelled]
 *           example: "Scheduled"
 *         notes:
 *           type: string
 *           example: "Regular scheduled inspection"
 *         createdBy:
 *           $ref: '#/components/schemas/User'
 *         createdAt:
 *           type: string
 *           format: date-time
 *         updatedAt:
 *           type: string
 *           format: date-time
 * 
 *     MaintenanceLog:
 *       type: object
 *       properties:
 *         _id:
 *           type: string
 *           format: objectid
 *           example: "60f1234567890abcdef12345"
 *         extinguisher:
 *           $ref: '#/components/schemas/FireExtinguisher'
 *         actionTaken:
 *           type: string
 *           example: "Pressure check and gauge calibration"
 *         conditionsNoted:
 *           type: string
 *           example: "Unit in good condition, minor wear on handle"
 *         dateOfAction:
 *           type: string
 *           format: date
 *           example: "2024-06-15"
 *         status:
 *           type: string
 *           enum: [Passed, Failed, Needs Follow-up]
 *           example: "Passed"
 *         performedBy:
 *           $ref: '#/components/schemas/User'
 *         createdAt:
 *           type: string
 *           format: date-time
 *         updatedAt:
 *           type: string
 *           format: date-time
 * 
 *     Notification:
 *       type: object
 *       properties:
 *         _id:
 *           type: string
 *           format: objectid
 *           example: "60f1234567890abcdef12345"
 *         title:
 *           type: string
 *           example: "Inspection Due"
 *         message:
 *           type: string
 *           example: "Fire extinguisher FE-2024-001 requires inspection"
 *         type:
 *           type: string
 *           enum: [inspection, expiry, maintenance, system]
 *           example: "inspection"
 *         user:
 *           $ref: '#/components/schemas/User'
 *         company:
 *           $ref: '#/components/schemas/Company'
 *         extinguisher:
 *           $ref: '#/components/schemas/FireExtinguisher'
 *         seen:
 *           type: boolean
 *           example: false
 *         seenAt:
 *           type: string
 *           format: date-time
 *         createdAt:
 *           type: string
 *           format: date-time
 *         updatedAt:
 *           type: string
 *           format: date-time
 * 
 *     ReportData:
 *       type: object
 *       properties:
 *         period:
 *           type: string
 *           enum: [daily, monthly, yearly]
 *           example: "monthly"
 *         generatedAt:
 *           type: string
 *           format: date-time
 *         user:
 *           $ref: '#/components/schemas/User'
 *         summary:
 *           type: object
 *           properties:
 *             totalExtinguishers:
 *               type: integer
 *               example: 125
 *             activeExtinguishers:
 *               type: integer
 *               example: 98
 *             expiringExtinguishers:
 *               type: integer
 *               example: 15
 *             expiredExtinguishers:
 *               type: integer
 *               example: 12
 *             completedInspections:
 *               type: integer
 *               example: 87
 *             scheduledInspections:
 *               type: integer
 *               example: 23
 *         companies:
 *           type: array
 *           items:
 *             $ref: '#/components/schemas/Company'
 *         extinguishers:
 *           type: array
 *           items:
 *             $ref: '#/components/schemas/FireExtinguisher'
 * 
 *     Error:
 *       type: object
 *       properties:
 *         message:
 *           type: string
 *           example: "Error description"
 *         errors:
 *           type: object
 *           description: "Field-specific validation errors"
 * 
 *     PaginationMeta:
 *       type: object
 *       properties:
 *         page:
 *           type: integer
 *           example: 1
 *         pages:
 *           type: integer
 *           example: 5
 *         total:
 *           type: integer
 *           example: 50
 *         limit:
 *           type: integer
 *           example: 10
 *         hasNext:
 *           type: boolean
 *           example: true
 *         hasPrev:
 *           type: boolean
 *           example: false
 * 
 * /api/auth/register:
 *   post:
 *     summary: Register a new user account
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [firstName, lastName, email, password]
 *             properties:
 *               firstName:
 *                 type: string
 *                 example: "John"
 *               lastName:
 *                 type: string
 *                 example: "Doe"
 *               email:
 *                 type: string
 *                 format: email
 *                 example: "john.doe@twzltd.com"
 *               password:
 *                 type: string
 *                 minLength: 6
 *                 example: "password123"
 *               companyId:
 *                 type: string
 *                 example: "60f1234567890abcdef12345"
 *     responses:
 *       201:
 *         description: User registered successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 user:
 *                   $ref: '#/components/schemas/User'
 *                 token:
 *                   type: string
 *                   example: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
 *       400:
 *         description: Validation error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       409:
 *         description: Email already exists
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 * 
 * /api/auth/login:
 *   post:
 *     summary: Login and receive JWT token
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: "john.doe@twzltd.com"
 *               password:
 *                 type: string
 *                 example: "password123"
 *     responses:
 *       200:
 *         description: Login successful
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 user:
 *                   $ref: '#/components/schemas/User'
 *                 token:
 *                   type: string
 *                   example: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
 *       401:
 *         description: Invalid credentials
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 * 
 * /api/auth/logout:
 *   post:
 *     summary: Logout - invalidate the JWT token
 *     tags: [Auth]
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: Logged out successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "Logged out successfully"
 * 
 * /api/auth/me:
 *   get:
 *     summary: Get current user profile
 *     tags: [Auth]
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: Current user profile
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 user:
 *                   $ref: '#/components/schemas/User'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 * 
 * /api/auth/users:
 *   get:
 *     summary: List all users with pagination and filtering (Admin only)
 *     tags: [Auth]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *         description: Page number
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           default: 20
 *         description: Items per page
 *       - in: query
 *         name: role
 *         schema:
 *           type: string
 *           enum: [admin, inspector, user]
 *         description: Filter by user role
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search by name or email
 *     responses:
 *       200:
 *         description: List of users
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 users:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/User'
 *                 pagination:
 *                   $ref: '#/components/schemas/PaginationMeta'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 *       403:
 *         $ref: '#/components/responses/ForbiddenError'
 * 
 * /api/companies:
 *   get:
 *     summary: List all companies
 *     tags: [Companies]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *         description: Page number
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *         description: Items per page
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search by company name
 *     responses:
 *       200:
 *         description: List of companies
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 companies:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Company'
 *                 pagination:
 *                   $ref: '#/components/schemas/PaginationMeta'
 *   post:
 *     summary: Create a new company
 *     tags: [Companies]
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, registrationId, contactEmail]
 *             properties:
 *               name:
 *                 type: string
 *                 example: "ABC Manufacturing Ltd"
 *               registrationId:
 *                 type: string
 *                 example: "ABC-001"
 *               contactEmail:
 *                 type: string
 *                 format: email
 *                 example: "contact@abcmfg.com"
 *               phone:
 *                 type: string
 *                 example: "+1 234 567 8900"
 *               address:
 *                 type: string
 *                 example: "123 Industrial St, City"
 *     responses:
 *       201:
 *         description: Company created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 company:
 *                   $ref: '#/components/schemas/Company'
 *                 message:
 *                   type: string
 * 
 * /api/extinguishers:
 *   get:
 *     summary: List fire extinguishers with filtering and pagination
 *     tags: [Extinguishers]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *         description: Page number
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *         description: Items per page
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [Active, Needs Inspection, Expired, Maintenance Required]
 *         description: Filter by status
 *       - in: query
 *         name: type
 *         schema:
 *           type: string
 *           enum: [Water, CO2, Foam, Dry Chemical]
 *         description: Filter by extinguisher type
 *       - in: query
 *         name: company
 *         schema:
 *           type: string
 *         description: Filter by company ID
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search by serial number or location
 *     responses:
 *       200:
 *         description: List of fire extinguishers
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 extinguishers:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/FireExtinguisher'
 *                 pagination:
 *                   $ref: '#/components/schemas/PaginationMeta'
 *   post:
 *     summary: Register a new fire extinguisher
 *     tags: [Extinguishers]
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [serialNumber, location, type, size, installationDate, expiryDate, companyId]
 *             properties:
 *               serialNumber:
 *                 type: string
 *                 example: "FE-2024-001"
 *               location:
 *                 type: string
 *                 example: "Building A - Floor 2 - East Wing"
 *               type:
 *                 type: string
 *                 enum: [Water, CO2, Foam, Dry Chemical]
 *                 example: "CO2"
 *               size:
 *                 type: string
 *                 enum: [2.5 lbs, 5 lbs, 9 lbs, 12 lbs]
 *                 example: "5 lbs"
 *               installationDate:
 *                 type: string
 *                 format: date
 *                 example: "2024-01-15"
 *               expiryDate:
 *                 type: string
 *                 format: date
 *                 example: "2026-01-15"
 *               lastInspectionDate:
 *                 type: string
 *                 format: date
 *                 example: "2024-06-15"
 *               companyId:
 *                 type: string
 *                 example: "60f1234567890abcdef12345"
 *     responses:
 *       201:
 *         description: Fire extinguisher registered successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 extinguisher:
 *                   $ref: '#/components/schemas/FireExtinguisher'
 *                 message:
 *                   type: string
 * 
 * /api/inspections:
 *   get:
 *     summary: List inspections with filtering and pagination
 *     tags: [Inspections]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [Scheduled, In Progress, Completed, Cancelled]
 *         description: Filter by inspection status
 *       - in: query
 *         name: inspector
 *         schema:
 *           type: string
 *         description: Filter by inspector ID
 *       - in: query
 *         name: date
 *         schema:
 *           type: string
 *           format: date
 *         description: Filter by scheduled date
 *     responses:
 *       200:
 *         description: List of inspections
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 inspections:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Inspection'
 *   post:
 *     summary: Schedule a new inspection
 *     tags: [Inspections]
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [extinguisherId, scheduledDate, scheduledTime]
 *             properties:
 *               extinguisherId:
 *                 type: string
 *                 example: "60f1234567890abcdef12345"
 *               scheduledDate:
 *                 type: string
 *                 format: date
 *                 example: "2024-07-15"
 *               scheduledTime:
 *                 type: string
 *                 pattern: '^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$'
 *                 example: "14:30"
 *               inspector:
 *                 type: string
 *                 example: "60f1234567890abcdef12345"
 *               notes:
 *                 type: string
 *                 example: "Regular scheduled inspection"
 *     responses:
 *       201:
 *         description: Inspection scheduled successfully
 * 
 * /api/maintenance:
 *   get:
 *     summary: List maintenance logs
 *     tags: [Maintenance]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: query
 *         name: extinguisher
 *         schema:
 *           type: string
 *         description: Filter by extinguisher ID
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [Passed, Failed, Needs Follow-up]
 *         description: Filter by maintenance status
 *     responses:
 *       200:
 *         description: List of maintenance logs
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 logs:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/MaintenanceLog'
 *   post:
 *     summary: Log a new maintenance activity
 *     tags: [Maintenance]
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [extinguisherId, actionTaken, conditionsNoted, dateOfAction, status]
 *             properties:
 *               extinguisherId:
 *                 type: string
 *                 example: "60f1234567890abcdef12345"
 *               actionTaken:
 *                 type: string
 *                 example: "Pressure check and gauge calibration"
 *               conditionsNoted:
 *                 type: string
 *                 example: "Unit in good condition, minor wear on handle"
 *               dateOfAction:
 *                 type: string
 *                 format: date
 *                 example: "2024-06-15"
 *               status:
 *                 type: string
 *                 enum: [Passed, Failed, Needs Follow-up]
 *                 example: "Passed"
 *     responses:
 *       201:
 *         description: Maintenance activity logged successfully
 * 
 * /api/notifications:
 *   get:
 *     summary: Get user notifications
 *     tags: [Notifications]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: query
 *         name: seen
 *         schema:
 *           type: boolean
 *         description: Filter by seen status
 *     responses:
 *       200:
 *         description: List of user notifications
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 notifications:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Notification'
 * 
 * /api/notifications/{id}/seen:
 *   patch:
 *     summary: Mark a notification as seen
 *     tags: [Notifications]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Notification ID
 *     responses:
 *       200:
 *         description: Notification marked as seen
 * 
 * /api/notifications/stats:
 *   get:
 *     summary: Get notification statistics
 *     tags: [Notifications]
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: Notification statistics
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 total:
 *                   type: integer
 *                   example: 15
 *                 unseen:
 *                   type: integer
 *                   example: 3
 *                 seen:
 *                   type: integer
 *                   example: 12
 */
 *
 * /api/auth/inspectors:
 *   get:
 *     summary: Get list of available inspectors
 *     tags: [Auth]
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: List of inspectors
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 inspectors:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       _id:
 *                         type: string
 *                       firstName:
 *                         type: string
 *                       lastName:
 *                         type: string
 *                       email:
 *                         type: string
 *                       company:
 *                         type: object
 *                         properties:
 *                           name:
 *                             type: string
 *
 * /api/auth/users/{id}:
 *   patch:
 *     summary: Update a user (admin only)
 *     tags: [Auth]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: User ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               role:
 *                 type: string
 *                 enum: [admin, inspector, user]
 *               isActive:
 *                 type: boolean
 *               companyId:
 *                 type: string
 *     responses:
 *       200:
 *         description: User updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 user:
 *                   $ref: '#/components/schemas/User'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 *       403:
 *         $ref: '#/components/responses/ForbiddenError'
 *       404:
 *         $ref: '#/components/responses/NotFoundError'
 *
 * /api/auth/admin/create-user:
 *   post:
 *     summary: Admin creates privileged accounts (admin/inspector)
 *     tags: [Auth]
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [firstName, lastName, email, password, role]
 *             properties:
 *               firstName:
 *                 type: string
 *                 example: "Jane"
 *               lastName:
 *                 type: string
 *                 example: "Smith"
 *               email:
 *                 type: string
 *                 format: email
 *                 example: "jane.smith@twzltd.com"
 *               password:
 *                 type: string
 *                 minLength: 6
 *                 example: "securepass123"
 *               role:
 *                 type: string
 *                 enum: [admin, inspector]
 *                 example: "inspector"
 *               companyId:
 *                 type: string
 *                 example: "60f1234567890abcdef12345"
 *     responses:
 *       201:
 *         description: Account created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 user:
 *                   $ref: '#/components/schemas/User'
 *                 message:
 *                   type: string
 *                   example: "Inspector account created successfully"
 *       400:
 *         $ref: '#/components/responses/ValidationError'
 *       409:
 *         description: Email already exists
 *
 * /api/auth/profile:
 *   put:
 *     summary: Update own profile information
 *     tags: [Auth]
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               firstName:
 *                 type: string
 *                 example: "John"
 *               lastName:
 *                 type: string
 *                 example: "Doe"
 *               email:
 *                 type: string
 *                 format: email
 *                 example: "john.doe@twzltd.com"
 *     responses:
 *       200:
 *         description: Profile updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 user:
 *                   $ref: '#/components/schemas/User'
 *                 message:
 *                   type: string
 *                   example: "Profile updated successfully"
 *       409:
 *         description: Email already in use
 *
 * /api/auth/change-password:
 *   post:
 *     summary: Change own password
 *     tags: [Auth]
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [currentPassword, newPassword]
 *             properties:
 *               currentPassword:
 *                 type: string
 *                 example: "currentpass123"
 *               newPassword:
 *                 type: string
 *                 minLength: 6
 *                 example: "newpass123"
 *     responses:
 *       200:
 *         description: Password changed successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "Password changed successfully. Please log in again with your new password."
 *       400:
 *         description: Current password incorrect or validation error
 *
 * /api/auth/forgot-password:
 *   post:
 *     summary: Request password reset code via email
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email]
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: "user@twzltd.com"
 *     responses:
 *       200:
 *         description: Reset code sent (if email exists)
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "If that email is registered, a password reset code has been sent to your inbox."
 *                 expiresIn:
 *                   type: string
 *                   example: "15 minutes"
 *                 emailSent:
 *                   type: boolean
 *                 smtpConfigured:
 *                   type: boolean
 *
 * /api/auth/reset-password:
 *   post:
 *     summary: Reset password using email code
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, resetToken, newPassword]
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: "user@twzltd.com"
 *               resetToken:
 *                 type: string
 *                 example: "123456"
 *               newPassword:
 *                 type: string
 *                 minLength: 6
 *                 example: "newpassword123"
 *     responses:
 *       200:
 *         description: Password reset successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "Password reset successfully. You can now log in with your new password."
 *       400:
 *         description: Invalid or expired reset code
 *
 * /api/companies/{id}:
 *   get:
 *     summary: Get company details with extinguishers
 *     tags: [Companies]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Company ID
 *     responses:
 *       200:
 *         description: Company details with extinguishers
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 company:
 *                   $ref: '#/components/schemas/Company'
 *                 extinguishers:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/FireExtinguisher'
 *       403:
 *         $ref: '#/components/responses/ForbiddenError'
 *       404:
 *         $ref: '#/components/responses/NotFoundError'
 *   put:
 *     summary: Update company information
 *     tags: [Companies]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Company ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *                 example: "Updated Manufacturing Ltd"
 *               address:
 *                 type: string
 *                 example: "456 New Industrial Blvd, Updated City"
 *               contactEmail:
 *                 type: string
 *                 format: email
 *                 example: "newcontact@company.com"
 *               phone:
 *                 type: string
 *                 example: "+1 555 123 4567"
 *     responses:
 *       200:
 *         description: Company updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Company'
 *       404:
 *         $ref: '#/components/responses/NotFoundError'
 *
 * /api/companies/{id}/notify-police:
 *   post:
 *     summary: Log police notification for expired extinguishers
 *     tags: [Companies]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Company ID
 *     responses:
 *       200:
 *         description: Police contact logged
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "Police contact logged for ABC Manufacturing Ltd. 3 expired extinguisher(s) on record."
 *                 company:
 *                   $ref: '#/components/schemas/Company'
 *                 expiredCount:
 *                   type: integer
 *                   example: 3
 *       400:
 *         description: No expired extinguishers or notifications not seen
 *
 * /api/extinguishers/{id}:
 *   get:
 *     summary: Get extinguisher details with maintenance logs and inspections
 *     tags: [Extinguishers]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Extinguisher ID
 *     responses:
 *       200:
 *         description: Extinguisher details
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 extinguisher:
 *                   $ref: '#/components/schemas/FireExtinguisher'
 *                 maintenanceLogs:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/MaintenanceLog'
 *                 inspections:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Inspection'
 *       403:
 *         $ref: '#/components/responses/ForbiddenError'
 *       404:
 *         $ref: '#/components/responses/NotFoundError'
 *   put:
 *     summary: Update extinguisher information
 *     tags: [Extinguishers]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Extinguisher ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               serialNumber:
 *                 type: string
 *                 example: "FE-2024-002"
 *               location:
 *                 type: string
 *                 example: "Building B - Floor 1 - Main Lobby"
 *               type:
 *                 type: string
 *                 enum: [Water, CO2, Foam, Dry Chemical]
 *               size:
 *                 type: string
 *                 enum: [2.5 lbs, 5 lbs, 9 lbs, 12 lbs]
 *               installationDate:
 *                 type: string
 *                 format: date
 *               expiryDate:
 *                 type: string
 *                 format: date
 *               lastInspectionDate:
 *                 type: string
 *                 format: date
 *     responses:
 *       200:
 *         description: Extinguisher updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/FireExtinguisher'
 *       409:
 *         description: Serial number already exists
 *   delete:
 *     summary: Remove extinguisher and related records
 *     tags: [Extinguishers]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Extinguisher ID
 *     responses:
 *       200:
 *         description: Extinguisher deleted successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "Extinguisher and related records deleted successfully"
 *       404:
 *         $ref: '#/components/responses/NotFoundError'
 *
 * /api/inspections/{id}:
 *   get:
 *     summary: Get inspection details
 *     tags: [Inspections]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Inspection ID
 *     responses:
 *       200:
 *         description: Inspection details
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Inspection'
 *       404:
 *         $ref: '#/components/responses/NotFoundError'
 *   patch:
 *     summary: Update inspection status or details
 *     tags: [Inspections]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Inspection ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [scheduled, completed, cancelled, missed]
 *               scheduledDate:
 *                 type: string
 *                 format: date
 *               scheduledTime:
 *                 type: string
 *                 example: "14:30"
 *               assignedInspectorId:
 *                 type: string
 *               notes:
 *                 type: string
 *     responses:
 *       200:
 *         description: Inspection updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Inspection'
 *       403:
 *         $ref: '#/components/responses/ForbiddenError'
 *   delete:
 *     summary: Cancel and delete inspection
 *     tags: [Inspections]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Inspection ID
 *     responses:
 *       200:
 *         description: Inspection cancelled and deleted
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "Inspection cancelled and deleted"
 *       400:
 *         description: Cannot delete completed inspection
 *
 * /api/maintenance/{id}:
 *   get:
 *     summary: Get maintenance log details
 *     tags: [Maintenance]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Maintenance log ID
 *     responses:
 *       200:
 *         description: Maintenance log details
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/MaintenanceLog'
 *       404:
 *         $ref: '#/components/responses/NotFoundError'
 *   patch:
 *     summary: Update maintenance log
 *     tags: [Maintenance]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Maintenance log ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               actionTaken:
 *                 type: string
 *                 example: "Updated pressure check and visual inspection"
 *               conditionsNoted:
 *                 type: string
 *                 example: "All components functioning properly"
 *               status:
 *                 type: string
 *                 enum: [passed, failed, needs_repair, replaced]
 *               maintenanceType:
 *                 type: string
 *                 enum: [inspection, repair, recharge, replacement, testing, other]
 *     responses:
 *       200:
 *         description: Maintenance log updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/MaintenanceLog'
 *       403:
 *         description: Can only update own maintenance logs
 *   delete:
 *     summary: Delete maintenance log (admin only)
 *     tags: [Maintenance]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Maintenance log ID
 *     responses:
 *       200:
 *         description: Maintenance log deleted successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "Maintenance log deleted successfully"
 *       404:
 *         $ref: '#/components/responses/NotFoundError'
 *
 * /api/notifications:
 *   get:
 *     summary: Get user notifications
 *     tags: [Notifications]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: query
 *         name: seen
 *         schema:
 *           type: boolean
 *         description: Filter by seen status
 *     responses:
 *       200:
 *         description: List of user notifications
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Notification'
 *
 * /api/notifications/{id}/seen:
 *   patch:
 *     summary: Mark notification as seen
 *     tags: [Notifications]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Notification ID
 *     responses:
 *       200:
 *         description: Notification marked as seen
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Notification'
 *       404:
 *         $ref: '#/components/responses/NotFoundError'
 *
 * /api/notifications/seen-all:
 *   patch:
 *     summary: Mark all notifications as seen
 *     tags: [Notifications]
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: All notifications marked as seen
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "All notifications marked as seen"
 *
 * /api/notifications/stats:
 *   get:
 *     summary: Get notification statistics
 *     tags: [Notifications]
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: Notification statistics
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 unseen:
 *                   type: integer
 *                   example: 5
 *                 expiredUnseen:
 *                   type: integer
 *                   example: 2
 *
 * /api/reports/preview:
 *   get:
 *     summary: Get real-time report data (JSON preview)
 *     tags: [Reports]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: query
 *         name: period
 *         schema:
 *           type: string
 *           enum: [daily, monthly, yearly]
 *           default: daily
 *         description: Report period
 *     responses:
 *       200:
 *         description: Real-time report data
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ReportData'
 *
 * /api/reports/export:
 *   get:
 *     summary: Download report as PDF or CSV
 *     tags: [Reports]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: query
 *         name: format
 *         required: true
 *         schema:
 *           type: string
 *           enum: [pdf, csv]
 *         description: Export format
 *       - in: query
 *         name: period
 *         schema:
 *           type: string
 *           enum: [daily, monthly, yearly]
 *           default: daily
 *         description: Report period
 *     responses:
 *       200:
 *         description: File download
 *         content:
 *           application/pdf:
 *             schema:
 *               type: string
 *               format: binary
 *           text/csv:
 *             schema:
 *               type: string
 *       400:
 *         description: Invalid format parameter
 */
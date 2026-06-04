# TWZ Ltd Fire Extinguisher Management API Testing Guide

## 🚀 Quick Start

### Swagger Documentation
- **Swagger UI**: http://localhost:8000/docs
- **OpenAPI JSON**: http://localhost:8000/docs.json
- **API Server**: http://localhost:5000

### Authentication Setup
1. First register a user account or use existing credentials
2. Copy the JWT token from login response
3. In Swagger UI, click "Authorize" button (🔒)
4. Enter: `Bearer YOUR_JWT_TOKEN`
5. All authenticated endpoints will now work

## 📋 API Endpoints Overview

### Authentication & User Management (`/api/auth`)
- `POST /register` - Create new user account (role: user)
- `POST /login` - Login and get JWT token
- `POST /logout` - Invalidate JWT token
- `GET /me` - Get current user profile
- `GET /inspectors` - List available inspectors
- `GET /users` - List all users (admin only)
- `PATCH /users/{id}` - Update user (admin only)
- `POST /admin/create-user` - Create admin/inspector accounts
- `PUT /profile` - Update own profile
- `POST /change-password` - Change own password
- `POST /forgot-password` - Request password reset
- `POST /reset-password` - Reset password with code

### Companies (`/api/companies`)
- `GET /` - List companies with pagination
- `POST /` - Create new company (admin only)
- `GET /{id}` - Get company details with extinguishers
- `PUT /{id}` - Update company (admin only)
- `POST /{id}/notify-police` - Log police notification

### Fire Extinguishers (`/api/extinguishers`)
- `GET /` - List extinguishers with filtering
- `POST /` - Register new extinguisher (admin only)
- `GET /{id}` - Get extinguisher details with logs
- `PUT /{id}` - Update extinguisher (admin only)
- `DELETE /{id}` - Remove extinguisher (admin only)

### Inspections (`/api/inspections`)
- `GET /` - List inspections with filtering
- `POST /` - Schedule new inspection
- `GET /{id}` - Get inspection details
- `PATCH /{id}` - Update inspection status/details
- `DELETE /{id}` - Cancel inspection

### Maintenance (`/api/maintenance`)
- `GET /` - List maintenance logs
- `POST /` - Log maintenance activity (inspector only)
- `GET /{id}` - Get maintenance log details
- `PATCH /{id}` - Update maintenance log
- `DELETE /{id}` - Delete maintenance log (admin only)

### Notifications (`/api/notifications`)
- `GET /` - Get user notifications
- `PATCH /{id}/seen` - Mark notification as seen
- `PATCH /seen-all` - Mark all notifications as seen
- `GET /stats` - Get notification statistics

### Reports (`/api/reports`)
- `GET /preview` - Get report data (JSON)
- `GET /export` - Download report (PDF/CSV)

## 🔐 Role-Based Access Control

### Admin Role
- Full system access
- User management (create/update/deactivate)
- Company management (create/update)
- Extinguisher management (create/update/delete)
- Read-only access to inspections and maintenance
- Report generation and export

### Inspector Role
- Field operations focus
- Conduct inspections and maintenance
- Schedule inspections
- Update inspection results
- Log maintenance activities
- View assigned work and company data
- Report generation

### User Role
- Company-specific access
- View own company's extinguishers
- Schedule inspections for company equipment
- Cancel own scheduled inspections
- View notifications and reports
- Update own profile

## 📊 Testing Scenarios

### 1. User Registration & Authentication
```bash
# Register new user
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "firstName": "John",
    "lastName": "Doe", 
    "email": "john.doe@test.com",
    "password": "password123"
  }'

# Login
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "john.doe@test.com",
    "password": "password123"
  }'
```

### 2. Company Management
```bash
# Create company (admin only)
curl -X POST http://localhost:5000/api/companies \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test Manufacturing Ltd",
    "registrationId": "TEST-001",
    "contactEmail": "contact@test.com",
    "phone": "+1 555 123 4567",
    "address": "123 Test St, Test City"
  }'

# List companies
curl -X GET http://localhost:5000/api/companies \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### 3. Fire Extinguisher Management
```bash
# Register extinguisher (admin only)
curl -X POST http://localhost:5000/api/extinguishers \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "serialNumber": "FE-TEST-001",
    "location": "Test Building - Floor 1",
    "type": "CO2",
    "size": "5 lbs",
    "installationDate": "2024-01-15",
    "expiryDate": "2026-01-15",
    "companyId": "COMPANY_ID_HERE"
  }'

# List extinguishers with filtering
curl -X GET "http://localhost:5000/api/extinguishers?status=active&page=1&limit=10" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### 4. Inspection Scheduling
```bash
# Schedule inspection
curl -X POST http://localhost:5000/api/inspections \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "extinguisherId": "EXTINGUISHER_ID_HERE",
    "scheduledDate": "2024-07-01",
    "scheduledTime": "09:00",
    "assignedInspectorId": "INSPECTOR_ID_HERE",
    "notes": "Regular monthly inspection"
  }'

# Update inspection status
curl -X PATCH http://localhost:5000/api/inspections/INSPECTION_ID \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "status": "completed",
    "notes": "Inspection completed successfully"
  }'
```

### 5. Maintenance Logging
```bash
# Log maintenance activity
curl -X POST http://localhost:5000/api/maintenance \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "extinguisherId": "EXTINGUISHER_ID_HERE",
    "actionTaken": "Pressure check and visual inspection",
    "conditionsNoted": "Unit in excellent condition",
    "dateOfAction": "2024-06-01",
    "status": "passed",
    "maintenanceType": "inspection"
  }'
```

### 6. Report Generation
```bash
# Get report preview (JSON)
curl -X GET "http://localhost:5000/api/reports/preview?period=monthly" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"

# Download PDF report
curl -X GET "http://localhost:5000/api/reports/export?format=pdf&period=monthly" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  --output monthly-report.pdf

# Download CSV report
curl -X GET "http://localhost:5000/api/reports/export?format=csv&period=daily" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  --output daily-report.csv
```

## 🔍 Query Parameters

### Pagination
- `page` - Page number (default: 1)
- `limit` - Items per page (default: 20, max: 100)

### Filtering
- `search` - Text search in relevant fields
- `status` - Filter by status values
- `type` - Filter by type (extinguishers)
- `role` - Filter by user role
- `company` - Filter by company ID
- `extinguisher` - Filter by extinguisher ID
- `inspector` - Filter by inspector ID
- `seen` - Filter notifications by seen status

## ⚠️ Important Notes

### Status Values
- **Extinguishers**: `active`, `expiring_soon`, `expired`
- **Inspections**: `scheduled`, `completed`, `cancelled`, `missed`
- **Maintenance**: `passed`, `failed`, `needs_repair`, `replaced`

### Date Formats
- Use ISO date format: `YYYY-MM-DD`
- Time format: `HH:mm` (24-hour)
- DateTime responses in ISO 8601 format

### Error Responses
- `400` - Bad Request (validation errors)
- `401` - Unauthorized (invalid/missing token)
- `403` - Forbidden (insufficient permissions)
- `404` - Not Found
- `409` - Conflict (duplicate data)
- `500` - Internal Server Error

### Rate Limiting
API endpoints may be rate-limited. Check response headers:
- `X-RateLimit-Limit` - Request limit
- `X-RateLimit-Remaining` - Remaining requests
- `X-RateLimit-Reset` - Reset time

## 🧪 Test Data

Use the database export files in `/database-export/` for test data:
- `companies.json` - Sample companies
- `fireextinguishers.json` - Sample extinguishers
- `users.json` - Sample users
- `inspections.json` - Sample inspections
- `maintenancelogs.json` - Sample maintenance logs

## 📱 Integration Examples

### JavaScript/Fetch
```javascript
// Login and store token
const loginResponse = await fetch('http://localhost:5000/api/auth/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email: 'user@test.com', password: 'password123' })
});
const { token } = await loginResponse.json();

// Use token for authenticated requests
const extinguishers = await fetch('http://localhost:5000/api/extinguishers', {
  headers: { 'Authorization': `Bearer ${token}` }
});
```

### Python/Requests
```python
import requests

# Login
response = requests.post('http://localhost:5000/api/auth/login', 
  json={'email': 'user@test.com', 'password': 'password123'})
token = response.json()['token']

# Authenticated request
headers = {'Authorization': f'Bearer {token}'}
extinguishers = requests.get('http://localhost:5000/api/extinguishers', 
  headers=headers)
```

## 🧪 Automated Tests
```bash
# Terminal 1 — API must be running
cd server && npm run dev

# Terminal 2 — Run automated tests
cd server && npm run test:api
```

Tests cover:
- Health check endpoint
- Authentication (login, profile access)
- Pagination defaults
- Reports preview functionality
- OpenAPI spec availability

## 💾 Database Export
```bash
cd server && npm run export:db
```
Output: `database-export/*.json` + `manifest.json`

---

## 🎯 Complete API Documentation

Visit **http://localhost:8000/docs** for the complete interactive Swagger UI documentation with:
- All endpoint details and parameters
- Request/response schemas
- Authentication setup
- Try-it-out functionality
- Model definitions
- Example requests and responses
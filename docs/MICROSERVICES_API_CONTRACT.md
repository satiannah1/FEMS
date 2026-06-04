# Microservices Architecture & REST API Contract

## Current State
The application is a **modular monolith** (Express + MongoDB). Boundaries are ready to split into microservices.

## Proposed Microservices

| Service | Responsibility | Current Routes |
|---------|----------------|----------------|
| **Auth Service** | JWT, users, roles, password reset | `/api/auth/*` |
| **Asset Service** | Companies, extinguishers | `/api/companies/*`, `/api/extinguishers/*` |
| **Inspection Service** | Schedule & conduct inspections | `/api/inspections/*` |
| **Maintenance Service** | Field maintenance logs | `/api/maintenance/*` |
| **Notification Service** | Expiry alerts, cron | `/api/notifications/*`, expiry cron |
| **Reporting Service** | PDF/CSV real-time exports | `/api/reports/*` |

## Inter-Service Communication (future)
- **Sync**: REST + JWT forwarded via API Gateway
- **Async**: Message queue (e.g. RabbitMQ) for `extinguisher.expired` → Notification Service

## API Gateway Contract
```
Client → Gateway (HTTPS) → Service
Headers: Authorization: Bearer <JWT>
         X-Request-Id: uuid
         Content-Type: application/json
```

## OpenAPI / Swagger
Live documentation: **http://localhost:5000/api-docs**

JSON spec: **http://localhost:5000/api-docs.json**

Tags: Auth, Companies, Extinguishers, Inspections, Maintenance, Notifications, **Reports**

## Reports API Contract

### `GET /api/reports/preview?period=daily|monthly|yearly`
**Auth**: Bearer JWT (all roles; data scoped by role)

**Response 200**:
```json
{
  "generatedAt": "ISO8601",
  "period": "monthly",
  "stock": { "totalInStock": 42, "addedInPeriod": 3, "active": 30, "expiringSoon": 8, "expired": 4 },
  "inspections": { "scheduled": 5, "completed": 12, "cancelled": 1, "missed": 0, "inPeriod": [] },
  "expiredExtinguishers": [],
  "maintenanceHistory": []
}
```

### `GET /api/reports/export?format=pdf|csv&period=daily|monthly|yearly`
**Response 200**: Binary file (`Content-Disposition: attachment`)

## Pagination Contract (all list endpoints)
| Query | Default | Max |
|-------|---------|-----|
| `page` | 1 | — |
| `limit` | **5** | 100 |

**Response shape**:
```json
{
  "items": [],
  "pagination": { "page": 1, "limit": 5, "total": 23, "pages": 5 }
}
```

## Role Matrix (summary)
| Endpoint | admin | inspector | user |
|----------|-------|-----------|------|
| CRUD companies/extinguishers | ✓ | — | read |
| Inspections POST | — | ✓ | ✓ |
| Maintenance POST | — | ✓ | — |
| Reports export | ✓ | ✓ | ✓ (scoped) |
| Users admin | ✓ | — | — |

See Swagger for full request/response schemas.

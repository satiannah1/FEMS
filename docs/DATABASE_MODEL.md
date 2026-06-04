# Database Model — TWZ Ltd Fire Extinguisher System

## Entity-Relationship Overview

```mermaid
erDiagram
    User ||--o| Company : "belongs to"
    Company ||--{ FireExtinguisher : has
    Company ||--{ Inspection : has
    Company ||--{ MaintenanceLog : has
    Company ||--{ Notification : has
    FireExtinguisher ||--{ Inspection : scheduled_for
    FireExtinguisher ||--{ MaintenanceLog : serviced
    FireExtinguisher ||--{ Notification : alerts
    User ||--{ Inspection : schedules
    User ||--{ Inspection : assigned_inspector
    User ||--{ MaintenanceLog : inspector
    User ||--{ Notification : receives
    User ||--{ PasswordResetToken : reset
    Inspection ||--o| MaintenanceLog : linked
```

## Collections

### User (`users`)
| Field | Type | Notes |
|-------|------|-------|
| firstName, lastName | String | Required |
| email | String | Unique, lowercase |
| password | String | bcrypt hashed |
| role | enum | `admin`, `inspector`, `user` |
| company | ObjectId → Company | Optional FK |
| isActive | Boolean | Admin can deactivate |

### Company (`companies`)
| Field | Type | Notes |
|-------|------|-------|
| name | String | Facility name |
| registrationId | String | Unique business ID |
| contactEmail, phone, address | String | Contact info |
| extinguisherCount | Number | Denormalized count |
| policeNotifiedAt | Date | Compliance audit |

### FireExtinguisher (`fireextinguishers`)
| Field | Type | Notes |
|-------|------|-------|
| serialNumber + company | Unique compound index |
| type | enum | Water, CO2, Foam, Dry Chemical |
| size | enum | 2.5–12 lbs |
| installationDate, expiryDate | Date | Lifecycle |
| status | enum | active, expiring_soon, expired |
| lastInspectionDate | Date | Updated by maintenance |

### Inspection (`inspections`)
| Field | Type | Notes |
|-------|------|-------|
| extinguisher, company | FK | Required |
| scheduledBy | User FK | Who requested |
| assignedInspector | User FK | Optional |
| scheduledDate, scheduledTime | Date, String | Appointment |
| status | enum | scheduled, completed, cancelled, missed |

### MaintenanceLog (`maintenancelogs`)
| Field | Type | Notes |
|-------|------|-------|
| inspector | User FK | Inspector only |
| maintenanceType | enum | inspection, repair, etc. |
| actionTaken, conditionsNoted | String | Field notes |
| status | enum | passed, failed, needs_repair, replaced |

### Notification (`notifications`)
| Field | Type | Notes |
|-------|------|-------|
| user, company, extinguisher | FK | Alert target |
| type | enum | expiring_soon, expired |
| seen, seenAt | Boolean, Date | User acknowledgment |

### PasswordResetToken (`passwordresettokens`)
| Field | Type | Notes |
|-------|------|-------|
| user | FK | Owner |
| tokenHash | String | bcrypt of 6-digit code |
| expiresAt | Date | TTL index auto-delete |

## Indexes
- `FireExtinguisher`: `{ company, serialNumber }` unique
- `PasswordResetToken`: `{ expiresAt }` TTL
- `Notification`: `{ user, extinguisher, type }`

## Pagination
All list APIs default to **5 items per page** (`server/utils/pagination.js`).

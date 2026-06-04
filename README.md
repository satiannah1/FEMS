# TWZ Ltd Fire Extinguisher Management System

A comprehensive full-stack fire safety compliance management system designed for **TWZ Ltd** to manage, inspect, and maintain fire extinguishers across various large commercial and industrial facilities.

## 🚀 Features

### Core Functionality
- **Fire Extinguisher Registration** — Track serial numbers, locations, types (Water, CO2, Foam, Dry Chemical), sizes, installation dates, and expiry dates
- **Automated Status Tracking** — Real-time status updates: `active`, `expiring_soon` (within 30 days), `expired`
- **Company Management** — Register and manage multiple commercial facilities with contact information and compliance tracking
- **Inspection Scheduling** — Schedule inspections, assign inspectors, and notify relevant personnel
- **Maintenance Logging** — Record inspection results, repairs, recharges, replacements, and testing activities
- **Automated Notifications** — Daily cron job + manual triggers to create alerts for near-expiry and expired units
- **Compliance Workflow** — Users mark notifications as seen, managers log police contact for expired units

### User Roles (separated duties)
- **Admin** — System features, user accounts, companies, extinguisher records, expiry scans, and data integrity (read-only on field work)
- **Inspector** — Conduct inspections, log maintenance, schedule field work, log police contact for expired units
- **User** — View extinguisher status, notifications, and schedule inspection requests

### Password Reset (SMTP)
Forgot-password sends a **6-digit code by email** via SMTP. Configure in `server/.env`:

```
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your_email@gmail.com
SMTP_PASS=your_app_password
SMTP_FROM="TWZ Fire Safety <your_email@gmail.com>"
```

For Gmail, use an [App Password](https://support.google.com/accounts/answer/185833). Without SMTP, codes are logged on the server console only (dev).

### Security & Best Practices
- **JWT-based Authentication** — Secure token-based auth with session management
- **Role-based Authorization** — Granular access control for all endpoints
- **Token Blacklisting** — Logout invalidates tokens immediately
- **Rate Limiting** — Global and auth-specific rate limits to prevent abuse
- **Helmet.js Security** — HTTP security headers enabled
- **Input Validation** — Comprehensive validation on all endpoints
- **Password Hashing** — bcrypt with salt rounds for secure password storage
- **CORS Protection** — Configured for trusted origins only

### API Features
- **Swagger UI Documentation** — Interactive API docs at `/api-docs`
- **Pagination Support** — All list endpoints support pagination
- **Advanced Filtering** — Search, filter by status, type, company, date ranges
- **Real-time Reports** — Dashboard stats and notification summaries
- **Cascade Delete** — Related records properly cleaned up on deletion

---

## 📋 Tech Stack

### Frontend
- **React 18** — Component-based UI
- **Vite** — Fast build tool and dev server
- **React Router v6** — Client-side routing
- **React Hot Toast** — Beautiful toast notifications
- **Modern CSS** — Custom design system with responsive layout

### Backend
- **Node.js** — JavaScript runtime
- **Express** — Web framework
- **MongoDB** — NoSQL database
- **Mongoose** — ODM for MongoDB
- **JWT** — JSON Web Tokens for auth
- **bcrypt** — Password hashing
- **node-cron** — Scheduled tasks
- **Helmet** — Security middleware
- **express-rate-limit** — Rate limiting
- **Swagger** — API documentation

---

## 🛠️ Prerequisites

- **Node.js** 18+ and npm
- **MongoDB** 5.0+ (running locally or remote connection)

---

## ⚙️ Installation & Setup

### 1. Clone the Repository
```bash
git clone <repository-url>
cd fire
```

### 2. Backend Setup

```bash
cd server
npm install
```

**Configure environment variables:**
```bash
cp .env.example .env
```

Edit `.env`:
```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/fire_extinguisher_db
JWT_SECRET=your_strong_secret_key_here
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
EXPIRY_WARNING_DAYS=30
```

**Start the server:**
```bash
npm run dev
```

**Start the API documentation server (separate terminal):**
```bash
npm run docs:dev
```

API Server will run on: **http://localhost:5000**  
API Documentation will run on: **http://localhost:8000**

### 3. Frontend Setup

```bash
cd client
npm install
```

**Start the development server:**
```bash
npm run dev
```

Frontend will run on: **http://localhost:5173** (proxies API requests to backend)

---

## 📖 Quick Start Workflow

1. **Register an account** at `/register`
   - Choose role: Admin, Inspector, or User
   - Enter first name, last name, email, and password (min 6 characters)

2. **Login** at `/login` with your credentials

3. **Create a Company** (Admin/Inspector only)
   - Navigate to **Companies** page
   - Click **+ Add Company**
   - Enter company name, registration ID, contact email, address, phone

4. **Register Fire Extinguishers**
   - Navigate to **Extinguishers** page
   - Click **+ Register Extinguisher**
   - Fill in: Serial number, location, type, size, installation date, expiry date
   - Optionally add last inspection date

5. **Schedule Inspections**
   - Navigate to **Inspections** page
   - Click **+ Schedule Inspection**
   - Select extinguisher, date, time, and optionally assign an inspector

6. **Log Maintenance Activities** (Inspector/Admin only)
   - Navigate to **Maintenance** page
   - Click **+ Log Activity**
   - Record action taken, conditions noted, date, and result status

7. **Check Notifications**
   - Navigate to **Notifications** page
   - View expiry warnings and expired alerts
   - Mark notifications as seen
   - Admins/Inspectors can run manual expiry check

8. **Compliance Workflow for Expired Units**
   - Ensure all expired notifications are marked as seen
   - Navigate to the Company detail page
   - Click **🚔 Log Police Contact** to record compliance action

---

## 🔌 API Overview

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register a new user |
| POST | `/api/auth/login` | Login and receive JWT token |
| POST | `/api/auth/logout` | Logout and invalidate token |
| GET | `/api/auth/me` | Get current user profile |
| GET | `/api/auth/users` | List all users (Admin only) |
| PATCH | `/api/auth/users/:id` | Update user (Admin only) |

### Companies
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/companies` | List all companies |
| GET | `/api/companies/:id` | Get company details |
| POST | `/api/companies` | Create a company |
| PUT | `/api/companies/:id` | Update company |
| POST | `/api/companies/:id/notify-police` | Log police contact |

### Fire Extinguishers
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/extinguishers` | List extinguishers (with pagination & filters) |
| GET | `/api/extinguishers/:id` | Get extinguisher by ID |
| POST | `/api/extinguishers` | Register new extinguisher |
| PUT | `/api/extinguishers/:id` | Update extinguisher |
| DELETE | `/api/extinguishers/:id` | Delete extinguisher |

### Inspections
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/inspections` | List inspections (with pagination) |
| GET | `/api/inspections/:id` | Get inspection details |
| POST | `/api/inspections` | Schedule a new inspection |
| PATCH | `/api/inspections/:id` | Update inspection |
| DELETE | `/api/inspections/:id` | Cancel inspection |

### Maintenance Logs
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/maintenance` | List maintenance logs |
| GET | `/api/maintenance/:id` | Get log details |
| POST | `/api/maintenance` | Log maintenance activity |
| PATCH | `/api/maintenance/:id` | Update log |
| DELETE | `/api/maintenance/:id` | Delete log |

### Notifications
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/notifications` | Get user notifications |
| PATCH | `/api/notifications/:id/seen` | Mark one as seen |
| PATCH | `/api/notifications/seen-all` | Mark all as seen |
| GET | `/api/notifications/stats` | Get notification stats |

### Admin
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/admin/run-expiry-check` | Manually trigger expiry scan |

**Authentication:** Include JWT in header as `Authorization: Bearer <token>`

---

## 📚 API Documentation

Interactive Swagger UI available at: **http://localhost:8000/docs**

To start the documentation server:
```bash
cd server
npm run docs:dev  # Development mode with auto-reload
# OR
npm run docs      # Production mode
```

Features:
- Try out all endpoints directly from the browser
- View request/response schemas  
- Test authentication flows
- Explore all available endpoints by tag
- Separate from main API server (no port conflicts)

---

## 🎨 UI Highlights

- **Modern Design System** — Clean, professional interface with custom design tokens
- **Responsive Layout** — Works seamlessly on desktop, tablet, and mobile
- **Real-time Toast Notifications** — Instant feedback for all actions
- **Loading States** — Smooth loading indicators for async operations
- **Role-based Navigation** — Dynamic sidebar based on user permissions
- **Empty States** — Helpful empty state illustrations with guidance
- **Status Badges** — Color-coded visual indicators for statuses
- **Modal Forms** — Accessible modal dialogs for all CRUD operations
- **Pagination** — Clean pagination UI for large data sets
- **Search & Filter** — Powerful filtering on all list pages

---

## 🔒 Security Features

- JWT token expiration and renewal
- Token blacklisting on logout
- Password strength validation (min 6 characters)
- Email format validation
- Rate limiting (300 req/15min global, 20 req/15min auth)
- CORS whitelisting
- Helmet security headers
- Role-based access control on all routes
- Input sanitization and validation
- Secure password hashing with bcrypt (10 salt rounds)

---

## ⏰ Automated Tasks

- **Daily Expiry Check** — Runs every day at 8:00 AM
- **Startup Check** — Runs 3 seconds after server start
- **Status Updates** — Automatically updates extinguisher statuses
- **Notification Generation** — Creates notifications for expiring/expired units

---

## 🏗️ Project Structure

```
fire/
├── client/                 # React frontend
│   ├── src/
│   │   ├── api.js         # API service layer
│   │   ├── App.jsx        # Main app component with routing
│   │   ├── main.jsx       # React entry point
│   │   ├── index.css      # Global styles
│   │   ├── components/    # Reusable components
│   │   │   ├── Layout.jsx
│   │   │   └── Layout.css
│   │   ├── context/       # React context
│   │   │   └── AuthContext.jsx
│   │   └── pages/         # Page components
│   │       ├── Auth.css
│   │       ├── Login.jsx
│   │       ├── Register.jsx
│   │       ├── Dashboard.jsx
│   │       ├── Companies.jsx
│   │       ├── CompanyDetail.jsx
│   │       ├── Extinguishers.jsx
│   │       ├── Inspections.jsx
│   │       ├── Maintenance.jsx
│   │       ├── Notifications.jsx
│   │       └── Users.jsx
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
│
├── server/                # Node.js backend
│   ├── index.js          # Server entry point
│   ├── middleware/       # Express middleware
│   │   └── auth.js
│   ├── models/           # Mongoose models
│   │   ├── User.js
│   │   ├── Company.js
│   │   ├── FireExtinguisher.js
│   │   ├── Inspection.js
│   │   ├── MaintenanceLog.js
│   │   └── Notification.js
│   ├── routes/           # API route handlers
│   │   ├── auth.js
│   │   ├── companies.js
│   │   ├── extinguishers.js
│   │   ├── inspections.js
│   │   ├── maintenance.js
│   │   └── notifications.js
│   ├── services/         # Business logic
│   │   └── expiryChecker.js
│   ├── utils/            # Utility functions
│   │   └── status.js
│   ├── .env.example      # Environment variables template
│   └── package.json
│
└── README.md             # This file
```

---

## 📝 Environment Variables

### Server (.env)
```env
PORT=5000
SWAGGER_PORT=8000
MONGODB_URI=mongodb://127.0.0.1:27017/fire_extinguisher_db
JWT_SECRET=your_strong_secret_key_here
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
EXPIRY_WARNING_DAYS=30
```

---

## 🧪 Testing the System

1. **Start both servers** (backend on :5000, frontend on :5173)
2. **Register** as Admin
3. **Create a company** with registration ID, email, contact info
4. **Add extinguishers** with various expiry dates (some within 30 days, some expired)
5. **Run expiry check** from Notifications page
6. **View notifications** created for expiring/expired units
7. **Schedule an inspection** for an extinguisher
8. **Log maintenance** activity as an inspector
9. **Mark notifications as seen**
10. **Log police contact** for companies with expired extinguishers

---

## 🤝 Contributing

This system was built for TWZ Ltd's specific requirements. For modifications or enhancements, follow these guidelines:

1. Maintain the existing architecture and patterns
2. Add appropriate validation for all inputs
3. Update Swagger docs for new endpoints
4. Ensure role-based access control is properly implemented
5. Add pagination for any new list endpoints
6. Follow the existing code style and naming conventions

---

## 📄 License

Proprietary — Built for TWZ Ltd

---

## 🆘 Troubleshooting

### MongoDB Connection Issues
- Ensure MongoDB is running: `mongod` or check your service manager
- Verify `MONGODB_URI` in `.env` is correct
- Check firewall settings if using remote MongoDB

### Port Already in Use
- Backend: Change `PORT` in `server/.env`
- Frontend: Vite will auto-select another port or configure in `vite.config.js`

### JWT Token Issues
- Ensure `JWT_SECRET` is set in `.env`
- Clear localStorage in browser DevTools if tokens are stale
- Check token expiration setting `JWT_EXPIRES_IN`

### CORS Errors
- Verify `CLIENT_URL` in server `.env` matches your frontend URL
- Check that both servers are running

---

## 📞 Support

For issues, questions, or feature requests related to TWZ Ltd Fire Extinguisher Management System, please contact the development team.

---

**Built with ❤️ for TWZ Ltd — Ensuring Fire Safety Compliance Across All Facilities**

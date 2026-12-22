# K3 Rides (K3 Transport Co.) — MERN Stack Website & Admin Panel

A full-stack **MERN** (MongoDB, Express.js, React, Node.js) logistics & rides platform featuring a public customer booking website and a complete **Admin Operations Panel**.

## Project Structure

```
Rides/
├── package.json       # Root scripts
├── server/            # Express + Mongoose REST API (JWT Auth + local JSON fallback)
└── client/            # React 18 + Vite + Tailwind CSS + Lucide + Recharts
```

## Features

### Public Website (`/`)
- Modern K3 Transport Co. hero showcase synced live with active **Advertise Banners** from the Admin Panel.
- Services, fleet catalog, and active subscription plans pulled dynamically from the backend.
- **Book a Load** form that submits directly to `POST /api/trips/public` and appears immediately inside the Admin Panel's **Trips & Bookings** queue.

### Admin Panel (`/admin/dashboard`)
- **Dashboard Overview** matching the K3 Rides reference layout:
  - System Performance & Governance (Total Drivers, Active Customers, Active Trips, Blocked Accounts)
  - K3 Ledger & Subscription Revenue (`₹10 Pending K3 Dues`, Fees Collected, Subscription Revenue, Admin Wallet, Global Commission)
  - Attention banner for pending Driver KYC verifications
  - Operations Management cards (Driver Verification, Customer Governance, Trip & Booking Monitor)
  - Live global search bar across drivers, customers, and trips
- **Driver KYC**: Filter, inspect Aadhaar/DL/RC, approve/reject, toggle live GPS sharing, add/delete drivers.
- **Vehicles**: Commercial fleet registry, RC verification, status cycling.
- **Advertise Banners**: Create, pause/activate, delete banners synced to the public website.
- **Customers**: Cargo shipper directory with suspend/reactivate governance.
- **Trips & Bookings**: Live dispatch queue, status filter, go-live, complete, and force-cancel actions.
- **Subscriptions**: Create, toggle, and manage Driver/Shipper subscription plans.
- **Commission**: Global commission slider, per-vehicle category overrides, and live fee calculator.
- **Wallet & Ledger**: Recharts cashflow visualization, one-click due settlement, and manual ledger entries.
- **Settings**: Brand info, alerts automation, and database engine status.

## Admin Login Setup
Configure your admin credentials and JWT secret in `server/.env` (never committed to Git — see `server/.env.example`):
```env
JWT_SECRET=your_long_random_secret
ADMIN_NAME=Admin
ADMIN_EMAIL=your-admin@domain.com
ADMIN_PASSWORD=your-strong-password
```

## Quick Start

1. **Install dependencies** (already done for `server/` and `client/`):
   ```powershell
   npm.cmd run install:all
   ```
2. **Start the backend API** (port `5000`):
   ```powershell
   npm.cmd run dev:server
   ```
   > Connects automatically to MongoDB (`server/.env` → `MONGO_URI`). If MongoDB is not running locally, it automatically falls back to a persistent JSON store (`server/data/local-db.json`) pre-seeded with realistic K3 Rides data.
3. **Start the React frontend** (port `5173`):
   ```powershell
   npm.cmd run dev:client
   ```
4. **Seed MongoDB** (when MongoDB is running):
   ```powershell
   npm.cmd run seed
   ```

# 🚗 EzPark

**EzPark** is a peer-to-peer parking marketplace that connects drivers looking for convenient parking spaces with owners who want to monetize their unused parking areas.

Drivers can discover nearby parking spaces — including EV charging-enabled spots — make instant reservations, navigate to their destinations, and complete secure OTP-verified bookings.

With real-time availability, GPS tracking, transparent pricing, automated billing, vehicle insurance benefits, and a seamless booking lifecycle, EzPark makes parking smarter, safer, and more accessible.

---

## ✨ Features

### 🚘 Driver Features

- **Parking Categories** – Choose between Regular Parking and Parking + EV Charging.
- **Live Map Discovery** – Discover nearby parking spaces through an interactive map with real-time availability.
- **Instant Booking** – Reserve available parking slots in seconds and access owner details.
- **Photo Gallery** – Browse real photos of the parking space, entrance, and surroundings in a swipeable lightbox before booking.
- **Turn-by-Turn Navigation** – Navigate directly to booked parking locations using Leaflet Routing Machine.
- **OTP-Secured Entry & Exit** – Secure parking access and vehicle handover through unique one-time passwords.
- **Transparent Pricing** – View detailed, itemized payment breakdowns — Parking and EV Charging shown as separate line items — plus grace periods, overtime fees, and fairness adjustments.
- **EV Charging Awareness** – View charger socket types (15A/16A socket, 3.3 kW wall box, 7.4 kW AC, up to 22 kW three-phase) and per-hour charging rates before booking.
- **Real-Time GPS Tracking** – Share live location with parking owners throughout an active booking.
- **Ratings & Reviews** – Rate parking experiences based on punctuality, behavior, and reliability.

### 🅿️ Parking Owner Features

- **List Parking Spaces** – Register driveways, garages, private lots, or EV-ready parking spaces to generate additional income.
- **Two Listing Categories** – Choose between Regular Parking and Parking + EV Charging.
- **Split Hourly Pricing** – Set a parking price (₹/hour) and, for EV spots, a separate EV charging rate (₹/hour) — simple and transparent, with suggested rates based on charger type.
- **Charger Type Selection** – Pick from 4 charger/socket types; each shows its kW rating and a suggested hourly rate.
- **Booking Dashboard** – Manage incoming reservations, driver arrivals, active bookings, and earnings.
- **Category Management** – Filter and manage Regular and EV-enabled parking spaces separately.
- **Live Driver Tracking** – Monitor the real-time location of drivers with confirmed bookings.
- **OTP-Verified Access** – Ensure secure parking entry and exact session verification through booking-specific Entry and Exit OTPs.
- **Flexible Availability Management** – Open or close parking slots with instant availability updates.
- **Automated Time-Based Billing** – Automatically calculate parking + charging charges, overtime fees, grace periods, and fairness adjustments based on OTP-verified session duration.

### 🛡️ Security & Additional Features

- **Identity & Digital KYC Verification** – Support consent-based Aadhaar verification through authorized KYC service providers.
- **Vehicle & Document Verification** – Integrate with authorized vehicle verification platforms and APIs, such as VAHAN, to validate vehicle registration and ownership details.
- **Vehicle Insurance Support Fund** – Allocate a predefined portion of platform fees to a dedicated Insurance Support Fund, providing eligible drivers access to vehicle insurance benefits through authorized insurance providers and promoting a safer, more secure community.

---

## 📸 Application Screenshots

### 🏠 Landing Page

<img width="1896" height="862" alt="ezpark-landing" src="https://github.com/user-attachments/assets/6b5ba3a0-43c5-4c92-95d2-33e92f5db08b" />

### 📊 Dashboard

<img width="1897" height="857" alt="ezpark-dashboard" src="https://github.com/user-attachments/assets/75399934-ed05-4537-8c2e-360fdbcb1818" />

---

## 🛠️ Tech Stack (Demo app)

| Layer | Technology |
|---|---|
| Frontend Framework | React 18 |
| Build Tool | Vite |
| Programming Language | JavaScript (JSX) |
| Styling | Tailwind CSS 3 |
| State Management | Zustand |
| Client-Side Routing | React Router v6 |
| Map Integration | Leaflet |
| Map Components | React-Leaflet |
| Route Navigation | Leaflet Routing Machine |
| Data Persistence | Browser localStorage |

---

## 📁 Project Structure (Demo app)

```text
EzPark/
│
├── src/
│   ├── components/
│   │   ├── BookingPanel.jsx
│   │   ├── ConfirmedBookingCard.jsx
│   │   ├── InvoiceScreen.jsx
│   │   ├── OwnerRouteMap.jsx
│   │   ├── ParkingCategoryBadge.jsx
│   │   ├── RouteMap.jsx
│   │   ├── SlotCard.jsx
│   │   ├── SlotPhotoGallery.jsx
│   │   └── ...
│   │
│   ├── pages/
│   │   ├── LandingPage.jsx
│   │   ├── AboutPage.jsx
│   │   ├── LoginPage.jsx
│   │   ├── SignupPage.jsx
│   │   ├── MainScreen.jsx
│   │   ├── DriverDashboard.jsx
│   │   ├── OwnerDashboard.jsx
│   │   └── CreateParkingSlotPage.jsx
│   │
│   ├── store/
│   │   └── useStore.js
│   │
│   └── utils/
│       ├── bookingStateMachine.js
│       ├── paymentCalculator.js
│       ├── overstayCalculator.js
│       ├── parkingCategories.js
│       ├── slotAvailabilityManager.js
│       ├── distanceCalculator.js
│       ├── userDatabase.js
│       └── mockData.js
│
├── public/
│   └── images/
│       └── parking/          # Seeded demo listing photos
├── package.json
└── README.md
```

---

## 📷 Photo Gallery

Every parking listing can include photos so drivers can see the space before booking.

- **Owner uploads** – In step 3 of the listing wizard, owners upload a minimum of 3 and up to 7 photos. The form suggests capturing the parking environment, entrance gate, and side/alternate views of the space.
- **Automatic compression** – Uploaded images are resized (max 1280px) and compressed to JPEG before storage, keeping listings lightweight.
- **Driver viewing** – Inside the **Book Parking** panel, drivers can open a full-screen gallery with large images, thumbnail navigation, arrow keys, and prev/next controls.
- **Seeded listings** – Demo listings ship with local sample photos from `public/images/parking/`.

---

## 🔄 Booking Lifecycle

EzPark follows a structured booking state machine to ensure reliable parking reservations, accurate time-based billing, and secure vehicle handovers.

### Booking Flow

```text
        CONFIRMED
            |
            | Entry OTP Verified
            v
          ACTIVE
            |
            | Planned End Time Passed
            v
        OVERSTAYING
            |
            | Exit OTP Verified
            v
         COMPLETED
```

### Additional Booking Transitions

| Current State | Event | Next State |
|---|---|---|
| CONFIRMED | Booking Cancelled | CANCELLED |
| CONFIRMED | Booking Confirmation Expires | EXPIRED |
| CONFIRMED | Entry OTP Verified | ACTIVE |
| ACTIVE | Planned End Time Passed | OVERSTAYING |
| OVERSTAYING | Exit OTP Verified | COMPLETED |

Every booking transition is validated, timestamped, persisted, and recorded in the system event log.

---

## 💰 Pricing & Billing System

EzPark provides transparent parking and EV charging fees through an automated time-based billing system designed for residential setups.

### Key Pricing Components

- **Parking Hourly Rate** – An hourly parking price (₹/hour) configured by the owner, applied to every listing.
- **EV Charging Rate** – For EV-enabled listings, a separate hourly charging rate (₹/hour) set by the owner on top of the parking price.
- **Effective Hourly Rate** – For EV slots, billing uses `parking price + EV charging rate`; regular slots bill at the parking price alone.
- **Overstay Grace Period** – A 5-minute grace period before overtime charges apply.
- **Dynamic Overtime Charges** – Additional time-based charges calculated automatically at 1.3× the effective hourly rate if a vehicle remains parked past the booked duration.
- **Fairness Adjustments** – Adjustments for delays caused by parking owners.
- **Itemized Invoice** – The final bill lists **Parking** and **EV Charging** as separate line items for EV bookings.
- **Automated Session Billing** – Automatically calculates total parking and charging fees from verified Entry OTP and Exit OTP timestamps, eliminating disputes over manual meter readings.
- **Platform Fee** – A small, transparent fee applied to every successful booking transaction.
- **Vehicle Insurance Fund Allocation** – A predefined portion of the platform fee is allocated to a dedicated Vehicle Insurance Support Fund.

Drivers can review the detailed, itemized payment breakdown before confirming their bookings.

---

## 🅿️ Parking System

EzPark's core marketplace lets owners list private parking spaces (driveways, garages, private lots) and drivers reserve them by the hour with transparent, time-based billing.

### How It Works

1. Parking owners register a listing under **Regular Parking** (or **Parking + EV Charging**), set a simple hourly parking price (₹/hour), upload photos, and define availability windows — up to 24/7.
2. Drivers discover spaces on an interactive map with live availability ("X slots available / Y total") and browse photos before choosing one.
3. Drivers pick a date, duration, and planned end time, then confirm the booking — the slot's `availableSlots` count is decremented atomically so overselling is impossible.
4. On arrival, the driver shares live GPS with the owner and verifies entry with an **Entry OTP**; the booking moves from `CONFIRMED` → `ACTIVE` and the billing timer starts.
5. After the planned end time the booking enters `OVERSTAYING`; leaving early or staying past the 5-minute grace period adjusts the final bill automatically.
6. At departure, **Exit OTP** verification completes the session (`COMPLETED`) and EzPark computes the final itemized invoice — base parking charge, overtime at 1.3× after the grace period, and fairness adjustments — with a small platform fee applied.

Regular listings bill at the parking hourly rate alone; EV-enabled listings add a separate charging rate on top (see EV Charging System below).

---

## ⚡ EV Charging System

EzPark enables peer-to-peer EV charging using standard residential electrical setups — from 15A/16A 3-pin sockets to 22 kW AC chargers — without requiring smart OCPP hardware.

### Charger Types

Owners pick one of four charger/socket types when creating an EV listing. Each shows its power rating and a suggested hourly rate:

| Charger Type | Power Rating | Suggested Rate |
|---|---|---|
| 15A / 16A 3-Pin Socket | up to 3.3 kW | ₹30/hr |
| 3.3 kW Wall Box | 3.3 kW | ₹30/hr |
| 7.4 kW Single-Phase AC (Type 2) | 7.4 kW | ₹70/hr |
| 11 kW – 22 kW Three-Phase AC (Type 2) | up to 22 kW | ₹150/hr |

### How It Works

1. Parking owners create a listing under **Parking + EV Charging**, select their charger type, and set a parking price plus a separate EV charging rate (₹/hour).
2. Drivers discover EV-enabled parking spaces and see the charger type and both rates before making a reservation.
3. At arrival, Entry OTP verification starts the active session; at departure, Exit OTP verification ends the session.
4. EzPark automatically calculates the final bill as `(parking rate + EV charging rate) × session duration`, plus any overstay charges — itemized as separate Parking and EV Charging lines for full transparency.

---

## 🔐 OTP-Based Verification

Security and billing accuracy are central to the EzPark booking process.

The OTP verification system supports:

- Unique OTP generation for confirmed bookings.
- Entry verification before activating a booking and starting the billing timer.
- Secure vehicle handover verification.
- Exit verification before completing a booking and finalizing time-based charges.
- Booking state transitions based on successful OTP verification.

This ensures that parking access and booking completion follow a controlled verification process.

---

## 🚀 Getting Started

Follow these steps to run EzPark (Demo app) locally.

### Prerequisites

Make sure you have the following installed:

- Node.js
- npm
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/Gowtham81126/EzPark.git
```

### 2. Navigate to the Project Directory

```bash
cd EzPark
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Start the Development Server

```bash
npm run dev
```

### 5. Open the Application

Open the local URL displayed in your terminal.

Typically:

```text
http://localhost:5173
```

---

## 👤 Sample Demo Accounts

EzPark automatically initializes the following demo accounts on first load.

| Name | Role | Phone Number | Password |
|---|---|---|---|
| Gowtham | Driver | `9876500001` | `password123` |
| Samuel | Parking Owner | `9876500002` | `password123` |
| Ajay | Parking Owner | `9876500003` | `password123` |
| Dan | Parking Owner | `9876500004` | `password123` |
| David | Parking Owner | `9876500005` | `password123` |

### 📍 Seeded Demo Parking Listings

Sample parking owners come with pre-loaded Chennai parking listings, each with 3 sample photos.

| Owner | Location | Category | Pricing | Availability |
|---|---|---|---|---|
| Samuel | T Nagar | Regular Parking | ₹25/hour | 24/7 |
| David | Egmore | Regular Parking | ₹40/hour | 7 AM – 10 PM |
| Ajay | Anna Nagar | EV + Parking (3.3 kW Wall Box) | ₹25 parking + ₹30 charging /hr | 24/7 |
| Dan | Velachery | EV + Parking (7.4 kW AC) | ₹40 parking + ₹70 charging /hr | 8 AM – 11 PM |

### 🧪 Testing Both User Roles Simultaneously

To test the driver and parking owner functionalities:

1. Open EzPark in two separate browser windows or tabs.
2. Log in as a Driver in the first window.
3. Log in as a Parking Owner in the second window.
4. Test parking listings, photo uploads, bookings, OTP verification, and GPS tracking.
5. Observe application updates across both windows.

---

## 📜 Available Scripts

| Command | Description |
|---|---|
| `npm install` | Install project dependencies |
| `npm run dev` | Start the Vite development server |
| `npm run build` | Generate an optimized production build |
| `npm run preview` | Preview the production build locally |

---

> **Note:** EzPark is a demo application — all data (accounts, listings, bookings, photos) is stored in the browser's localStorage. It resets if browser data is cleared and does not sync across devices. The repo is intended to demonstrate the product flow and UI.

<p align="center">
  <b>Developed by Gowtham S</b>
  <br/>
  © 2026 EzPark
</p>

# 🚗 EzPark

**EzPark** is a peer-to-peer parking marketplace that connects drivers looking for convenient parking spaces with owners who want to monetize their unused parking areas.

Drivers can discover nearby parking spaces, including EV charging-enabled spots, make instant reservations, navigate to their destinations, and complete secure OTP-verified bookings.

With real-time availability, GPS tracking, transparent pricing, automated billing, vehicle insurance benefits, and a seamless booking lifecycle, EzPark makes parking smarter, safer, and more accessible.

---

## ✨ Features

### 🚘 Driver Features

- **Parking Categories** – Choose between Regular Parking and Parking + EV Charging.
- **Live Map Discovery** – Discover nearby parking spaces through an interactive map with real-time availability.
- **Instant Booking** – Reserve available parking slots in seconds and access owner details.
- **Turn-by-Turn Navigation** – Navigate directly to booked parking locations using Leaflet Routing Machine.
- **OTP-Secured Entry & Exit** – Secure parking access and vehicle handover through unique one-time passwords.
- **Transparent Pricing** – View detailed payment breakdowns, including base charges, grace periods, overtime fees, and fairness adjustments.
- **EV Charging Awareness** – View per-kWh charging rates on EV-enabled parking listings before booking.
- **Real-Time GPS Tracking** – Share live location with parking owners throughout an active booking.
- **Vehicle Insurance Support Fund** – Contribute to a dedicated Insurance Fund through a small platform fee on successful bookings, helping eligible drivers access insurance benefits through authorized partners and fostering a safer, more secure parking community.
- **Ratings & Reviews** – Rate parking experiences based on punctuality, behavior, and reliability.

### 🅿️ Parking Owner Features

- **List Parking Spaces** – Register driveways, garages, private lots, or EV-ready parking spaces to generate additional income.
- **Two Listing Categories** – Choose between Regular Parking and Parking + EV Charging.
- **Per-kWh EV Charging Pricing** – Set custom electricity rates (₹/kWh) for home-based EV charging.
- **OCPP-Based EV Charger Management** – Integrate OCPP-compatible EV chargers to monitor charging status, energy consumption, and charging sessions.
- **Booking Dashboard** – Manage incoming reservations, driver arrivals, active bookings, and earnings.
- **Category Management** – Filter and manage Regular and EV-enabled parking spaces separately.
- **Live Driver Tracking** – Monitor the real-time location of drivers with confirmed bookings.
- **OTP-Verified Access** – Ensure secure parking entry through booking-specific OTP verification.
- **Flexible Availability Management** – Open or close parking slots with instant availability updates.
- **Automated Billing** – Calculate overtime charges, grace periods, and fairness adjustments automatically.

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

## 🛠️ Tech Stack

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
| EV Charger Communication | OCPP |
| Data Persistence | Browser localStorage |

---

## 📁 Project Structure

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
├── package.json
└── README.md
```

---

## 🔄 Booking Lifecycle

EzPark follows a structured booking state machine to ensure reliable parking reservations and secure vehicle handovers.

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

EzPark provides transparent parking charges through an automated pricing and billing system.

### Key Pricing Components

- **Base Parking Charges** – Hourly parking rates configured by the parking owner.
- **Overstay Grace Period** – A 5-minute grace period before overtime charges apply.
- **Dynamic Overtime Charges** – Additional charges calculated based on extended parking duration.
- **Fairness Adjustments** – Adjustments for delays caused by parking owners.
- **Automated Final Billing** – Automatic calculation of the final payable amount.
- **EV Charging Rates** – Electricity charges displayed in ₹/kWh for EV-enabled listings.
- **Platform Fee** – A small, transparent fee applied to every successful parking transaction.
- **Vehicle Insurance Fund Allocation** – A predefined portion of the platform fee is allocated to a dedicated Vehicle Insurance Support Fund, helping eligible drivers access insurance benefits through authorized providers.

Drivers can review the detailed payment breakdown, including applicable platform fees, before confirming their bookings.

---

## ⚡ EV Charging System

EzPark supports peer-to-peer EV charging by allowing parking owners to list their home-based EV charging facilities.

### How It Works

1. Parking owners create a listing under **Parking + EV Charging**.
2. Owners configure their electricity charging rate in ₹/kWh.
3. Drivers discover EV-enabled parking spaces.
4. Drivers view the charging rate before making a reservation.
5. OCPP-compatible EV chargers can communicate with the platform for charging management and monitoring.
6. The EV charging facility is provided by the parking owner.

The platform supports EV charging listings alongside regular parking spaces, enabling parking owners to offer their charging facilities to EV drivers.

---

## 🔐 OTP-Based Verification

Security is an important part of the EzPark booking process.

The OTP verification system supports:

- Unique OTP generation for confirmed bookings.
- Entry verification before activating a booking.
- Secure vehicle handover verification.
- Exit verification before completing a booking.
- Booking state transitions based on successful OTP verification.

This ensures that parking access and booking completion follow a controlled verification process.

---

## 🚀 Getting Started

Follow these steps to run EzPark locally.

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

Sample parking owners come with pre-loaded Chennai parking listings.

| Owner | Location | Category | Pricing | Availability |
|---|---|---|---|---|
| Samuel | T Nagar | Regular Parking | ₹25/hour | 24/7 |
| David | Egmore | Regular Parking | ₹40/hour | 7 AM – 10 PM |
| Ajay | Anna Nagar | EV + Parking | ₹18/kWh | 24/7 |
| Dan | Velachery | EV + Parking | ₹22/kWh | 8 AM – 11 PM |

### 🧪 Testing Both User Roles Simultaneously

To test the driver and parking owner functionalities:

1. Open EzPark in two separate browser windows or tabs.
2. Log in as a Driver in the first window.
3. Log in as a Parking Owner in the second window.
4. Test parking listings, bookings, OTP verification, and GPS tracking.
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

<p align="center">
  <b>Developed by Gowtham S</b>
  <br/>
  © 2026 EzPark
</p>

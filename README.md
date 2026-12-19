# 🚗 EzPark

**EzPark** is a peer-to-peer parking marketplace that connects drivers looking for convenient parking spaces with owners who want to monetize their unused parking areas.

Drivers can discover nearby parking spaces — including EV charging-enabled spots — as distance-sorted cards, make instant reservations, get route directions, and complete secure OTP-verified bookings.

With real-time availability, GPS-based distance sorting, transparent pricing, automated billing, and a seamless booking lifecycle, EzPark makes parking smarter, safer, and more accessible.

---

## ✨ Features

### 🚘 Driver Features

- **Parking Categories** – Regular Parking or Parking + EV Charging.
- **Distance-Sorted Slot Cards** – Nearby spots as cards sorted by live distance — no map searching. Filter by availability and category.
- **Instant Booking** – Reserve slots in seconds and view owner details.
- **Photo Gallery** – Browse real photos of the space before booking.
- **Route Preview & Directions** – Live map of your route plus Google Maps directions.
- **OTP-Secured Entry & Exit** – One-time passwords for secure access and handover.
- **Transparent Pricing** – Itemized breakdowns with grace periods, overtime, and EV charging shown separately.
- **EV Charging Awareness** – Charger types and hourly rates visible before booking.
- **Live GPS Location** – Continuous tracking for accurate distances and routes.
- **Ratings & Reviews** – Rate parking experiences after each session.

### 🅿️ Parking Owner Features

- **List Parking Spaces** – Register driveways, garages, or EV-ready spots to earn income.
- **Two Listing Categories** – Regular Parking and Parking + EV Charging.
- **Split Hourly Pricing** – Separate parking and EV charging rates with suggested pricing.
- **Charger Type Selection** – 4 charger/socket types with kW ratings and suggested rates.
- **Booking Dashboard** – Card-based menu for reservations, sessions, and earnings.
- **Category Management** – Manage Regular and EV spaces separately.
- **Session Oversight** – Live timers, grace periods, and extra charges for active sessions.
- **OTP-Verified Access** – Entry and Exit OTPs for secure handovers.
- **Flexible Availability** – Open or close slots instantly.
- **Booking History & Ratings** – Past bookings grouped by place; rate drivers post-session.
- **Automated Time-Based Billing** – Auto-calculated charges, overtime, and grace periods.

### 🛡️ Security & Planned Features

The following integrations are planned for the platform and are not yet implemented in the demo:

- **Identity & Digital KYC Verification** – Support consent-based Aadhaar verification through authorized KYC service providers.
- **Vehicle & Document Verification** – Integrate with authorized vehicle verification platforms and APIs, such as VAHAN, to validate vehicle registration and ownership details.
- **Vehicle Insurance Support Fund** – Allocate a predefined portion of platform fees to a dedicated Insurance Support Fund, providing eligible drivers access to vehicle insurance benefits through authorized insurance providers and promoting a safer, more secure community.

---

## 📸 Application Screenshots

### 🏠 Landing Page

<img width="1896" height="860" alt="ezpark-landing" src="https://github.com/user-attachments/assets/016ad6a3-fe2c-4fd9-a180-5fe7b3309793" />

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
| Map Integration | Leaflet + React-Leaflet |
| Distance Calculation | Haversine formula (straight-line) |
| Directions | Google Maps deep links |
| Data Persistence | Browser localStorage |

---

## 📁 Project Structure

```text
EzPark/
│
├── src/
│   ├── App.jsx                  # Root component: routes, auth guards, global timers
│   ├── main.jsx                 # React entry point
│   ├── index.css                # Global styles / Tailwind directives
│   │
│   ├── components/
│   │   ├── AvailabilityPicker.jsx
│   │   ├── BookingPanel.jsx
│   │   ├── BookingProgress.jsx
│   │   ├── CancelConfirmationModal.jsx
│   │   ├── CompletionFlow.jsx
│   │   ├── ConfirmedBookingCard.jsx
│   │   ├── EditSlotDialog.jsx
│   │   ├── ErrorBoundary.jsx
│   │   ├── InvoiceScreen.jsx
│   │   ├── LocationTabs.jsx
│   │   ├── Navbar.jsx
│   │   ├── NotificationCenter.jsx
│   │   ├── NotificationToast.jsx
│   │   ├── NotificationTypeIcon.jsx
│   │   ├── ParkingCategoryBadge.jsx
│   │   ├── PaymentBreakdown.jsx
│   │   ├── RatingForm.jsx
│   │   ├── RouteMap.jsx
│   │   ├── SlotCard.jsx
│   │   └── SlotPhotoGallery.jsx
│   │
│   ├── pages/
│   │   ├── LandingPage.jsx
│   │   ├── AboutPage.jsx
│   │   ├── ContactPage.jsx
│   │   ├── LoginPage.jsx
│   │   ├── SignupPage.jsx
│   │   ├── ProfilePage.jsx
│   │   ├── NotificationsPage.jsx
│   │   ├── MainScreen.jsx
│   │   ├── CreateParkingSlotPage.jsx
│   │   ├── DriverDashboard.jsx
│   │   ├── FindParkingPage.jsx
│   │   ├── MyBookingsPage.jsx
│   │   ├── BookingHistoryPage.jsx
│   │   ├── OwnerDashboard.jsx
│   │   ├── OwnerLocationsPage.jsx
│   │   ├── OwnerConfirmedPage.jsx
│   │   ├── OwnerActivePage.jsx
│   │   └── OwnerBookingHistoryPage.jsx
│   │
│   ├── store/
│   │   └── useStore.js          # Zustand store: bookings, slots, users, notifications
│   │
│   └── utils/
│       ├── availabilityFormatter.js
│       ├── bookingGrouper.js
│       ├── bookingStateMachine.js
│       ├── distanceCalculator.js
│       ├── formatters.js
│       ├── mockData.js
│       ├── notificationHelper.js
│       ├── overstayCalculator.js
│       ├── parkingCategories.js
│       ├── paymentCalculator.js
│       ├── slotAvailabilityManager.js
│       ├── timeAvailability.js
│       └── userDatabase.js
│
├── public/
│   ├── favicon.svg / favicon.png
│   └── images/
│       ├── bg.png               # Shared page background
│       ├── logo.svg / logo.png  # App logo
│       ├── gowtham.jpg          # Demo avatar
│       └── parking/             # Seeded demo listing photos (parking-1..12)
│
├── index.html
├── package.json
├── vite.config.js               # Dev server on port 5000
├── tailwind.config.js
├── postcss.config.js
└── README.md
```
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
- **Vehicle Insurance Fund Allocation** *(planned)* – A predefined portion of the platform fee will be allocated to a dedicated Vehicle Insurance Support Fund.

Drivers can review the detailed, itemized payment breakdown before confirming their bookings.

---

## 🅿️ Parking System

EzPark's core marketplace lets owners list private parking spaces (driveways, garages, private lots) and drivers reserve them by the hour with transparent, time-based billing.

### How It Works

1. Parking owners register a listing under **Regular Parking** (or **Parking + EV Charging**), set a simple hourly parking price (₹/hour), upload photos, and define availability windows — up to 24/7.
2. Drivers see nearby spaces as cards sorted by live distance from their GPS location, with availability ("X slots available / Y total") and photos before choosing one.
3. Drivers pick a duration (and number of slots), then confirm the booking — the slot's `availableSlots` count is decremented atomically so overselling is impossible.
4. On arrival, the driver verifies entry with an **Entry OTP**; the owner confirms it and the booking moves from `CONFIRMED` → `ACTIVE` and the billing timer starts.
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
http://localhost:5000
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

> **Note:** EzPark is a demo application. Data is stored in browser localStorage, resets when browser data is cleared, and does not sync across devices. The project structure and tech stack may differ from production, and the demo may lack some specified features and functionalities.

---

<p align="center">
  <b>Developed by Gowtham S</b>
  <br/>
  © 2026 EzPark
</p>

# 🚗 EzPark – Peer-to-Peer Parking Marketplace

**Find. Book. Park. Earn.**

EzPark is a peer-to-peer parking marketplace that connects drivers looking for convenient parking spaces with owners who want to monetize their unused parking areas. Drivers can discover nearby parking slots, make instant reservations, navigate to their destinations, and complete secure OTP-verified bookings.

With real-time availability, GPS tracking, transparent pricing, automated billing, and a seamless booking lifecycle, EzPark makes parking smarter, simpler, and more accessible.

**GitHub Repository:** [https://github.com/Gowtham81126/EzPark](https://github.com/Gowtham81126/EzPark)

---

## ✨ Features

### 🚘 Driver Features

- **Live Map Discovery** – Discover nearby parking spaces through an interactive map with real-time availability.
- **Instant Booking** – Reserve available parking slots in seconds and access complete owner details.
- **Turn-by-Turn Navigation** – Navigate directly to the booked parking location using Leaflet Routing Machine.
- **OTP-Secured Entry & Exit** – Secure parking access and vehicle handover through unique one-time passwords.
- **Transparent Pricing** – View a detailed payment breakdown, including base charges, grace periods, overtime fees, and fairness adjustments.
- **Real-Time GPS Tracking** – Share live location with the parking owner throughout an active booking.
- **Ratings & Reviews** – Rate parking experiences based on punctuality, behavior, and reliability.

### 🅿️ Parking Owner Features

- **List Parking Spaces** – Register driveways, garages, and private parking lots to generate additional income.
- **Booking Dashboard** – Manage incoming reservations, driver arrivals, active bookings, and earnings.
- **Live Driver Tracking** – Monitor the real-time location of drivers with confirmed bookings.
- **OTP-Verified Access** – Ensure secure parking entry through booking-specific OTP verification.
- **Flexible Availability Management** – Open or close parking slots whenever needed, with instant availability updates.
- **Automated Billing** – Calculate overtime charges, grace periods, and fairness adjustments automatically.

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
│   │   ├── RouteMap.jsx
│   │   ├── SlotCard.jsx
│   │   └── ...
│   │
│   ├── pages/
│   │   ├── LandingPage.jsx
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

Additional booking transitions:

- **CONFIRMED → CANCELLED** – Booking cancelled before activation.
- **CONFIRMED → EXPIRED** – Booking expires after the allowed confirmation period.

Every booking transition is validated, timestamped, persisted, and recorded in the system event log.

---

## 💰 Pricing & Billing

EzPark provides transparent parking charges through an automated pricing and billing system.

Key pricing components include:

- Base parking charges.
- A 5-minute overstay grace period.
- Dynamic overtime charges.
- Fairness adjustments for delays caused by parking owners.
- Automated final payment calculations.

Drivers can review the payment breakdown before confirming their bookings.

---

## 🔐 OTP-Based Verification

Security is an important part of the EzPark booking process.

The OTP verification system supports:

1. Unique OTP generation for confirmed bookings.
2. Verification of parking entry and vehicle handover.
3. Secure exit verification.
4. Booking state transitions based on successful verification.

This ensures that parking access and booking completion follow a controlled verification process.

---

## 🚀 Getting Started

### Prerequisites

Make sure you have the following installed:

- [Node.js](https://nodejs.org/)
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

Open the local URL displayed in your terminal, typically:

```text
http://localhost:5173
```

---

## 👤 Sample Accounts

The application automatically initializes the following demo accounts on first load.

| Role | Phone Number | Password |
|---|---|---|
| Driver | `9876500001` | `password123` |
| Parking Owner | `9876500002` | `password123` |

**Testing both roles simultaneously:**

1. Open EzPark in two separate browser windows or tabs.
2. Log in as a Driver in the first window.
3. Log in as a Parking Owner in the second window.
4. Test parking listings, bookings, OTP verification, and GPS tracking.
5. Observe synchronized application updates across both windows.

---

## 📜 Available Scripts

| Command | Description |
|---|---|
| `npm install` | Install project dependencies |
| `npm run dev` | Start the Vite development server |
| `npm run build` | Generate an optimized production build |
| `npm run preview` | Preview the production build locally |

---

## 🔮 Future Enhancements

- **Aadhaar-Based Identity Verification** – Integrate consent-based Aadhaar verification to validate driver and parking owner identities through authorized services.
- **Vehicle Number Verification** – Verify vehicle registration numbers to ensure that only authorized vehicles use reserved parking spaces.
- **RC Book Verification** – Allow users to submit their Registration Certificate (RC) details to validate vehicle ownership.
- **Government Portal Integration** – Integrate with authorized government platforms and APIs, such as VAHAN, for vehicle registration verification.
- **Digital KYC Verification** – Implement a secure Know Your Customer (KYC) process for drivers and parking owners.
- **Automated Document Verification** – Validate identity documents and vehicle registration certificates through authorized verification services.
- **Fraud Detection System** – Identify suspicious accounts, duplicate registrations, fake vehicle details, and unauthorized booking activities.
- **QR Code-Based Parking Access** – Introduce QR code scanning for additional parking entry and exit verification.
- **Secure Online Payments** – Integrate trusted payment gateways for seamless digital transactions.
- **Cloud-Based Database** – Migrate local data storage to a centralized database with secure backups.
- **Advanced GPS Tracking** – Improve real-time vehicle tracking and location accuracy.
- **AI-Based Dynamic Pricing** – Introduce intelligent pricing based on parking demand, location, and availability.
- **Platform Fee & Vehicle Insurance Fund** – Introduce a small platform fee on every successful parking transaction, allocating a predefined portion towards a vehicle insurance support fund to help eligible users access insurance benefits.
- **Vehicle Insurance Integration** – Partner with authorized insurance companies to provide affordable insurance plans, policy renewal reminders, and insurance management.
- **Insurance Verification System** – Verify vehicle insurance policies through authorized insurance providers.
- **Insurance Benefits Dashboard** – Allow users to view their insurance contributions, eligible benefits, policy details, and renewal dates.

---

<p align="center">
  <b>EzPark – Making Parking Smarter, Easier, and More Accessible.</b>
  <br/>
  Find a Spot. Book with Confidence. Park with Ease. 🚗
  <br/><br/>
  <a href="https://github.com/Gowtham81126/EzPark">GitHub Repository</a>
</p>

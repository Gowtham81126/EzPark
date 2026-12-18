import { useNavigate } from 'react-router-dom'

function LandingPage() {
  const navigate = useNavigate()

  const driverFeatures = [
    {
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
        </svg>
      ),
      title: 'Live Map Discovery',
      description: 'Browse real peer-listed parking slots near you on an interactive map — updated in real time.',
    },
    {
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
      title: 'Instant Booking',
      description: 'Reserve a slot in seconds and receive a confirmed booking with all owner details.',
    },
    {
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
      ),
      title: 'Turn-by-Turn Navigation',
      description: 'Get routed directly to your booked spot — no guessing, no circling.',
    },
    {
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
      title: 'Real-Time Availability',
      description: 'See only open slots — availability updates the moment an owner changes it.',
    },
    {
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
        </svg>
      ),
      title: 'Transparent Pricing',
      description: 'Full payment breakdown before you confirm — parking and EV charging itemized, no hidden fees, ever.',
    },
    {
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
        </svg>
      ),
      title: 'Rate Your Experience',
      description: 'Leave a review after every booking to help the community find the best spots.',
    },
  ]

  const ownerBenefits = [
    {
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
      title: 'Earn from Your Idle Space',
      description: "Your driveway, garage, or private lot sits empty most of the day. List it on EzPark and convert that dead space into a steady stream of passive income — on your schedule.",
    },
    {
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
      ),
      title: 'Full Scheduling Control',
      description: 'Set your own availability windows. Block dates, adjust hours, and manage bookings from your dashboard. You decide when your slot is open — EzPark handles the rest.',
    },
    {
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
        </svg>
      ),
      title: 'Live Booking Dashboard',
      description: 'Track incoming bookings, driver arrivals, overstay alerts, and earnings — all from a single owner dashboard built for clarity.',
    },
    {
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
      ),
      title: 'Verified Drivers Only',
      description: 'Every driver on EzPark is a registered, verified user. OTP-secured check-ins mean only the confirmed booking holder can access your space.',
    },
  ]

  const steps = [
    {
      number: '01',
      title: 'Sign up free',
      description: 'Create your account in under a minute — as a driver or a space owner.',
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
        </svg>
      ),
    },
    {
      number: '02',
      title: 'Find or list a spot',
      description: 'Drivers browse the map; owners publish their space with a few taps.',
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
      ),
    },
    {
      number: '03',
      title: 'Book, verify & go',
      description: "Confirm your booking, verify with OTP at the spot, and you're done.",
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
        </svg>
      ),
    },
  ]

  const otpPoints = [
    {
      label: 'OTP-verified system',
      detail: 'A unique one-time password is generated for every confirmed booking. The driver presents it on arrival — the slot is handed over only after the code matches, eliminating unauthorized access entirely.',
    },
    {
      label: 'User-verified identities',
      detail: 'Every driver and owner on EzPark registers with a verified phone number, Aadhaar number, vehicle number, and RC book. There are no anonymous users — every person and every vehicle on the platform is accountable, traceable, and real.',
    },
    {
      label: 'Time-locked slot access',
      detail: 'Bookings are enforced to the minute. Access is only valid within the confirmed window; early arrivals are held and overstays are automatically flagged and penalized — protecting owners around the clock.',
    },
    {
      label: 'Full audit trail',
      detail: 'Every booking, check-in, payment, and status change is logged in an immutable record. Both parties can review the complete history of any transaction, giving full accountability from start to finish.',
    },
  ]

  return (
    <div className="min-h-screen bg-white text-slate-900 antialiased">
      {/* ── Navbar ── */}
      <header className="absolute top-0 left-0 right-0 z-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <img src="/images/logo.svg" alt="EzPark" className="h-9 w-auto drop-shadow-sm" />
            <span className="text-xl font-bold text-white tracking-tight drop-shadow-sm">EzPark</span>
          </div>
          <nav className="flex items-center gap-1 sm:gap-2">
            <button
              onClick={() => navigate('/about')}
              className="hidden sm:inline-flex text-sm font-medium text-white/90 hover:text-white hover:bg-white/10 transition-colors px-3 py-2 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
            >
              About
            </button>
            <button
              onClick={() => navigate('/contact')}
              className="hidden sm:inline-flex text-sm font-medium text-white/90 hover:text-white hover:bg-white/10 transition-colors px-3 py-2 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
            >
              Contact
            </button>
            <button
              onClick={() => navigate('/login')}
              className="text-sm font-medium text-white/95 hover:text-white hover:bg-white/10 transition-colors px-3.5 py-2 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
            >
              Login
            </button>
            <button
              onClick={() => navigate('/signup')}
              className="text-sm font-semibold bg-white text-blue-700 hover:bg-blue-50 transition-all px-4 sm:px-5 py-2 rounded-full shadow-md hover:shadow-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              Sign Up
            </button>
          </nav>
        </div>
      </header>

      {/* ── Hero ── */}
      <section
        className="relative min-h-screen flex items-center bg-cover bg-center bg-no-repeat overflow-hidden pt-24 pb-20"
        style={{ backgroundImage: "url('/images/bg.png')" }}
      >
        <div className="absolute inset-0 bg-gradient-to-br from-slate-950/85 via-blue-950/80 to-blue-900/75" />
        <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 w-full">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            {/* Hero Copy */}
            <div className="lg:col-span-7 text-center lg:text-left">
              <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-md text-blue-100 text-xs sm:text-sm font-medium px-3.5 py-1.5 rounded-full mb-6 border border-white/20 shadow-sm">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                Peer-to-peer system
              </div>

              <h1 className="text-4xl sm:text-5xl xl:text-6xl font-extrabold text-white tracking-tight leading-[1.1] mb-6 drop-shadow-sm">
                Park smarter,{' '}
                <span className="block text-transparent bg-clip-text bg-gradient-to-r from-blue-300 via-sky-200 to-emerald-300">
                  earn effortlessly.
                </span>
              </h1>

              <p className="text-base sm:text-lg text-slate-200 mb-8 leading-relaxed max-w-2xl mx-auto lg:mx-0">
                EzPark connects drivers directly with private space owners — skip the packed public lots, book a verified spot near you, and navigate there in one tap. Choose regular parking or{' '}
                <span className="text-emerald-300 font-semibold">Parking + EV Charging</span>.
              </p>

              <div className="flex flex-col sm:flex-row items-center lg:items-start justify-center lg:justify-start gap-3.5 mb-10">
                <button
                  onClick={() => navigate('/signup')}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 bg-blue-600 hover:bg-blue-500 text-white text-base font-semibold rounded-xl shadow-lg shadow-blue-900/40 transition-all hover:-translate-y-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
                >
                  Get Started — It's Free
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
                  </svg>
                </button>
                <button
                  onClick={() => navigate('/login')}
                  className="w-full sm:w-auto px-7 py-3.5 bg-white/10 backdrop-blur-md hover:bg-white/20 text-white text-base font-semibold rounded-xl border border-white/25 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
                >
                  Login to Your Account
                </button>
              </div>

              {/* Trust Badges */}
              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-x-6 gap-y-2 text-xs sm:text-sm text-slate-300">
                <span className="inline-flex items-center gap-1.5">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                  OTP-Verified Entry
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                  EV Charging Ready
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                  Upfront Pricing
                </span>
              </div>
            </div>

            {/* Hero Illustration (Inline SVG SaaS Preview) */}
            <div className="lg:col-span-5 hidden sm:block">
              <div className="relative mx-auto max-w-md lg:max-w-none">
                <div className="absolute -inset-4 bg-gradient-to-tr from-blue-500/20 to-emerald-400/20 rounded-3xl blur-2xl" />
                <div className="relative bg-slate-900/75 backdrop-blur-xl border border-white/15 rounded-3xl p-5 shadow-2xl">
                  <svg viewBox="0 0 420 340" className="w-full h-auto" role="img" aria-label="EzPark live parking map and OTP booking preview">
                    <defs>
                      <linearGradient id="mapBg" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stopColor="#0f172a" />
                        <stop offset="100%" stopColor="#1e293b" />
                      </linearGradient>
                      <linearGradient id="routeGrad" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stopColor="#38bdf8" />
                        <stop offset="100%" stopColor="#34d399" />
                      </linearGradient>
                    </defs>

                    {/* Map Canvas */}
                    <rect x="0" y="0" width="420" height="210" rx="16" fill="url(#mapBg)" stroke="#334155" strokeWidth="1" />
                    {/* Map Streets */}
                    <path d="M0 55 H420 M0 115 H420 M0 170 H420 M75 0 V210 M185 0 V210 M310 0 V210" stroke="#1e293b" strokeWidth="10" />
                    <path d="M0 55 H420 M0 115 H420 M0 170 H420 M75 0 V210 M185 0 V210 M310 0 V210" stroke="#334155" strokeWidth="1.5" strokeDasharray="4 4" />
                    {/* City Blocks */}
                    <rect x="92" y="18" width="75" height="24" rx="6" fill="#1e293b" />
                    <rect x="204" y="68" width="88" height="34" rx="6" fill="#1e293b" />
                    <rect x="92" y="128" width="75" height="28" rx="6" fill="#1e293b" />
                    <rect x="326" y="18" width="76" height="84" rx="6" fill="#1e293b" />

                    {/* Route Path */}
                    <path d="M75 170 L75 115 L185 115 L185 55 L268 55" fill="none" stroke="url(#routeGrad)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />

                    {/* Driver Origin Dot */}
                    <circle cx="75" cy="170" r="11" fill="#3b82f6" fillOpacity="0.28" />
                    <circle cx="75" cy="170" r="6" fill="#3b82f6" stroke="#ffffff" strokeWidth="2" />

                    {/* Regular Slot Pin */}
                    <g transform="translate(154, 128)">
                      <rect x="0" y="0" width="54" height="24" rx="12" fill="#2563eb" stroke="#93c5fd" strokeWidth="1" />
                      <text x="27" y="16" textAnchor="middle" fill="#ffffff" fontSize="11" fontWeight="700" fontFamily="sans-serif">₹30/hr</text>
                    </g>

                    {/* Active EV Selected Pin */}
                    <g transform="translate(230, 26)">
                      <rect x="0" y="0" width="82" height="28" rx="14" fill="#10b981" stroke="#a7f3d0" strokeWidth="1.5" />
                      <path d="M16 7 L11 15 H16 L14 21 L21 13 H16 Z" fill="#ffffff" />
                      <text x="50" y="18" textAnchor="middle" fill="#ffffff" fontSize="11" fontWeight="700" fontFamily="sans-serif">EV · ₹60</text>
                    </g>

                    {/* Floating Status Chip */}
                    <g transform="translate(14, 14)">
                      <rect x="0" y="0" width="128" height="26" rx="13" fill="#0f172a" fillOpacity="0.88" stroke="#334155" strokeWidth="1" />
                      <circle cx="15" cy="13" r="4" fill="#34d399" />
                      <text x="26" y="17" fill="#e2e8f0" fontSize="10.5" fontWeight="600" fontFamily="sans-serif">0.4 km · 2 min away</text>
                    </g>

                    {/* Bottom Booking Summary Card */}
                    <rect x="0" y="224" width="420" height="116" rx="16" fill="#ffffff" />
                    <rect x="16" y="240" width="44" height="44" rx="12" fill="#ecfdf5" />
                    <path d="M40 250 L32 263 H39 L37 274 L47 260 H40 Z" fill="#059669" />
                    <text x="72" y="257" fill="#0f172a" fontSize="14" fontWeight="700" fontFamily="sans-serif">GreenPark EV Driveway</text>
                    <text x="72" y="275" fill="#64748b" fontSize="11.5" fontFamily="sans-serif">7.4 kW Type 2 Charger · 2 slots open</text>

                    {/* OTP Pill */}
                    <rect x="308" y="242" width="96" height="36" rx="10" fill="#eff6ff" stroke="#bfdbfe" strokeWidth="1" />
                    <text x="356" y="256" textAnchor="middle" fill="#2563eb" fontSize="9.5" fontWeight="700" fontFamily="sans-serif">ENTRY OTP</text>
                    <text x="356" y="271" textAnchor="middle" fill="#1e3a8a" fontSize="13" fontWeight="800" letterSpacing="2" fontFamily="monospace">4829</text>

                    {/* Footer row inside preview card */}
                    <line x1="16" y1="298" x2="404" y2="298" stroke="#f1f5f9" strokeWidth="1" />
                    <circle cx="24" cy="318" r="4" fill="#10b981" />
                    <text x="35" y="322" fill="#475569" fontSize="11" fontWeight="600" fontFamily="sans-serif">Verified Owner · Upfront Breakdown</text>
                    <rect x="312" y="306" width="92" height="24" rx="8" fill="#2563eb" />
                    <text x="358" y="322" textAnchor="middle" fill="#ffffff" fontSize="11" fontWeight="700" fontFamily="sans-serif">Navigate</text>
                  </svg>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Scroll Indicator */}
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 text-white/60 flex flex-col items-center gap-1 animate-bounce">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </section>

      {/* ── Driver Features ── */}
      <section
        className="relative py-20 sm:py-24 bg-cover bg-center bg-no-repeat border-b border-blue-100/80 overflow-hidden"
        style={{ backgroundImage: "url('/images/bg.png')" }}
      >
        <div className="absolute inset-0 bg-gradient-to-br from-blue-950/10 via-sky-900/5 to-indigo-950/15 pointer-events-none" />
        <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-14">
            <span className="inline-block text-xs font-semibold text-blue-700 bg-white/90 border border-blue-200/80 px-3 py-1 rounded-full uppercase tracking-widest shadow-sm">
              For Drivers
            </span>
            <h2 className="mt-3 text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">
              Everything you need to park with ease
            </h2>
            <p className="mt-3 text-slate-800 font-medium text-base sm:text-lg max-w-xl mx-auto">
              From discovery to directions — EzPark handles every step of your parking journey.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {driverFeatures.map((f) => (
              <div
                key={f.title}
                className="group bg-white/95 backdrop-blur-sm rounded-2xl p-6 sm:p-7 shadow-sm border border-blue-100/90 hover:shadow-lg hover:border-blue-300 hover:-translate-y-1 transition-all duration-200"
              >
                <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-blue-600 to-blue-700 text-white shadow-sm flex items-center justify-center mb-5 group-hover:scale-105 transition-transform">
                  {f.icon}
                </div>
                <h3 className="text-lg font-semibold text-slate-900 mb-2">{f.title}</h3>
                <p className="text-slate-600 text-sm leading-relaxed">{f.description}</p>
              </div>
            ))}
          </div>
          <div className="mt-12 text-center">
            <button
              onClick={() => navigate('/signup')}
              className="inline-flex items-center gap-2 px-7 py-3.5 bg-blue-600 hover:bg-blue-700 text-white text-sm sm:text-base font-semibold rounded-xl shadow-md hover:shadow-lg transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              Find Parking
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M17 8l4 4m0 0l-4 4m4-4H3" />
              </svg>
            </button>
          </div>
        </div>
      </section>

      {/* ── Parking Categories ── */}
      <section className="relative py-20 bg-gradient-to-br from-slate-900 via-slate-900 to-blue-950 overflow-hidden">
        <div className="absolute inset-0 opacity-10 pointer-events-none">
          <svg width="100%" height="100%">
            <defs>
              <pattern id="cat-grid" width="36" height="36" patternUnits="userSpaceOnUse">
                <path d="M 36 0 L 0 0 0 36" fill="none" stroke="white" strokeWidth="1" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#cat-grid)" />
          </svg>
        </div>
        <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-12">
            <span className="inline-block text-xs font-semibold text-blue-200 bg-white/10 border border-white/15 px-3 py-1 rounded-full uppercase tracking-widest">
              Parking Categories
            </span>
            <h2 className="mt-3 text-3xl sm:text-4xl font-bold text-white tracking-tight">
              Choose how you want to park
            </h2>
            <p className="mt-3 text-slate-300 text-base sm:text-lg max-w-xl mx-auto">
              Every listing is clearly marked, so you always know exactly what you're booking.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto">
            <div className="rounded-2xl border border-blue-400/30 bg-white/10 backdrop-blur-md p-7 shadow-lg hover:bg-white/15 transition-all">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-sm">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M8 17h8M8 17a2 2 0 01-2-2V7a2 2 0 012-2h5a4 4 0 010 8H8v4z" />
                    </svg>
                  </div>
                  <h3 className="text-xl font-bold text-white">Regular Parking</h3>
                </div>
                <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-blue-500/25 text-blue-200 border border-blue-400/30">
                  Hourly
                </span>
              </div>
              <p className="text-sm text-slate-200 leading-relaxed">
                Standard parking spaces of all kinds — driveways, garages, and private lots — bookable by the hour with upfront pricing.
              </p>
            </div>

            <div className="rounded-2xl border border-emerald-400/30 bg-white/10 backdrop-blur-md p-7 shadow-lg hover:bg-white/15 transition-all">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-sm">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
                    </svg>
                  </div>
                  <h3 className="text-xl font-bold text-white">Parking + EV Charging</h3>
                </div>
                <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-500/25 text-emerald-200 border border-emerald-400/30">
                  Up to 22 kW
                </span>
              </div>
              <p className="text-sm text-slate-200 leading-relaxed">
                EV-ready spaces with charging billed by the hour — choose from 15A/16A sockets up to 22 kW AC chargers, with a transparent parking + charging rate set by the owner.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── Owner Advantages ── */}
      <section
        className="relative py-20 sm:py-24 bg-cover bg-center bg-no-repeat overflow-hidden"
        style={{ backgroundImage: "url('/images/bg.png')" }}
      >
        <div className="absolute inset-0 bg-gradient-to-br from-blue-950/10 via-sky-900/5 to-indigo-950/15 pointer-events-none" />
        <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-14">
            <span className="inline-block text-xs font-semibold text-blue-700 bg-white/95 border border-blue-200/80 px-3 py-1 rounded-full uppercase tracking-widest shadow-sm">
              For Space Owners
            </span>
            <h2 className="mt-3 text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">
              Turn your empty space into income
            </h2>
            <p className="mt-3 text-slate-800 font-medium text-base sm:text-lg max-w-2xl mx-auto">
              Whether you own a driveway, a garage bay, an EV-ready spot, or a private lot, EzPark gives you the tools to list it, manage bookings, and earn — entirely on your terms.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {ownerBenefits.map((b) => (
              <div
                key={b.title}
                className="flex gap-5 p-6 sm:p-7 rounded-2xl border border-blue-100/90 shadow-sm hover:shadow-lg hover:border-blue-300 hover:-translate-y-0.5 transition-all bg-white/95 backdrop-blur-sm"
              >
                <div className="flex-shrink-0 w-12 h-12 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center shadow-sm">
                  {b.icon}
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900 mb-1.5">{b.title}</h3>
                  <p className="text-slate-600 text-sm leading-relaxed">{b.description}</p>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-12 text-center">
            <button
              onClick={() => navigate('/signup')}
              className="inline-flex items-center gap-2 px-7 py-3.5 bg-blue-600 hover:bg-blue-700 text-white text-sm sm:text-base font-semibold rounded-xl shadow-md hover:shadow-lg transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              List Your Space
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M17 8l4 4m0 0l-4 4m4-4H3" />
              </svg>
            </button>
          </div>
        </div>
      </section>

      {/* ── OTP Security ── */}
      <section className="py-20 sm:py-24 bg-gradient-to-br from-slate-900 via-blue-950 to-blue-900 relative overflow-hidden">
        <div className="absolute inset-0 opacity-10 pointer-events-none">
          <svg width="100%" height="100%">
            <defs>
              <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                <path d="M 40 0 L 0 0 0 40" fill="none" stroke="white" strokeWidth="1" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#grid)" />
          </svg>
        </div>
        <div className="relative max-w-6xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col lg:flex-row items-center gap-12 lg:gap-16">
            {/* Left text */}
            <div className="lg:w-1/2">
              <span className="inline-block text-xs font-semibold text-blue-200 bg-white/10 border border-white/15 px-3 py-1 rounded-full uppercase tracking-widest">
                Security
              </span>
              <h2 className="mt-3 text-3xl sm:text-4xl font-bold text-white leading-tight mb-5 tracking-tight">
                OTP-secured handoffs — unlike any traditional parking system
              </h2>
              <p className="text-blue-100 text-base sm:text-lg leading-relaxed mb-5">
                Traditional parking relies on anonymous tickets and unmanned barriers — anyone with a token can enter. EzPark replaces that with a one-time password (OTP) system that ties every booking to a specific, verified person.
              </p>
              <p className="text-blue-200/90 text-sm sm:text-base leading-relaxed">
                The OTP is generated the moment a booking is confirmed and expires at the end of the booked slot. No code, no access — it's that simple.
              </p>
            </div>
            {/* Right cards */}
            <div className="lg:w-1/2 grid grid-cols-1 sm:grid-cols-2 gap-4 w-full">
              {otpPoints.map((p) => (
                <div key={p.label} className="bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-5 hover:bg-white/15 transition-colors">
                  <div className="flex items-center gap-2.5 mb-2.5">
                    <div className="w-6 h-6 rounded-full bg-emerald-500 flex items-center justify-center flex-shrink-0">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                    </div>
                    <h4 className="text-white font-semibold text-sm">{p.label}</h4>
                  </div>
                  <p className="text-blue-100/85 text-xs sm:text-sm leading-relaxed">{p.detail}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Platform fee & insurance fund */}
          <div className="mt-10 bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-6 sm:p-7 flex flex-col sm:flex-row items-start sm:items-center gap-5">
            <div className="flex-shrink-0 w-12 h-12 rounded-xl bg-emerald-500 text-white flex items-center justify-center shadow-sm">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
            </div>
            <div>
              <h3 className="text-white font-bold text-lg mb-1.5">Vehicle Insurance Support Fund</h3>
              <p className="text-blue-100/85 text-sm leading-relaxed max-w-3xl">
                A small, transparent platform fee is applied to every successful parking transaction. A predefined portion of each fee is allocated to a dedicated Vehicle Insurance Support Fund — and through partnerships with authorized insurance providers, eligible drivers gain access to vehicle insurance benefits. Every booking on EzPark contributes to a safer, more protected community.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── How it works ── */}
      <section
        className="relative py-20 sm:py-24 bg-cover bg-center bg-no-repeat overflow-hidden"
        style={{ backgroundImage: "url('/images/bg.png')" }}
      >
        <div className="absolute inset-0 bg-gradient-to-br from-blue-950/10 via-sky-900/5 to-indigo-950/15 pointer-events-none" />
        <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-14">
            <span className="inline-block text-xs font-semibold text-blue-700 bg-white/90 border border-blue-200/80 px-3 py-1 rounded-full uppercase tracking-widest shadow-sm">
              How it works
            </span>
            <h2 className="mt-3 text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">
              Parked in three easy steps
            </h2>
          </div>
          <div className="relative grid grid-cols-1 md:grid-cols-3 gap-8">
            {steps.map((step, i) => (
              <div
                key={step.number}
                className="relative bg-white/95 backdrop-blur-sm rounded-2xl border border-blue-100/90 p-7 shadow-sm hover:shadow-lg hover:border-blue-300 transition-all flex flex-col items-center text-center"
              >
                <div className="flex items-center justify-between w-full mb-5">
                  <span className="text-xs font-bold text-blue-700 bg-blue-50 border border-blue-200/80 px-2.5 py-1 rounded-full">
                    Step {step.number}
                  </span>
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-blue-700 text-white flex items-center justify-center shadow-sm">
                    {step.icon}
                  </div>
                </div>
                <h3 className="text-lg font-bold text-slate-900 mb-2">{step.title}</h3>
                <p className="text-slate-600 text-sm leading-relaxed">{step.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA Banner ── */}
      <section className="py-20 bg-gradient-to-r from-blue-700 via-blue-600 to-indigo-700">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 text-center">
          <h2 className="text-3xl sm:text-4xl font-bold text-white tracking-tight mb-4">
            Ready to find your spot?
          </h2>
          <p className="text-blue-100 text-base sm:text-lg mb-9">
            Join EzPark to save time and money.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5">
            <button
              onClick={() => navigate('/signup')}
              className="w-full sm:w-auto px-7 py-3.5 bg-white text-blue-700 hover:bg-blue-50 text-base font-semibold rounded-xl shadow-md transition-all hover:-translate-y-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              Create a Free Account
            </button>
            <button
              onClick={() => navigate('/login')}
              className="w-full sm:w-auto px-7 py-3.5 bg-white/10 hover:bg-white/20 text-white text-base font-semibold rounded-xl border border-white/30 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
            >
              Already have an account?
            </button>
          </div>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="bg-slate-950 py-10 border-t border-slate-800">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <img src="/images/logo.svg" alt="EzPark" className="h-7 w-auto" />
            <span className="text-base font-bold text-white tracking-tight">EzPark</span>
          </div>
          <div className="flex items-center gap-6 text-sm text-slate-400">
            <button onClick={() => navigate('/about')} className="hover:text-white transition-colors">
              About
            </button>
            <button onClick={() => navigate('/contact')} className="hover:text-white transition-colors">
              Contact
            </button>
            <button onClick={() => navigate('/login')} className="hover:text-white transition-colors">
              Login
            </button>
            <button onClick={() => navigate('/signup')} className="hover:text-white transition-colors">
              Sign Up
            </button>
          </div>
          <p className="text-slate-500 text-sm">© 2026 EzPark</p>
        </div>
      </footer>
    </div>
  )
}

export default LandingPage

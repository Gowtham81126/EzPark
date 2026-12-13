// localStorage-based user and parking slot database for ParkEasy
// All data is stored in browser localStorage for fast, offline-first operation

import { PARKING_CATEGORIES } from './parkingCategories.js'

const STORAGE_KEYS = {
  USERS: 'parkeasy_users',
  PARKING_SLOTS: 'parkeasy_parking_slots',
  BOOKINGS: 'parkeasy_bookings',
}

// Sample profiles for quick login on the login page
export const SAMPLE_PROFILES = [
  {
    label: 'Gowtham',
    phoneNumber: '9876500001',
    password: 'password123',
    user: {
      name: 'Gowtham',
      gender: 'male',
      phoneNumber: '9876500001',
      password: 'password123',
      dateOfBirth: '1995-05-15',
      role: 'driver'
    }
  },
  {
    label: 'Samuel',
    phoneNumber: '9876500002',
    password: 'password123',
    user: {
      name: 'Samuel',
      gender: 'male',
      phoneNumber: '9876500002',
      password: 'password123',
      dateOfBirth: '1992-11-08',
      role: 'owner'
    }
  },
  {
    label: 'Ajay',
    phoneNumber: '9876500003',
    password: 'password123',
    user: {
      name: 'Ajay',
      gender: 'male',
      phoneNumber: '9876500003',
      password: 'password123',
      dateOfBirth: '1996-02-14',
      role: 'owner'
    }
  },
  {
    label: 'Dan',
    phoneNumber: '9876500004',
    password: 'password123',
    user: {
      name: 'Dan',
      gender: 'female',
      phoneNumber: '9876500004',
      password: 'password123',
      dateOfBirth: '1994-09-21',
      role: 'owner'
    }
  },
  {
    label: 'David',
    phoneNumber: '9876500005',
    password: 'password123',
    user: {
      name: 'David',
      gender: 'male',
      phoneNumber: '9876500005',
      password: 'password123',
      dateOfBirth: '1991-04-03',
      role: 'owner'
    }
  }
]

const SAMPLE_PARKING_SLOTS = [
  {
    id: 'seed-samuel-chennai-t-nagar',
    ownerPhone: '9876500002',
    slot: {
      name: 'T Nagar Parking',
      address: 'Usman Road, T Nagar, Chennai',
      price: 25,
      distance: 0,
      isAvailable: true,
      ownerRating: 0,
      type: 'open',
      parkingCategory: PARKING_CATEGORIES.REGULAR,
      photos: [
        '/images/parking/parking-1.jpg',
        '/images/parking/parking-2.jpg',
        '/images/parking/parking-3.jpg',
      ],
      totalSlots: 4,
      availableSlots: 4,
      availability: {
        type: '24/7',
        label: '24/7'
      },
      coordinates: {
        lat: 13.0409,
        lng: 80.2337
      }
    }
  },
  {
    id: 'seed-david-chennai-egmore',
    ownerPhone: '9876500005',
    slot: {
      name: 'Egmore Parking',
      address: 'Esplanade Metro Station Area, Egmore, Chennai',
      price: 40,
      distance: 0,
      isAvailable: true,
      ownerRating: 0,
      type: 'open',
      parkingCategory: PARKING_CATEGORIES.REGULAR,
      photos: [
        '/images/parking/parking-4.jpg',
        '/images/parking/parking-5.jpg',
        '/images/parking/parking-6.jpg',
      ],
      totalSlots: 3,
      availableSlots: 3,
      availability: {
        type: 'custom',
        from: { hour: 7, minute: 0, period: 'AM' },
        to: { hour: 10, minute: 0, period: 'PM' },
        display: '7 AM – 10 PM',
        startTime: '07:00',
        endTime: '22:00'
      },
      coordinates: {
        lat: 13.0758,
        lng: 80.2528
      }
    }
  },
  {
    id: 'seed-ajay-chennai-anna-nagar',
    ownerPhone: '9876500003',
    slot: {
      name: 'Anna Nagar EV Parking',
      address: 'Anna Nagar 2nd Avenue, Chennai',
      price: 25,
      distance: 0,
      isAvailable: true,
      ownerRating: 0,
      type: 'open',
      parkingCategory: PARKING_CATEGORIES.EV_CHARGING,
      evCharging: { chargerType: 'wallbox_3_3kw', kW: 3.3, hourlyRate: 30 },
      photos: [
        '/images/parking/parking-7.jpg',
        '/images/parking/parking-8.jpg',
        '/images/parking/parking-9.jpg',
      ],
      totalSlots: 2,
      availableSlots: 2,
      availability: {
        type: '24/7',
        label: '24/7'
      },
      coordinates: {
        lat: 13.085,
        lng: 80.209
      }
    }
  },
  {
    id: 'seed-dan-chennai-velachery',
    ownerPhone: '9876500004',
    slot: {
      name: 'Velachery EV Parking',
      address: 'Velachery Main Road, Chennai',
      price: 40,
      distance: 0,
      isAvailable: true,
      ownerRating: 0,
      type: 'open',
      parkingCategory: PARKING_CATEGORIES.EV_CHARGING,
      evCharging: { chargerType: 'ac_7_4kw', kW: 7.4, hourlyRate: 70 },
      photos: [
        '/images/parking/parking-10.jpg',
        '/images/parking/parking-11.jpg',
        '/images/parking/parking-12.jpg',
      ],
      totalSlots: 2,
      availableSlots: 2,
      availability: {
        type: 'custom',
        from: { hour: 8, minute: 0, period: 'AM' },
        to: { hour: 11, minute: 0, period: 'PM' },
        display: '8 AM – 11 PM',
        startTime: '08:00',
        endTime: '23:00'
      },
      coordinates: {
        lat: 12.9784,
        lng: 80.22
      }
    }
  }
]

// Helper function to get data from localStorage
const getFromStorage = (key) => {
  try {
    const data = localStorage.getItem(key)
    return data ? JSON.parse(data) : []
  } catch (error) {
    console.error(`Error reading ${key} from localStorage:`, error)
    return []
  }
}

// Helper function to save data to localStorage
const saveToStorage = (key, data) => {
  try {
    localStorage.setItem(key, JSON.stringify(data))
    return { success: true }
  } catch (error) {
    console.error(`Error saving ${key} to localStorage:`, error)
    return { success: false, error: 'Failed to save data' }
  }
}

export const userDatabase = {
  // ── User Operations ──────────────────────────────────────────────

  // Get all users from localStorage
  getUsers: async () => {
    return getFromStorage(STORAGE_KEYS.USERS)
  },

  // Check if phone number is already registered
  isPhoneUnique: async (phoneNumber) => {
    try {
      const users = getFromStorage(STORAGE_KEYS.USERS)
      return !users.some(user => user.phoneNumber === phoneNumber)
    } catch (error) {
      console.error('Error checking phone uniqueness:', error)
      return false
    }
  },

  // Add a new user
  addUser: async (userData) => {
    try {
      const users = getFromStorage(STORAGE_KEYS.USERS)

      // Check phone number uniqueness
      if (users.some(user => user.phoneNumber === userData.phoneNumber)) {
        return { success: false, error: 'Phone number already registered' }
      }

      // Create user object with ID and timestamp
      const newUser = {
        id: `u_${Date.now()}`,
        ...userData,
        createdAt: new Date().toISOString()
      }

      users.push(newUser)
      const saveResult = saveToStorage(STORAGE_KEYS.USERS, users)

      if (saveResult.success) {
        return { success: true, user: newUser }
      } else {
        return saveResult
      }
    } catch (error) {
      console.error('Error adding user:', error)
      return { success: false, error: 'Failed to add user' }
    }
  },

  // Validate login credentials
  validateLogin: async (phoneNumber, password) => {
    try {
      const users = getFromStorage(STORAGE_KEYS.USERS)
      const user = users.find(
        u => u.phoneNumber === phoneNumber && u.password === password
      )

      if (user) {
        return { success: true, user }
      } else {
        return { 
          success: false, 
          error: 'Invalid credentials. Please check your phone number and password, or sign up if you haven\'t already.' 
        }
      }
    } catch (error) {
      console.error('Error validating login:', error)
      return { 
        success: false, 
        error: 'Failed to validate credentials' 
      }
    }
  },

  // Get user by ID
  getUserById: async (userId) => {
    try {
      const users = getFromStorage(STORAGE_KEYS.USERS)
      const user = users.find(u => u.id === userId)
      return user || null
    } catch (error) {
      console.error('Error fetching user by ID:', error)
      return null
    }
  },

  // Update user fields by ID
  updateUser: async (userId, fields) => {
    try {
      const users = getFromStorage(STORAGE_KEYS.USERS)
      const idx = users.findIndex(u => u.id === userId)
      if (idx === -1) return { success: false, error: 'User not found' }
      users[idx] = { ...users[idx], ...fields }
      const result = saveToStorage(STORAGE_KEYS.USERS, users)
      if (result.success) return { success: true, user: users[idx] }
      return result
    } catch (error) {
      console.error('Error updating user:', error)
      return { success: false, error: 'Failed to update user' }
    }
  },

  // Clear all users (for testing purposes)
  clearAllUsers: async () => {
    return saveToStorage(STORAGE_KEYS.USERS, [])
  },

  // Seed sample profiles if they don't already exist
  ensureSampleUsers: async () => {
    try {
      const users = getFromStorage(STORAGE_KEYS.USERS)
      for (const profile of SAMPLE_PROFILES) {
        const exists = users.some(u => u.phoneNumber === profile.phoneNumber)
        if (!exists) {
          users.push({
            id: `u_${profile.phoneNumber}`,
            ...profile.user,
            createdAt: new Date().toISOString()
          })
        }
      }
      saveToStorage(STORAGE_KEYS.USERS, users)
      return { success: true }
    } catch (error) {
      console.error('Error seeding sample users:', error)
      return { success: false, error: 'Failed to seed sample users' }
    }
  },

  // Seed demo parking slots for sample owners if they don't already exist
  ensureSampleParkingSlots: async () => {
    try {
      const users = getFromStorage(STORAGE_KEYS.USERS)
      const slots = getFromStorage(STORAGE_KEYS.PARKING_SLOTS)
      let changed = false

      for (const sample of SAMPLE_PARKING_SLOTS) {
        const existingIndex = slots.findIndex(slot => slot.id === sample.id)
        if (existingIndex !== -1) {
          const sampleEvCharging = sample.slot.evCharging ?? null
          const existingEvCharging = slots[existingIndex].evCharging ?? null
          const evChargingChanged = JSON.stringify(existingEvCharging) !== JSON.stringify(sampleEvCharging)
          const priceChanged = slots[existingIndex].price !== sample.slot.price
          const photosChanged = JSON.stringify(slots[existingIndex].photos ?? null) !== JSON.stringify(sample.slot.photos ?? null)
          if (slots[existingIndex].name !== sample.slot.name || evChargingChanged || priceChanged || photosChanged) {
            slots[existingIndex] = {
              ...slots[existingIndex],
              name: sample.slot.name,
              price: sample.slot.price,
              evCharging: sampleEvCharging,
              photos: sample.slot.photos ?? slots[existingIndex].photos
            }
            changed = true
          }
          continue
        }

        const owner = users.find(user => user.phoneNumber === sample.ownerPhone)
        if (!owner) continue

        slots.push({
          id: sample.id,
          ...sample.slot,
          ownerId: owner.id,
          createdAt: new Date().toISOString()
        })
        changed = true
      }

      if (changed) {
        const saveResult = saveToStorage(STORAGE_KEYS.PARKING_SLOTS, slots)
        if (!saveResult.success) return saveResult
      }

      return { success: true }
    } catch (error) {
      console.error('Error seeding sample parking slots:', error)
      return { success: false, error: 'Failed to seed sample parking slots' }
    }
  },

  // ── Parking Slot Operations ───────────────────────────────────────

  // Get all parking slots
  getParkingSlots: async () => {
    return getFromStorage(STORAGE_KEYS.PARKING_SLOTS)
  },

  // Get parking slots by owner ID
  getParkingSlotsByOwner: async (ownerId) => {
    try {
      const slots = getFromStorage(STORAGE_KEYS.PARKING_SLOTS)
      return slots.filter(slot => slot.ownerId === ownerId)
    } catch (error) {
      console.error('Error reading parking slots by owner:', error)
      return []
    }
  },

  // Add a new parking slot
  addParkingSlot: async (slotData) => {
    try {
      const slots = getFromStorage(STORAGE_KEYS.PARKING_SLOTS)

      // Create slot object with ID and timestamp
      const newSlot = {
        id: `slot-${Date.now()}`,
        ...slotData,
        createdAt: new Date().toISOString(),
        isAvailable: true,
        availableSlots: slotData.totalSlots
      }

      slots.push(newSlot)
      const saveResult = saveToStorage(STORAGE_KEYS.PARKING_SLOTS, slots)

      if (saveResult.success) {
        return { success: true, slot: newSlot }
      } else {
        return saveResult
      }
    } catch (error) {
      console.error('Error adding parking slot:', error)
      return { success: false, error: 'Failed to add parking slot' }
    }
  },

  // Delete a parking slot by ID
  deleteParkingSlot: async (slotId) => {
    try {
      const slots = getFromStorage(STORAGE_KEYS.PARKING_SLOTS)
      const filteredSlots = slots.filter(slot => slot.id !== slotId)
      return saveToStorage(STORAGE_KEYS.PARKING_SLOTS, filteredSlots)
    } catch (error) {
      console.error('Error deleting parking slot:', error)
      return { success: false, error: 'Failed to delete parking slot' }
    }
  },

  // Update parking slot availability
  updateParkingSlot: async (slotId, updateData) => {
    try {
      const slots = getFromStorage(STORAGE_KEYS.PARKING_SLOTS)
      const slotIndex = slots.findIndex(slot => slot.id === slotId)
      
      if (slotIndex === -1) {
        return { success: false, error: 'Slot not found' }
      }

      // Update the slot with new data
      const updatedSlot = { ...slots[slotIndex], ...updateData }
      slots[slotIndex] = updatedSlot

      const saveResult = saveToStorage(STORAGE_KEYS.PARKING_SLOTS, slots)

      if (saveResult.success) {
        return { success: true, slot: updatedSlot }
      } else {
        return saveResult
      }
    } catch (error) {
      console.error('Error updating parking slot:', error)
      return { success: false, error: 'Failed to update parking slot' }
    }
  },

  // Clear all parking slots (for testing purposes)
  clearAllParkingSlots: async () => {
    return saveToStorage(STORAGE_KEYS.PARKING_SLOTS, [])
  },

  // ── Bookings API ─────────────────────────────────────────────────────

  // Get all bookings
  getBookings: async () => {
    return getFromStorage(STORAGE_KEYS.BOOKINGS)
  },

  // Get bookings by driver ID
  getBookingsByDriver: async (driverId) => {
    try {
      const bookings = getFromStorage(STORAGE_KEYS.BOOKINGS)
      return bookings.filter(b => b.driverId === driverId)
    } catch (error) {
      console.error('Error fetching bookings by driver:', error)
      return []
    }
  },

  // Get bookings by owner ID
  getBookingsByOwner: async (ownerId) => {
    try {
      const bookings = getFromStorage(STORAGE_KEYS.BOOKINGS)
      return bookings.filter(b => b.ownerId === ownerId)
    } catch (error) {
      console.error('Error fetching bookings by owner:', error)
      return []
    }
  },

  // Get booking by ID
  getBooking: async (bookingId) => {
    try {
      const bookings = getFromStorage(STORAGE_KEYS.BOOKINGS)
      const booking = bookings.find(b => b.id === bookingId)
      return booking || null
    } catch (error) {
      console.error('Error fetching booking:', error)
      return null
    }
  },

  // Create a new booking
  createBooking: async (bookingData) => {
    try {
      const bookings = getFromStorage(STORAGE_KEYS.BOOKINGS)

      // Create booking object with ID and timestamp
      const newBooking = {
        id: `booking-${Date.now()}`,
        ...bookingData,
        createdAt: new Date().toISOString()
      }

      bookings.push(newBooking)
      const saveResult = saveToStorage(STORAGE_KEYS.BOOKINGS, bookings)

      if (saveResult.success) {
        return { success: true, booking: newBooking }
      } else {
        return saveResult
      }
    } catch (error) {
      console.error('Error creating booking:', error)
      return { success: false, error: 'Failed to create booking' }
    }
  },

  // Update a booking
  updateBooking: async (bookingId, updateData) => {
    try {
      const bookings = getFromStorage(STORAGE_KEYS.BOOKINGS)
      const bookingIndex = bookings.findIndex(b => b.id === bookingId)
      
      let updatedBooking
      if (bookingIndex === -1) {
        updatedBooking = { id: bookingId, ...updateData }
        bookings.push(updatedBooking)
      } else {
        updatedBooking = { ...bookings[bookingIndex], ...updateData }
        bookings[bookingIndex] = updatedBooking
      }

      const saveResult = saveToStorage(STORAGE_KEYS.BOOKINGS, bookings)

      if (saveResult.success) {
        return { success: true, booking: updatedBooking }
      } else {
        return saveResult
      }
    } catch (error) {
      console.error('Error updating booking:', error)
      return { success: false, error: 'Failed to update booking' }
    }
  },

  // Delete a booking
  deleteBooking: async (bookingId) => {
    try {
      const bookings = getFromStorage(STORAGE_KEYS.BOOKINGS)
      const filteredBookings = bookings.filter(b => b.id !== bookingId)
      return saveToStorage(STORAGE_KEYS.BOOKINGS, filteredBookings)
    } catch (error) {
      console.error('Error deleting booking:', error)
      return { success: false, error: 'Failed to delete booking' }
    }
  },

  // Clear all bookings (for testing)
  clearAllBookings: async () => {
    return saveToStorage(STORAGE_KEYS.BOOKINGS, [])
  },
}

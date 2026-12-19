import { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { useStore } from '../store/useStore'
import { userDatabase } from '../utils/userDatabase'
import { normalizeVehicle, prettyVehicle } from '../utils/formatters'

/* ── tiny icon helpers ─────────────────────────────────────────── */
const EyeIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
  </svg>
)
const EyeOffIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
  </svg>
)
const PencilIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536M9 11l6.586-6.586a2 2 0 112.828 2.828L11.828 13.828A2 2 0 0110 14H8v-2a2 2 0 01.586-1.414z" />
  </svg>
)
const CheckIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
  </svg>
)
const XIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
  </svg>
)

const VEHICLE_STEPS = [
  'Verifying vehicle number',
  'Validating registration format',
  'Saving to your profile',
]

/* ── helpers ───────────────────────────────────────────────────── */
function InfoRow({ label, children }) {
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-wide text-gray-400 mb-1">{label}</p>
      {children}
    </div>
  )
}

function StatusBadge({ type, message }) {
  if (!message) return null
  const styles = type === 'success'
    ? 'bg-green-50 border-green-200 text-green-700'
    : 'bg-red-50 border-red-200 text-red-700'
  return (
    <p className={`text-sm border rounded-lg px-3 py-2 ${styles}`}>{message}</p>
  )
}

/* ── component ─────────────────────────────────────────────────── */
function ProfilePage() {
  const navigate = useNavigate()
  const { currentUser, isLoggedIn, updateCurrentUser, logout, resetDemoData } = useStore()

  const [displayUser, setDisplayUser] = useState(null)

  // ── name edit state ──
  const [editingName, setEditingName] = useState(false)
  const [nameInput, setNameInput] = useState('')
  const [nameStatus, setNameStatus] = useState(null) // { type, message }
  const [savingName, setSavingName] = useState(false)

  // ── password edit state ──
  const [editingPassword, setEditingPassword] = useState(false)
  const [currentPasswordInput, setCurrentPasswordInput] = useState('')
  const [newPasswordInput, setNewPasswordInput] = useState('')
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('')
  const [showCurrent, setShowCurrent] = useState(false)
  const [showNew, setShowNew] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [showStoredPassword, setShowStoredPassword] = useState(false)
  const [passwordStatus, setPasswordStatus] = useState(null)
  const [savingPassword, setSavingPassword] = useState(false)

  // ── vehicles & demo reset state ──
  const [vehicleInput, setVehicleInput] = useState('')
  const [vehicleError, setVehicleError] = useState(null)
  const [vehicleProcessing, setVehicleProcessing] = useState(false)
  const [vehicleStep, setVehicleStep] = useState(0)
  const [confirmReset, setConfirmReset] = useState(false)

  useEffect(() => {
    const load = async () => {
      if (currentUser?.id) {
        const users = await userDatabase.getUsers()
        const user = users.find(u => u.id === currentUser.id)
        setDisplayUser(user || currentUser)
      }
    }
    load()
  }, [currentUser])

  if (!isLoggedIn || !currentUser) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <p className="text-gray-500">Please login to view your profile.</p>
      </div>
    )
  }

  if (!displayUser) return null

  /* ── save name ─────────────────────────────────────────────── */
  const handleSaveName = async () => {
    const trimmed = nameInput.trim()
    if (!trimmed) return setNameStatus({ type: 'error', message: 'Name cannot be empty.' })
    if (trimmed.length < 2) return setNameStatus({ type: 'error', message: 'Name must be at least 2 characters.' })

    setSavingName(true)
    setNameStatus(null)
    const result = await userDatabase.updateUser(displayUser.id, { name: trimmed })
    setSavingName(false)

    if (result.success) {
      updateCurrentUser({ name: trimmed, username: trimmed })
      setDisplayUser(result.user)
      setEditingName(false)
      setNameStatus({ type: 'success', message: 'Name updated successfully!' })
      setTimeout(() => setNameStatus(null), 3000)
    } else {
      setNameStatus({ type: 'error', message: result.error || 'Failed to update name.' })
    }
  }

  const handleCancelName = () => {
    setEditingName(false)
    setNameInput('')
    setNameStatus(null)
  }

  /* ── save password ─────────────────────────────────────────── */
  const handleSavePassword = async () => {
    setPasswordStatus(null)
    if (currentPasswordInput !== displayUser.password) {
      return setPasswordStatus({ type: 'error', message: 'Current password is incorrect.' })
    }
    if (newPasswordInput.length < 6) {
      return setPasswordStatus({ type: 'error', message: 'New password must be at least 6 characters.' })
    }
    if (newPasswordInput !== confirmPasswordInput) {
      return setPasswordStatus({ type: 'error', message: 'Passwords do not match.' })
    }
    if (newPasswordInput === currentPasswordInput) {
      return setPasswordStatus({ type: 'error', message: 'New password must differ from the current one.' })
    }

    setSavingPassword(true)
    const result = await userDatabase.updateUser(displayUser.id, { password: newPasswordInput })
    setSavingPassword(false)

    if (result.success) {
      updateCurrentUser({ password: newPasswordInput })
      setDisplayUser(result.user)
      setEditingPassword(false)
      setCurrentPasswordInput('')
      setNewPasswordInput('')
      setConfirmPasswordInput('')
      setPasswordStatus({ type: 'success', message: 'Password changed successfully!' })
      setTimeout(() => setPasswordStatus(null), 3000)
    } else {
      setPasswordStatus({ type: 'error', message: result.error || 'Failed to change password.' })
    }
  }

  const handleCancelPassword = () => {
    setEditingPassword(false)
    setCurrentPasswordInput('')
    setNewPasswordInput('')
    setConfirmPasswordInput('')
    setPasswordStatus(null)
  }

  const saveVehicles = async (vehicles) => {
    const result = await userDatabase.updateUser(displayUser.id, { vehicles })
    if (result.success) {
      updateCurrentUser({ vehicles })
      setDisplayUser(result.user)
    }
  }

  const handleAddVehicle = async (e) => {
    e.preventDefault()
    if (vehicleProcessing) return
    const v = normalizeVehicle(vehicleInput)
    const existing = displayUser.vehicles ?? []
    if (v.length < 6) {
      setVehicleError('Enter a valid vehicle number, for example TN 09 AB 1234.')
      return
    }
    if (existing.includes(v)) {
      setVehicleError('That vehicle is already saved.')
      return
    }
    setVehicleError(null)
    setVehicleProcessing(true)
    setVehicleStep(0)
    VEHICLE_STEPS.forEach((_, i) => {
      setTimeout(() => setVehicleStep(i + 1), (i + 1) * 600)
    })
    setTimeout(async () => {
      setVehicleInput('')
      await saveVehicles([...existing, v])
      setVehicleProcessing(false)
      setVehicleStep(0)
    }, VEHICLE_STEPS.length * 600 + 300)
  }

  /* ── avatar initials ───────────────────────────────────────── */
  const initials = (displayUser.name || '?')
    .split(' ')
    .map(w => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)

  return (
    <div className="min-h-screen bg-cover bg-center bg-no-repeat relative" style={{ backgroundImage: "url('/images/bg.png')" }}>
      <div className="absolute inset-0 bg-gradient-to-br from-blue-950/10 via-sky-900/5 to-indigo-950/15 pointer-events-none" />
      <div className="max-w-xl mx-auto px-4 py-10 space-y-6 relative z-10">

        {/* ── Header card ─────────────────────────────────────── */}
        <div className="bg-white rounded-2xl shadow-md p-6 flex items-center gap-5">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white text-2xl font-bold shadow-inner flex-shrink-0">
            {initials}
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-800">{displayUser.name || 'User'}</h1>
            <p className="text-sm text-gray-400 mt-0.5">+91 {displayUser.phoneNumber}</p>
          </div>
        </div>

        {/* ── Global status (after save) ───────────────────────── */}
        {nameStatus && !editingName && <StatusBadge type={nameStatus.type} message={nameStatus.message} />}
        {passwordStatus && !editingPassword && <StatusBadge type={passwordStatus.type} message={passwordStatus.message} />}

        {/* ── Edit Name card ───────────────────────────────────── */}
        <div className="bg-white rounded-2xl shadow-md p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-gray-700">Name</h2>
            {!editingName && (
              <button
                onClick={() => { setEditingName(true); setNameInput(displayUser.name || ''); setNameStatus(null) }}
                className="flex items-center gap-1.5 text-sm text-blue-600 hover:text-blue-700 font-medium transition-colors"
              >
                <PencilIcon /> Edit
              </button>
            )}
          </div>

          {editingName ? (
            <div className="space-y-3">
              <input
                id="profile-name-input"
                type="text"
                value={nameInput}
                onChange={e => { setNameInput(e.target.value); setNameStatus(null) }}
                placeholder="Enter your name"
                className="w-full border border-gray-300 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
              />
              <StatusBadge type={nameStatus?.type} message={nameStatus?.message} />
              <div className="flex gap-2">
                <button
                  onClick={handleSaveName}
                  disabled={savingName}
                  className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 text-white rounded-xl text-sm font-medium hover:bg-blue-700 disabled:opacity-60 transition-colors"
                >
                  <CheckIcon /> {savingName ? 'Saving…' : 'Save'}
                </button>
                <button
                  onClick={handleCancelName}
                  className="flex items-center gap-1.5 px-4 py-2 bg-gray-100 text-gray-600 rounded-xl text-sm font-medium hover:bg-gray-200 transition-colors"
                >
                  <XIcon /> Cancel
                </button>
              </div>
            </div>
          ) : (
            <p className="text-gray-800 font-medium">{displayUser.name || 'N/A'}</p>
          )}
        </div>

        {/* ── Change Password card ─────────────────────────────── */}
        <div className="bg-white rounded-2xl shadow-md p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-gray-700">Password</h2>
            {!editingPassword && (
              <button
                onClick={() => { setEditingPassword(true); setPasswordStatus(null) }}
                className="flex items-center gap-1.5 text-sm text-blue-600 hover:text-blue-700 font-medium transition-colors"
              >
                <PencilIcon /> Change
              </button>
            )}
          </div>

          {editingPassword ? (
            <div className="space-y-3">
              {/* Current password */}
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Current Password</label>
                <div className="relative">
                  <input
                    id="profile-current-password"
                    type={showCurrent ? 'text' : 'password'}
                    value={currentPasswordInput}
                    onChange={e => { setCurrentPasswordInput(e.target.value); setPasswordStatus(null) }}
                    placeholder="Enter current password"
                    className="w-full border border-gray-300 rounded-xl px-4 py-2.5 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                  />
                  <button type="button" onClick={() => setShowCurrent(v => !v)} className="absolute right-3 top-2.5 text-gray-400 hover:text-gray-600">
                    {showCurrent ? <EyeOffIcon /> : <EyeIcon />}
                  </button>
                </div>
              </div>

              {/* New password */}
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">New Password</label>
                <div className="relative">
                  <input
                    id="profile-new-password"
                    type={showNew ? 'text' : 'password'}
                    value={newPasswordInput}
                    onChange={e => { setNewPasswordInput(e.target.value); setPasswordStatus(null) }}
                    placeholder="At least 6 characters"
                    className="w-full border border-gray-300 rounded-xl px-4 py-2.5 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                  />
                  <button type="button" onClick={() => setShowNew(v => !v)} className="absolute right-3 top-2.5 text-gray-400 hover:text-gray-600">
                    {showNew ? <EyeOffIcon /> : <EyeIcon />}
                  </button>
                </div>
              </div>

              {/* Confirm new password */}
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Confirm New Password</label>
                <div className="relative">
                  <input
                    id="profile-confirm-password"
                    type={showConfirm ? 'text' : 'password'}
                    value={confirmPasswordInput}
                    onChange={e => { setConfirmPasswordInput(e.target.value); setPasswordStatus(null) }}
                    placeholder="Repeat new password"
                    className="w-full border border-gray-300 rounded-xl px-4 py-2.5 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                  />
                  <button type="button" onClick={() => setShowConfirm(v => !v)} className="absolute right-3 top-2.5 text-gray-400 hover:text-gray-600">
                    {showConfirm ? <EyeOffIcon /> : <EyeIcon />}
                  </button>
                </div>
              </div>

              <StatusBadge type={passwordStatus?.type} message={passwordStatus?.message} />

              <div className="flex gap-2">
                <button
                  onClick={handleSavePassword}
                  disabled={savingPassword}
                  className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 text-white rounded-xl text-sm font-medium hover:bg-blue-700 disabled:opacity-60 transition-colors"
                >
                  <CheckIcon /> {savingPassword ? 'Saving…' : 'Save'}
                </button>
                <button
                  onClick={handleCancelPassword}
                  className="flex items-center gap-1.5 px-4 py-2 bg-gray-100 text-gray-600 rounded-xl text-sm font-medium hover:bg-gray-200 transition-colors"
                >
                  <XIcon /> Cancel
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <p className="text-gray-800 font-medium tracking-widest">
                {showStoredPassword ? displayUser.password : '•'.repeat(8)}
              </p>
              <button type="button" onClick={() => setShowStoredPassword(v => !v)} className="text-gray-400 hover:text-gray-600">
                {showStoredPassword ? <EyeOffIcon /> : <EyeIcon />}
              </button>
            </div>
          )}
        </div>

        {/* ── My Vehicles card ────────────────────────────────── */}
        <div className="bg-white rounded-2xl shadow-md p-6">
          <h2 className="text-base font-semibold text-gray-700 mb-1">My Vehicles</h2>
          <p className="text-xs text-gray-500 mb-3">Saved vehicles can be picked in one tap when you book.</p>
          {(displayUser.vehicles ?? []).length > 0 && (
            <div className="flex flex-wrap gap-2 mb-3">
              {(displayUser.vehicles ?? []).map((v) => (
                <span
                  key={v}
                  className="inline-flex items-center gap-2 rounded-full bg-slate-100 py-1.5 pl-3 pr-2 text-xs font-semibold text-slate-800"
                >
                  <span className="font-mono">{prettyVehicle(v)}</span>
                  <button
                    type="button"
                    aria-label={`Remove ${prettyVehicle(v)}`}
                    onClick={() => saveVehicles((displayUser.vehicles ?? []).filter((x) => x !== v))}
                    className="rounded-full p-0.5 text-slate-400 hover:bg-white hover:text-red-600 transition-colors"
                  >
                    <XIcon />
                  </button>
                </span>
              ))}
            </div>
          )}
          <form onSubmit={handleAddVehicle} className="flex gap-2">
            <input
              type="text"
              value={vehicleInput}
              onChange={(e) => {
                setVehicleInput(e.target.value.toUpperCase())
                setVehicleError(null)
              }}
              placeholder="TN 09 AB 1234"
              aria-label="Vehicle number"
              maxLength={14}
              disabled={vehicleProcessing}
              className="flex-1 border border-gray-300 rounded-xl px-4 py-2 text-sm font-mono uppercase focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-slate-50 disabled:text-slate-400"
            />
            <button
              type="submit"
              disabled={vehicleProcessing}
              className="px-4 py-2 border border-gray-300 bg-white text-slate-700 rounded-xl text-sm font-semibold hover:bg-slate-50 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {vehicleProcessing ? 'Adding…' : '+ Add'}
            </button>
          </form>
          {vehicleProcessing && (
            <div className="mt-3 flex items-start gap-3 rounded-xl border border-blue-100 bg-blue-50/60 px-3.5 py-3">
              <div className="mt-0.5 h-4 w-4 shrink-0 rounded-full border-2 border-blue-200 border-t-blue-600 animate-spin" />
              <div className="flex-1">
                <p className="text-xs font-semibold text-blue-800">
                  {VEHICLE_STEPS[Math.min(vehicleStep, VEHICLE_STEPS.length - 1)]}…
                </p>
                <div className="mt-1.5 flex flex-col gap-0.5">
                  {VEHICLE_STEPS.map((s, i) => (
                    <p
                      key={s}
                      className={`text-[11px] ${
                        i < vehicleStep ? 'text-emerald-600' : i === vehicleStep ? 'text-blue-700 font-medium' : 'text-slate-300'
                      }`}
                    >
                      {i < vehicleStep ? '✓' : '•'} {s}
                    </p>
                  ))}
                </div>
              </div>
            </div>
          )}
          {vehicleError && <p role="alert" className="mt-2 text-xs font-medium text-red-600">{vehicleError}</p>}
        </div>

        {/* ── Read-only details card ───────────────────────────── */}
        <div className="bg-white rounded-2xl shadow-md p-6">
          <h2 className="text-base font-semibold text-gray-700 mb-4">Account Details</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <InfoRow label="Phone Number">
              <p className="text-gray-800 font-medium">+91 {displayUser.phoneNumber || 'N/A'}</p>
            </InfoRow>
            <InfoRow label="Gender">
              <p className="text-gray-800 font-medium capitalize">{displayUser.gender || 'N/A'}</p>
            </InfoRow>
            <InfoRow label="Date of Birth">
              <p className="text-gray-800 font-medium">
                {displayUser.dateOfBirth
                  ? new Date(displayUser.dateOfBirth).toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' })
                  : 'N/A'}
              </p>
            </InfoRow>
            <InfoRow label="Account Created">
              <p className="text-gray-800 font-medium">
                {displayUser.createdAt
                  ? new Date(displayUser.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' })
                  : 'N/A'}
              </p>
            </InfoRow>
          </div>
          <div className="pt-4 mt-4 border-t border-gray-100">
            <p className="text-xs text-gray-400">
              User ID: <span className="font-mono text-gray-500">{displayUser.id || 'N/A'}</span>
            </p>
          </div>
        </div>

        {/* ── Demo Data & Logout card ───────────────────────────── */}
        <div className="bg-white rounded-2xl shadow-md p-6">
          <h2 className="text-base font-semibold text-gray-700 mb-1">Demo data</h2>
          <p className="text-xs text-gray-500 mb-4">
            EzPark is a demo. Everything is stored in this browser only. Resetting clears all bookings, listings and accounts and restores the sample profiles.
          </p>
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="px-4 py-2 rounded-xl border border-red-200 bg-red-50 text-red-700 text-sm font-semibold hover:bg-red-600 hover:text-white transition-colors"
            >
              Reset demo data
            </button>
            <button
              type="button"
              onClick={() => {
                logout()
                navigate('/login')
              }}
              className="px-4 py-2 rounded-xl border border-gray-300 bg-white text-slate-700 text-sm font-semibold hover:bg-slate-50 transition-colors"
            >
              Logout
            </button>
          </div>
        </div>

        {confirmReset && createPortal(
          <div
            className="fixed inset-0 z-50 flex justify-center overflow-y-auto bg-slate-900/60 p-4 backdrop-blur-sm"
            onClick={() => setConfirmReset(false)}
          >
            <div
              className="my-auto w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="text-lg font-bold text-slate-900">Reset all demo data?</h3>
              <p className="mt-1.5 text-sm text-slate-600">
                This removes every booking, listing, notification and account saved in this browser, signs you out, and restores the sample profiles and listings.
              </p>
              <div className="mt-5 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="rounded-xl bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-200"
                >
                  Keep my data
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmReset(false)
                    resetDemoData().then(() => navigate('/login'))
                  }}
                  className="rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
                >
                  Reset everything
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      </div>
    </div>
  )
}

export default ProfilePage

import { Donor, DonorCategory, NGOEvent, DashboardMetrics, GreetingItem, User, WhatsAppStatus, WhatsAppMessageLog, GoogleDriveStatus, DbBackupFile } from '../types'

const getProdApiBase = () => {
  if (typeof window !== 'undefined' && window.location.hostname === 'engo.cancercarefoundationrajkot.org') {
    return 'https://api-engo.cancercarefoundationrajkot.org/engo/api/v1'
  }
  return 'https://api-engo.torqaev.in/engo/api/v1'
}

const API_BASE =
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.PROD ? getProdApiBase() : 'http://localhost:3000/engo/api/v1')

// ─── Token helpers ────────────────────────────────────────────────────────────

export function getStoredToken(): string | null {
  return localStorage.getItem('engo_token')
}

export function setStoredToken(token: string, user: User): void {
  localStorage.setItem('engo_token', token)
  localStorage.setItem('engo_user', JSON.stringify(user))
}

export function clearStoredToken(): void {
  localStorage.removeItem('engo_token')
  localStorage.removeItem('engo_user')
}

export function getStoredUser(): User | null {
  try {
    const raw = localStorage.getItem('engo_user')
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

// ─── Core fetch wrapper ───────────────────────────────────────────────────────
// Backend response shape: { status, message, payload: { ... } }

async function apiFetch(
  path: string,
  options: RequestInit = {},
  onUnauthorized?: () => void
): Promise<any> {
  const token = getStoredToken()

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {})
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
    credentials: 'include'
  })

  if (res.status === 401) {
    clearStoredToken()
    onUnauthorized?.()
    throw new Error('Session expired. Please login again.')
  }

  const json = await res.json()

  if (!res.ok) {
    throw new Error(json?.message || `Request failed: ${res.status}`)
  }

  // Backend wraps data in: { status, message, payload: { data: ... } }
  // Return the payload directly so callers use json.data
  return json.payload ?? json
}

// ─── Auth ─────────────────────────────────────────────────────────────────────

export const authService = {
  login: async (email: string, password: string): Promise<{ token: string; user: User }> => {
    const token_ = getStoredToken()
    const headers: Record<string, string> = { 'Content-Type': 'application/json' }
    if (token_) headers['Authorization'] = `Bearer ${token_}`

    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers,
      credentials: 'include',
      body: JSON.stringify({ email: email.trim().toLowerCase(), password })
    })

    const json = await res.json()

    if (!res.ok) {
      throw new Error(json?.message || 'Invalid credentials')
    }

    // Backend: { status, message, payload: { data: { token, user } } }
    const payload = json.payload ?? json
    const token = payload?.data?.token || payload?.token
    const user: User = payload?.data?.user || payload?.user

    if (!token || !user) throw new Error('Invalid response from server')
    setStoredToken(token, user)
    return { token, user }
  },

  logout: async (onUnauthorized?: () => void): Promise<void> => {
    try {
      await apiFetch('/auth/logout', { method: 'POST' }, onUnauthorized)
    } finally {
      clearStoredToken()
    }
  },

  me: async (onUnauthorized?: () => void): Promise<User> => {
    const payload = await apiFetch('/auth/me', {}, onUnauthorized)
    return payload?.data ?? payload
  }
}

// ─── API Service ──────────────────────────────────────────────────────────────

export const apiService = {
  // Dashboard
  getDashboardMetrics: async (onUnauthorized?: () => void): Promise<DashboardMetrics> => {
    const payload = await apiFetch('/dashboard/metrics', {}, onUnauthorized)
    return payload?.data ?? payload
  },

  // Donors
  getDonors: async (
    filters: Record<string, string> = {},
    onUnauthorized?: () => void
  ): Promise<{ donors: Donor[]; total: number; page: number; totalPages: number }> => {
    const params = new URLSearchParams(
      Object.fromEntries(Object.entries(filters).filter(([, v]) => v !== '' && v != null))
    ).toString()
    const payload = await apiFetch(`/donor${params ? `?${params}` : ''}`, {}, onUnauthorized)
    const data = payload?.data ?? payload
    return {
      donors: data?.donors ?? data ?? [],
      total: data?.total ?? 0,
      page: data?.page ?? 1,
      totalPages: data?.totalPages ?? 1
    }
  },

  createDonor: async (donorData: Partial<Donor>, onUnauthorized?: () => void): Promise<Donor> => {
    const payload = await apiFetch('/donor', { method: 'POST', body: JSON.stringify(donorData) }, onUnauthorized)
    return payload?.data ?? payload
  },

  updateDonor: async (id: number, donorData: Partial<Donor>, onUnauthorized?: () => void): Promise<Donor> => {
    const payload = await apiFetch(`/donor/${id}`, { method: 'PUT', body: JSON.stringify(donorData) }, onUnauthorized)
    return payload?.data ?? payload
  },

  deleteDonor: async (id: number, onUnauthorized?: () => void): Promise<void> => {
    await apiFetch(`/donor/${id}`, { method: 'DELETE' }, onUnauthorized)
  },

  // Donor Categories
  getCategories: async (onUnauthorized?: () => void): Promise<DonorCategory[]> => {
    const payload = await apiFetch('/donor-category', {}, onUnauthorized)
    const data = payload?.data ?? payload
    return data?.categories ?? data ?? []
  },

  createCategory: async (categoryData: Partial<DonorCategory>, onUnauthorized?: () => void): Promise<DonorCategory> => {
    const payload = await apiFetch('/donor-category', { method: 'POST', body: JSON.stringify(categoryData) }, onUnauthorized)
    return payload?.data ?? payload
  },

  updateCategory: async (
    id: number,
    categoryData: Partial<DonorCategory>,
    onUnauthorized?: () => void
  ): Promise<DonorCategory> => {
    const payload = await apiFetch(
      `/donor-category/${id}`,
      { method: 'PUT', body: JSON.stringify(categoryData) },
      onUnauthorized
    )
    return payload?.data ?? payload
  },

  deleteCategory: async (id: number, onUnauthorized?: () => void): Promise<void> => {
    await apiFetch(`/donor-category/${id}`, { method: 'DELETE' }, onUnauthorized)
  },

  // Users (Admin only)
  getUsers: async (onUnauthorized?: () => void): Promise<User[]> => {
    const payload = await apiFetch('/user?show_all=true', {}, onUnauthorized)
    return payload?.data ?? payload ?? []
  },

  createUser: async (
    userData: { name: string; email: string; password: string; role: string; is_active?: boolean },
    onUnauthorized?: () => void
  ): Promise<void> => {
    await apiFetch('/user', { method: 'POST', body: JSON.stringify(userData) }, onUnauthorized)
  },

  updateUser: async (
    userId: number,
    userData: Partial<{ name: string; email: string; password: string; role: string; is_active: boolean }>,
    onUnauthorized?: () => void
  ): Promise<void> => {
    await apiFetch(`/user?user_id=${userId}`, { method: 'PUT', body: JSON.stringify(userData) }, onUnauthorized)
  },

  deleteUser: async (userId: number, onUnauthorized?: () => void): Promise<void> => {
    await apiFetch(`/user?user_id=${userId}`, { method: 'DELETE' }, onUnauthorized)
  },

  // Greetings
  getTodaysGreetings: async (
    onUnauthorized?: () => void
  ): Promise<{ birthdays: GreetingItem[]; anniversaries: GreetingItem[] }> => {
    const payload = await apiFetch('/greeting/today', {}, onUnauthorized)
    const data = payload?.data ?? payload
    return { birthdays: data?.birthdays ?? [], anniversaries: data?.anniversaries ?? [] }
  },

  // Events
  getEvents: async (onUnauthorized?: () => void): Promise<NGOEvent[]> => {
    const payload = await apiFetch('/event', {}, onUnauthorized)
    const data = payload?.data ?? payload
    return data?.events ?? data ?? []
  },

  createEvent: async (eventData: Partial<NGOEvent>, onUnauthorized?: () => void): Promise<NGOEvent> => {
    const payload = await apiFetch('/event', { method: 'POST', body: JSON.stringify(eventData) }, onUnauthorized)
    return payload?.data ?? payload
  },

  sendEventInvitations: async (
    eventId: number,
    donorIds: number[],
    onUnauthorized?: () => void
  ): Promise<{ invitation_links: any[]; sent_count: number; whatsapp_sent_count?: number; whatsapp_connected?: boolean }> => {
    const payload = await apiFetch(
      `/event/${eventId}/invite`,
      { method: 'POST', body: JSON.stringify({ donor_ids: donorIds, channel: 'WHATSAPP' }) },
      onUnauthorized
    )
    return payload?.data ?? payload
  },

  sendGreetingManual: async (
    donorId: number,
    type: 'BIRTHDAY' | 'ANNIVERSARY',
    channel: 'WHATSAPP' | 'SMS' | 'EMAIL' = 'WHATSAPP',
    customMessage?: string,
    onUnauthorized?: () => void
  ): Promise<{ whatsapp_sent?: boolean; whatsapp_link?: string; email_sent?: boolean }> => {
    const payload = await apiFetch(
      '/greeting/send',
      {
        method: 'POST',
        body: JSON.stringify({ donor_id: donorId, type, channel, custom_message: customMessage })
      },
      onUnauthorized
    )
    return payload?.data ?? payload
  },

  // WhatsApp Web (QR Scan & Direct Messaging)
  getWhatsAppStatus: async (onUnauthorized?: () => void): Promise<WhatsAppStatus> => {
    const payload = await apiFetch('/whatsapp/status', {}, onUnauthorized)
    return payload?.data ?? payload
  },

  connectWhatsApp: async (onUnauthorized?: () => void): Promise<WhatsAppStatus> => {
    const payload = await apiFetch('/whatsapp/connect', { method: 'POST' }, onUnauthorized)
    return payload?.data ?? payload
  },

  waitWhatsAppPairing: async (onUnauthorized?: () => void): Promise<WhatsAppStatus> => {
    const payload = await apiFetch('/whatsapp/wait-pairing', { method: 'POST' }, onUnauthorized)
    return payload?.data ?? payload
  },

  requestWhatsAppPairingCode: async (
    phoneNumber: string,
    onUnauthorized?: () => void
  ): Promise<{ pairingCode: string; message: string }> => {
    const payload = await apiFetch(
      '/whatsapp/pairing-code',
      { method: 'POST', body: JSON.stringify({ phoneNumber }) },
      onUnauthorized
    )
    return payload?.data ?? payload
  },

  disconnectWhatsApp: async (onUnauthorized?: () => void): Promise<void> => {
    await apiFetch('/whatsapp/disconnect', { method: 'POST' }, onUnauthorized)
  },

  sendWhatsAppMessage: async (
    number: string,
    message: string,
    onUnauthorized?: () => void
  ): Promise<{ recipient: string; result: { success: boolean; mode: string; jid: string } }> => {
    const payload = await apiFetch(
      '/whatsapp/send-message',
      { method: 'POST', body: JSON.stringify({ number, message }) },
      onUnauthorized
    )
    return payload?.data ?? payload
  },

  sendWhatsAppBulk: async (
    numbers: string[],
    message: string,
    delayMs = 1500,
    onUnauthorized?: () => void
  ): Promise<{ totalCount: number; sentCount: number; results: any[] }> => {
    const payload = await apiFetch(
      '/whatsapp/send-bulk',
      { method: 'POST', body: JSON.stringify({ numbers, message, delayMs }) },
      onUnauthorized
    )
    return payload?.data ?? payload
  },

  getWhatsAppHistory: async (
    params: { page?: number; limit?: number; search?: string; status?: string; source?: string } = {},
    onUnauthorized?: () => void
  ): Promise<{ total: number; page: number; limit: number; totalPages: number; logs: WhatsAppMessageLog[] }> => {
    const query = new URLSearchParams(
      Object.fromEntries(
        Object.entries(params)
          .filter(([, v]) => v !== '' && v != null)
          .map(([k, v]) => [k, String(v)])
      )
    ).toString()
    const payload = await apiFetch(`/whatsapp/history${query ? `?${query}` : ''}`, {}, onUnauthorized)
    return payload?.data ?? payload
  },

  // Google Drive DB Backup & Restore (Admin only)
  getGoogleDriveStatus: async (onUnauthorized?: () => void): Promise<GoogleDriveStatus> => {
    const payload = await apiFetch('/backup/google-drive/status', {}, onUnauthorized)
    return payload?.data ?? payload
  },

  getGoogleDriveAuthUrl: async (onUnauthorized?: () => void): Promise<{ authUrl: string; redirectUri: string }> => {
    const payload = await apiFetch('/backup/google-drive/auth-url', {}, onUnauthorized)
    return payload?.data ?? payload
  },

  disconnectGoogleDrive: async (onUnauthorized?: () => void): Promise<GoogleDriveStatus> => {
    const payload = await apiFetch('/backup/google-drive/disconnect', { method: 'POST' }, onUnauthorized)
    return payload?.data ?? payload
  },

  triggerDbBackup: async (onUnauthorized?: () => void): Promise<{ fileName: string; fileId?: string; sizeBytes?: number; webViewLink?: string; cleanedCount: number }> => {
    const payload = await apiFetch('/backup/backup-now', { method: 'POST' }, onUnauthorized)
    return payload?.data ?? payload
  },

  listDbBackups: async (onUnauthorized?: () => void): Promise<DbBackupFile[]> => {
    const payload = await apiFetch('/backup/list', {}, onUnauthorized)
    return payload?.data ?? payload ?? []
  },

  restoreDbBackup: async (fileId: string, onUnauthorized?: () => void): Promise<{ success: boolean; message: string; bytesRestored: number }> => {
    const payload = await apiFetch(`/backup/restore/${encodeURIComponent(fileId)}`, { method: 'POST' }, onUnauthorized)
    return payload?.data ?? payload
  }
}

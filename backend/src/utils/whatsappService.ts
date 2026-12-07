import QRCode from 'qrcode'
import fs from 'fs'
import path from 'path'
import { logger } from './logger'
import WhatsAppMessageLogSchema from '../components/WhatsApp/schema/WhatsAppMessageLogSchema'

// Dynamic loader for ESM-only Baileys module in CommonJS environment.
// Using new Function to prevent TypeScript from converting this to require().
async function loadBaileys() {
  // eslint-disable-next-line no-new-func
  const dynamicImport = new Function('specifier', 'return import(specifier)')
  return dynamicImport('@whiskeysockets/baileys')
}

// Directory for local session auth state.
// Uses WHATSAPP_SESSIONS_DIR env var when set (e.g. mounted Docker volume),
// otherwise falls back to a persistent folder in the backend directory.
const SESSIONS_DIR = process.env.WHATSAPP_SESSIONS_DIR
  ? path.resolve(process.env.WHATSAPP_SESSIONS_DIR)
  : path.resolve(__dirname, '../../whatsapp_sessions')

try {
  if (!fs.existsSync(SESSIONS_DIR)) {
    fs.mkdirSync(SESSIONS_DIR, { recursive: true })
  }
} catch (err) {
  logger.error(__filename, 'init', '', 'Could not initialize SESSIONS_DIR', err)
}

// In-memory state keyed by userId
const activeSockets = new Map<string, any>()
const activeQrs = new Map<string, string>()
const activeStatuses = new Map<string, { connected: boolean; jid?: string; phoneNumber?: string }>()
const reconnectTimers = new Map<string, NodeJS.Timeout>()
const reconnectAttempts = new Map<string, number>()
const socketStates = new Map<string, 'connecting' | 'open' | 'closed'>()
const connectingLocks = new Map<string, Promise<any>>()

// Cached live WhatsApp Web version to prevent 405 errors from stale Baileys JSON
let cachedWaVersion: { version: [number, number, number]; fetchedAt: number } | null = null
const WA_VERSION_TTL_MS = 30 * 60 * 1000

async function resolveLatestWaVersion(
  baileys: any,
  forceRefresh = false
): Promise<[number, number, number] | undefined> {
  if (!forceRefresh && cachedWaVersion && Date.now() - cachedWaVersion.fetchedAt < WA_VERSION_TTL_MS) {
    return cachedWaVersion.version
  }

  const { fetchLatestWaWebVersion, fetchLatestBaileysVersion } = baileys

  try {
    if (typeof fetchLatestWaWebVersion === 'function') {
      const waResult = await fetchLatestWaWebVersion({ timeout: 10_000 })
      if (Array.isArray(waResult?.version) && waResult.isLatest) {
        cachedWaVersion = { version: waResult.version, fetchedAt: Date.now() }
        return waResult.version
      }
    }
  } catch {
    // Fallback below
  }

  try {
    if (typeof fetchLatestBaileysVersion === 'function') {
      const vResult = await fetchLatestBaileysVersion({ timeout: 10_000 })
      if (Array.isArray(vResult?.version)) {
        cachedWaVersion = { version: vResult.version, fetchedAt: Date.now() }
        return vResult.version
      }
    }
  } catch {
    // Ignore
  }

  return cachedWaVersion?.version
}

function createCacheStore<T = any>(map: Map<string, T>) {
  return {
    get: (key: string) => map.get(key),
    set: (key: string, value: T) => map.set(key, value),
    del: (key: string) => map.delete(key),
    flushAll: () => map.clear()
  }
}

const msgRetryCounterCache = createCacheStore(new Map<string, number>())
const userDevicesCache = createCacheStore(new Map<string, any>())
const placeholderResendCache = createCacheStore(new Map<string, any>())

const messageStores = new Map<string, Map<string, any>>()

function saveMessage(userId: string, id: string, message: any) {
  if (!id || !message) return
  let store = messageStores.get(userId)
  if (!store) {
    store = new Map<string, any>()
    messageStores.set(userId, store)
  }
  if (store.size > 1000) {
    const firstKey = store.keys().next().value
    if (firstKey) store.delete(firstKey)
  }
  store.set(id, message)
}

function getStoredMessage(userId: string, id: string): any {
  if (!id) return undefined
  return messageStores.get(userId)?.get(id)
}

const silentLogger: any = {
  level: 'silent',
  trace: () => {},
  debug: () => {},
  info: () => {},
  warn: () => {},
  error: () => {},
  fatal: () => {},
  child: () => silentLogger
}

export function hasRegisteredSession(userId: string): boolean {
  const sessionDir = path.join(SESSIONS_DIR, `user_${userId}`)
  const credsFile = path.join(sessionDir, 'creds.json')
  if (!fs.existsSync(credsFile)) return false
  try {
    const raw = fs.readFileSync(credsFile, 'utf-8')
    const parsed = JSON.parse(raw)
    return !!parsed?.registered || !!parsed?.me?.id
  } catch {
    return false
  }
}

export function isWhatsAppConnected(userId: string): boolean {
  return !!activeStatuses.get(userId)?.connected
}

export function getActiveQr(userId: string): string | null {
  return activeQrs.get(userId) || null
}

export function getWhatsAppStatusInfo(userId: string) {
  const status = activeStatuses.get(userId)
  const isRegistered = hasRegisteredSession(userId)
  let phoneNumber = status?.phoneNumber || null

  if (!phoneNumber && isRegistered) {
    try {
      const credsFile = path.join(SESSIONS_DIR, `user_${userId}`, 'creds.json')
      const parsed = JSON.parse(fs.readFileSync(credsFile, 'utf-8'))
      const meId: string = parsed?.me?.id || ''
      if (meId) {
        phoneNumber = meId.split(':')[0] || meId.split('@')[0] || null
      }
    } catch {
      // ignore
    }
  }

  return {
    isConnected: !!status?.connected,
    isRegistered,
    phoneNumber,
    jid: phoneNumber ? `${phoneNumber}@s.whatsapp.net` : status?.jid || null,
    qrCodeUrl: !isRegistered ? getActiveQr(userId) : null
  }
}

let watchdogInterval: NodeJS.Timeout | null = null

export function scheduleAutoReconnect(
  userId: string,
  baileys?: any,
  userSessionDir?: string,
  delayMs?: number,
  forceOverride: boolean = false
) {
  if (activeStatuses.get(userId)?.connected) return
  if (!forceOverride && (connectingLocks.has(userId) || socketStates.get(userId) === 'connecting')) return
  if (!forceOverride && reconnectTimers.has(userId)) return

  if (reconnectTimers.has(userId)) {
    clearTimeout(reconnectTimers.get(userId))
    reconnectTimers.delete(userId)
  }

  if (!hasRegisteredSession(userId)) return

  const attempts = (reconnectAttempts.get(userId) || 0) + 1
  reconnectAttempts.set(userId, attempts)

  const delay = delayMs ?? Math.min(3000 * Math.pow(1.5, Math.min(attempts - 1, 10)), 120_000)
  const targetDir = userSessionDir || path.join(SESSIONS_DIR, `user_${userId}`)

  const timer = setTimeout(async () => {
    reconnectTimers.delete(userId)
    try {
      if (activeStatuses.get(userId)?.connected || connectingLocks.has(userId)) return
      const b = baileys || (await loadBaileys())
      await _createSocket(userId, b, targetDir)
    } catch (e) {
      logger.error(__filename, 'scheduleAutoReconnect', '', `Auto-reconnect failed for user ${userId}`, e)
      scheduleAutoReconnect(userId, baileys, targetDir)
    }
  }, delay)

  reconnectTimers.set(userId, timer)
}

export function startWhatsAppWatchdog() {
  if (watchdogInterval) return

  watchdogInterval = setInterval(async () => {
    try {
      if (!fs.existsSync(SESSIONS_DIR)) return
      const userDirs = fs.readdirSync(SESSIONS_DIR)

      for (const dirName of userDirs) {
        if (!dirName.startsWith('user_')) continue
        const userId = dirName.replace('user_', '')

        if (hasRegisteredSession(userId)) {
          const sock = activeSockets.get(userId)
          const status = activeStatuses.get(userId)

          if (sock && status?.connected) {
            try {
              await sock.sendPresenceUpdate('available')
            } catch {
              // ignore keepalive failure
            }
          } else if (!reconnectTimers.has(userId)) {
            const baileys = await loadBaileys()
            const sessionDir = path.join(SESSIONS_DIR, dirName)
            scheduleAutoReconnect(userId, baileys, sessionDir, 1000)
          }
        }
      }
    } catch (err) {
      logger.error(__filename, 'startWhatsAppWatchdog', '', 'Watchdog tick error', err)
    }
  }, 60_000)
}

export async function restoreAllSessions(): Promise<void> {
  try {
    startWhatsAppWatchdog()

    if (!fs.existsSync(SESSIONS_DIR)) return
    const baileys = await loadBaileys()
    const userDirs = fs.readdirSync(SESSIONS_DIR)
    for (const dirName of userDirs) {
      if (!dirName.startsWith('user_')) continue
      const userId = dirName.replace('user_', '')
      const sessionDir = path.join(SESSIONS_DIR, dirName)

      if (!hasRegisteredSession(userId)) continue

      try {
        await _createSocket(userId, baileys, sessionDir)
      } catch (e) {
        logger.error(__filename, 'restoreAllSessions', '', `Failed to restore session for user ${userId}`, e)
        scheduleAutoReconnect(userId, baileys, sessionDir, 3000)
      }
    }
  } catch (err) {
    logger.error(__filename, 'restoreAllSessions', '', 'restoreAllSessions error', err)
  }
}

async function _createSocket(
  userId: string,
  baileys: any,
  userSessionDir: string,
  onQr?: (qrDataUrl: string) => void,
  forceVersionRefresh: boolean = false
): Promise<any> {
  const existingLock = connectingLocks.get(userId)
  if (existingLock) return existingLock

  const createPromise = (async () => {
    const makeWASocket = baileys.default || baileys.makeWASocket || baileys
    const { DisconnectReason, useMultiFileAuthState, Browsers, isJidBroadcast, isJidNewsletter } = baileys

    const { state, saveCreds } = await useMultiFileAuthState(userSessionDir)

    if (reconnectTimers.has(userId)) {
      clearTimeout(reconnectTimers.get(userId))
      reconnectTimers.delete(userId)
    }

    const oldSock = activeSockets.get(userId)
    if (oldSock) {
      activeSockets.delete(userId)
      try {
        oldSock.end?.(undefined)
      } catch {
        // ignore
      }
    }

    socketStates.set(userId, 'connecting')
    const waVersion = await resolveLatestWaVersion(baileys, forceVersionRefresh)

    const sock = makeWASocket({
      ...(waVersion ? { version: waVersion } : {}),
      auth: state,
      logger: silentLogger,
      printQRInTerminal: false,
      browser: Browsers?.macOS?.('Desktop') ?? Browsers?.windows?.('Desktop') ?? ['Windows', 'Desktop', '10.0.22631'],
      connectTimeoutMs: 60_000,
      keepAliveIntervalMs: 25_000,
      defaultQueryTimeoutMs: 60_000,
      markOnlineOnConnect: true,
      msgRetryCounterCache,
      userDevicesCache,
      placeholderResendCache,
      retryRequestDelayMs: 350,
      maxMsgRetryCount: 5,
      shouldIgnoreJid: (jid: string) => isJidBroadcast?.(jid) || isJidNewsletter?.(jid),
      getMessage: async (key: any) => {
        const id = key?.id
        return id ? getStoredMessage(userId, id) : undefined
      },
      syncFullHistory: false
    })

    activeSockets.set(userId, sock)
    sock.ev.on('creds.update', saveCreds)

    sock.ev.on('connection.update', async (update: any) => {
      if (activeSockets.get(userId) !== sock) return

      const { connection, lastDisconnect, qr } = update
      if (connection === 'connecting') {
        socketStates.set(userId, 'connecting')
      }

      if (qr && !hasRegisteredSession(userId)) {
        try {
          const qrDataUrl = await QRCode.toDataURL(qr, { margin: 2, scale: 8 })
          activeQrs.set(userId, qrDataUrl)
          onQr?.(qrDataUrl)
        } catch (err) {
          logger.error(__filename, 'connection.update', '', 'Error generating QR DataURL', err)
        }
      }

      if (connection === 'open') {
        const jid = sock.user?.id ?? ''
        const phoneNumber = jid.split(':')[0] || jid.split('@')[0]
        socketStates.set(userId, 'open')
        activeQrs.delete(userId)
        activeStatuses.set(userId, { connected: true, jid, phoneNumber })

        reconnectAttempts.delete(userId)
        if (reconnectTimers.has(userId)) {
          clearTimeout(reconnectTimers.get(userId))
          reconnectTimers.delete(userId)
        }
        logger.info(__filename, 'connection.update', '', `WhatsApp connected for user ${userId}: ${jid}`)
      }

      if (connection === 'close') {
        const err = lastDisconnect?.error as any
        const statusCode = err?.output?.statusCode
        const isLoggedOut = statusCode === DisconnectReason?.loggedOut || statusCode === 401

        socketStates.set(userId, 'closed')
        activeStatuses.set(userId, { connected: false })

        if (isLoggedOut) {
          activeSockets.delete(userId)
          activeQrs.delete(userId)
          reconnectAttempts.delete(userId)
          if (reconnectTimers.has(userId)) {
            clearTimeout(reconnectTimers.get(userId))
            reconnectTimers.delete(userId)
          }
          try {
            if (fs.existsSync(userSessionDir)) {
              fs.rmSync(userSessionDir, { recursive: true, force: true })
            }
          } catch {
            // ignore
          }
        } else {
          if (statusCode === 405) {
            cachedWaVersion = null
          }

          const isRestart = statusCode === DisconnectReason?.restartRequired || statusCode === 515
          if (isRestart) {
            setTimeout(async () => {
              try {
                const b = baileys || (await loadBaileys())
                await _createSocket(userId, b, userSessionDir)
              } catch {
                scheduleAutoReconnect(userId, baileys, userSessionDir, 1000, true)
              }
            }, 300)
          } else {
            const minDelay =
              statusCode === 405
                ? Math.max(10_000, Math.min(10_000 * Math.pow(1.5, Math.min(reconnectAttempts.get(userId) || 0, 6)), 120_000))
                : undefined
            scheduleAutoReconnect(userId, baileys, userSessionDir, minDelay)
          }
        }
      }
    })

    return sock
  })()

  connectingLocks.set(userId, createPromise)
  try {
    return await createPromise
  } finally {
    connectingLocks.delete(userId)
  }
}

export async function startWhatsAppSession(userId: string): Promise<string | null> {
  try {
    const baileys = await loadBaileys()
    const userSessionDir = path.join(SESSIONS_DIR, `user_${userId}`)

    if (hasRegisteredSession(userId)) {
      const status = activeStatuses.get(userId)
      if (status?.connected) return null

      if (socketStates.get(userId) !== 'connecting' && !connectingLocks.has(userId)) {
        await _createSocket(userId, baileys, userSessionDir)
      }
      await waitForPairing(userId, 6000)
      return null
    }

    const oldSock = activeSockets.get(userId)
    if (oldSock) {
      try {
        oldSock.end?.()
      } catch {
        // ignore
      }
      activeSockets.delete(userId)
    }
    activeQrs.delete(userId)

    if (fs.existsSync(userSessionDir)) {
      fs.rmSync(userSessionDir, { recursive: true, force: true })
    }
    fs.mkdirSync(userSessionDir, { recursive: true })

    return new Promise<string | null>((resolve) => {
      let resolved = false
      const timeout = setTimeout(() => {
        if (!resolved) {
          resolved = true
          resolve(activeQrs.get(userId) || null)
        }
      }, 30_000)

      const handleQr = (qrDataUrl: string) => {
        if (!resolved) {
          resolved = true
          clearTimeout(timeout)
          resolve(qrDataUrl)
        }
      }

      _createSocket(userId, baileys, userSessionDir, handleQr).catch((err) => {
        logger.error(__filename, 'startWhatsAppSession', '', '_createSocket error', err)
        if (!resolved) {
          resolved = true
          clearTimeout(timeout)
          resolve(null)
        }
      })
    })
  } catch (err) {
    logger.error(__filename, 'startWhatsAppSession', '', 'Error starting WhatsApp session', err)
    return null
  }
}

export async function waitForPairing(userId: string, timeoutMs: number = 30000): Promise<boolean> {
  if (activeStatuses.get(userId)?.connected) return true

  const startTime = Date.now()
  return new Promise<boolean>((resolve) => {
    const checkInterval = setInterval(() => {
      if (activeStatuses.get(userId)?.connected) {
        clearInterval(checkInterval)
        resolve(true)
        return
      }
      if (Date.now() - startTime >= timeoutMs) {
        clearInterval(checkInterval)
        resolve(activeStatuses.get(userId)?.connected ?? false)
      }
    }, 400)
  })
}

export async function requestWhatsAppPairingCode(userId: string, phoneNumber: string): Promise<string | null> {
  try {
    let cleaned = phoneNumber.replace(/\D/g, '')
    if (cleaned.length === 10) {
      cleaned = `91${cleaned}`
    }

    const baileys = await loadBaileys()
    const userSessionDir = path.join(SESSIONS_DIR, `user_${userId}`)

    if (hasRegisteredSession(userId)) {
      await _createSocket(userId, baileys, userSessionDir)
      return null
    }

    const oldSock = activeSockets.get(userId)
    if (oldSock) {
      try {
        oldSock.end?.()
      } catch {
        // ignore
      }
      activeSockets.delete(userId)
    }
    activeQrs.delete(userId)

    if (fs.existsSync(userSessionDir)) {
      fs.rmSync(userSessionDir, { recursive: true, force: true })
    }
    fs.mkdirSync(userSessionDir, { recursive: true })

    const sock = await _createSocket(userId, baileys, userSessionDir)

    return new Promise<string | null>((resolve) => {
      let resolved = false
      let requested = false

      const cleanup = () => {
        try {
          sock.ev.off('connection.update', connectionListener)
        } catch {
          // ignore
        }
      }

      const timer = setTimeout(() => {
        if (!resolved) {
          resolved = true
          cleanup()
          resolve(null)
        }
      }, 25000)

      const tryRequest = async () => {
        if (resolved || requested) return
        if (sock.authState?.creds?.registered) return

        requested = true
        try {
          const code = await sock.requestPairingCode(cleaned)
          if (!resolved) {
            resolved = true
            clearTimeout(timer)
            cleanup()
            resolve(code)
          }
        } catch {
          requested = false
        }
      }

      const connectionListener = async (update: any) => {
        if (update.qr || update.connection === 'connecting' || update.connection === 'open') {
          await tryRequest()
        }
      }

      sock.ev.on('connection.update', connectionListener)
      setTimeout(tryRequest, 2500)
    })
  } catch (err) {
    logger.error(__filename, 'requestWhatsAppPairingCode', '', 'Error requesting pairing code', err)
    return null
  }
}

export async function disconnectWhatsAppSession(userId: string) {
  if (reconnectTimers.has(userId)) {
    clearTimeout(reconnectTimers.get(userId))
    reconnectTimers.delete(userId)
  }
  reconnectAttempts.delete(userId)

  const sock = activeSockets.get(userId)
  activeSockets.delete(userId)
  socketStates.set(userId, 'closed')
  if (sock) {
    try {
      await sock.logout()
    } catch {
      // ignore
    }
    try {
      sock.end?.(undefined)
    } catch {
      // ignore
    }
  }
  activeQrs.delete(userId)
  activeStatuses.set(userId, { connected: false })
  messageStores.delete(userId)

  const userSessionDir = path.join(SESSIONS_DIR, `user_${userId}`)
  if (fs.existsSync(userSessionDir)) {
    try {
      fs.rmSync(userSessionDir, { recursive: true, force: true })
    } catch {
      // ignore
    }
  }
}

function formatTargetJid(targetNumber: string): string {
  const trimmed = targetNumber.trim()
  if (trimmed.includes('@')) return trimmed
  let digits = trimmed.replace(/\D/g, '')
  if (digits.length === 10) {
    digits = `91${digits}`
  } else if (digits.length === 11 && digits.startsWith('0')) {
    digits = `91${digits.slice(1)}`
  }
  return `${digits}@s.whatsapp.net`
}

async function logWhatsAppMessage(params: {
  userId: string
  recipientNumber: string
  recipientName?: string
  jid?: string
  message: string
  source?: string
  status: 'SENT' | 'FAILED'
  errorMessage?: string
}) {
  try {
    const numericUserId = Number(params.userId)
    if (!numericUserId || isNaN(numericUserId)) return
    await WhatsAppMessageLogSchema.create({
      user_id: numericUserId,
      recipient_name: params.recipientName || null,
      recipient_number: params.recipientNumber,
      jid: params.jid || null,
      message: params.message,
      source: params.source || 'DIRECT',
      status: params.status,
      error_message: params.errorMessage || null
    })
  } catch (err) {
    logger.error(__filename, 'logWhatsAppMessage', '', 'Failed to persist WhatsApp message log', err)
  }
}

export async function sendWhatsAppMessage(
  userId: string,
  targetNumber: string,
  message: string,
  meta?: { source?: string; recipientName?: string }
) {
  const cleanNumber = formatTargetJid(targetNumber)

  let sock = activeSockets.get(userId)
  let status = activeStatuses.get(userId)

  // Socket missing after server restart but creds exist on disk -> auto-restore
  if ((!sock || !status?.connected) && hasRegisteredSession(userId)) {
    const sessionDir = path.join(SESSIONS_DIR, `user_${userId}`)
    try {
      const baileys = await loadBaileys()
      await _createSocket(userId, baileys, sessionDir)
      await waitForPairing(userId, 5000)
      sock = activeSockets.get(userId)
      status = activeStatuses.get(userId)
    } catch (e) {
      logger.error(__filename, 'sendWhatsAppMessage', '', 'Auto-restore failed', e)
    }
  }

  if (sock && status?.connected) {
    try {
      try {
        await sock.presenceSubscribe?.(cleanNumber)
        await new Promise((r) => setTimeout(r, 300))
      } catch {
        // ignore
      }

      const sentMsg = await sock.sendMessage(cleanNumber, { text: message })
      if (sentMsg?.key?.id && sentMsg.message) {
        saveMessage(userId, sentMsg.key.id, sentMsg.message)
      }
      await logWhatsAppMessage({
        userId,
        recipientNumber: targetNumber.trim(),
        recipientName: meta?.recipientName,
        jid: cleanNumber,
        message,
        source: meta?.source || 'DIRECT',
        status: 'SENT'
      })
      return { success: true, mode: 'live', jid: cleanNumber }
    } catch (err: any) {
      logger.error(__filename, 'sendWhatsAppMessage', '', 'sendMessage error', err)
      const errMsg = err?.message || 'Send failed'
      await logWhatsAppMessage({
        userId,
        recipientNumber: targetNumber.trim(),
        recipientName: meta?.recipientName,
        jid: cleanNumber,
        message,
        source: meta?.source || 'DIRECT',
        status: 'FAILED',
        errorMessage: errMsg
      })
      return { success: false, mode: 'error', error: errMsg, jid: cleanNumber }
    }
  }

  const notConnectedErr = 'WhatsApp not connected. Please scan the QR code to connect.'
  await logWhatsAppMessage({
    userId,
    recipientNumber: targetNumber.trim(),
    recipientName: meta?.recipientName,
    jid: cleanNumber,
    message,
    source: meta?.source || 'DIRECT',
    status: 'FAILED',
    errorMessage: notConnectedErr
  })
  return {
    success: false,
    mode: 'not_connected',
    error: notConnectedErr,
    jid: cleanNumber
  }
}

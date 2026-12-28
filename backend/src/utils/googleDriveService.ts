import { auth as driveAuth, drive as createDriveClient, drive_v3 } from '@googleapis/drive'
import { Readable } from 'stream'
import AppSettingSchema from '../components/Backup/schema/AppSettingSchema'

const SCOPES = ['https://www.googleapis.com/auth/drive']
const REFRESH_TOKEN_SETTING_KEY = 'GOOGLE_REFRESH_TOKEN'

export const DEFAULT_FOLDER_ID = process.env.GOOGLE_DRIVE_FOLDER_ID || 'root'

let isOAuthKnownExpired = false
let cachedDbRefreshToken: string | null | undefined = undefined

async function ensureRefreshTokenLoaded(forceReload = false): Promise<string | null> {
  if (!forceReload && cachedDbRefreshToken !== undefined) {
    return cachedDbRefreshToken || process.env.GOOGLE_REFRESH_TOKEN || null
  }
  try {
    const row = await AppSettingSchema.findOne({
      where: { key: REFRESH_TOKEN_SETTING_KEY }
    })
    cachedDbRefreshToken = row?.value?.trim() || null
  } catch {
    if (cachedDbRefreshToken === undefined) cachedDbRefreshToken = null
  }
  return cachedDbRefreshToken || process.env.GOOGLE_REFRESH_TOKEN || null
}

function getOAuth2Auth(overrideRefreshToken?: string | null) {
  const refreshToken = overrideRefreshToken ?? cachedDbRefreshToken ?? process.env.GOOGLE_REFRESH_TOKEN

  if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET && refreshToken) {
    const oauth2Client = new driveAuth.OAuth2(process.env.GOOGLE_CLIENT_ID, process.env.GOOGLE_CLIENT_SECRET)
    oauth2Client.setCredentials({
      refresh_token: refreshToken
    })
    return oauth2Client
  }
  return null
}

function isOAuthAuthError(err: any): boolean {
  const errorStr = (err?.message || '') + ' ' + JSON.stringify(err?.response?.data || '')
  return errorStr.includes('invalid_grant') || errorStr.includes('Token has been expired or revoked') || err?.code === 401
}

export async function withDriveRetry<T>(operation: (drive: drive_v3.Drive) => Promise<T>): Promise<T> {
  const token = await ensureRefreshTokenLoaded()
  const oauthAuth = getOAuth2Auth(token)

  if (!oauthAuth || isOAuthKnownExpired) {
    throw new Error('Google Drive is not connected. Please login with your Google account first.')
  }

  const drive = createDriveClient({ version: 'v3', auth: oauthAuth })
  try {
    return await operation(drive)
  } catch (err: any) {
    if (isOAuthAuthError(err)) {
      isOAuthKnownExpired = true
      throw new Error('Google Drive session expired or revoked. Please login with Google Drive again.')
    }
    throw err
  }
}

export async function saveGoogleDriveRefreshToken(refreshToken: string): Promise<void> {
  const cleaned = refreshToken.trim()
  if (!cleaned) {
    throw new Error('Refresh token cannot be empty.')
  }
  const existing = await AppSettingSchema.findOne({ where: { key: REFRESH_TOKEN_SETTING_KEY } })
  if (existing) {
    await existing.update({ value: cleaned })
  } else {
    await AppSettingSchema.create({ key: REFRESH_TOKEN_SETTING_KEY, value: cleaned })
  }
  cachedDbRefreshToken = cleaned
  isOAuthKnownExpired = false
}

export async function clearGoogleDriveRefreshToken(): Promise<void> {
  await AppSettingSchema.destroy({ where: { key: REFRESH_TOKEN_SETTING_KEY } })
  cachedDbRefreshToken = null
  isOAuthKnownExpired = false
}

export function buildGoogleDriveAuthUrl(redirectUri: string, state: string): string {
  if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) {
    throw new Error('GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET are not configured on the server.')
  }
  const oauth2Client = new driveAuth.OAuth2(process.env.GOOGLE_CLIENT_ID, process.env.GOOGLE_CLIENT_SECRET, redirectUri)
  return oauth2Client.generateAuthUrl({
    access_type: 'offline',
    prompt: 'consent',
    scope: SCOPES,
    state
  })
}

export async function exchangeGoogleDriveCode(code: string, redirectUri: string): Promise<{ email?: string; refreshTokenSaved: boolean }> {
  if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) {
    throw new Error('GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET are not configured on the server.')
  }
  const oauth2Client = new driveAuth.OAuth2(process.env.GOOGLE_CLIENT_ID, process.env.GOOGLE_CLIENT_SECRET, redirectUri)
  const { tokens } = await oauth2Client.getToken(code)
  if (!tokens.refresh_token) {
    throw new Error('Google did not return a refresh_token. Try revoking previous app access at https://myaccount.google.com/permissions and authorizing again.')
  }
  await saveGoogleDriveRefreshToken(tokens.refresh_token)

  let email: string | undefined
  try {
    oauth2Client.setCredentials(tokens)
    const drive = createDriveClient({ version: 'v3', auth: oauth2Client })
    const about = await drive.about.get({ fields: 'user(emailAddress)' })
    email = about.data.user?.emailAddress || undefined
  } catch {
    // ignore
  }

  return { email, refreshTokenSaved: true }
}

export async function getGoogleDriveAuthStatus(): Promise<{
  hasOAuthClient: boolean
  hasRefreshToken: boolean
  oauthValid: boolean
  connectedEmail?: string
  oauthError?: string
  folderId: string
}> {
  const effectiveRefreshToken = await ensureRefreshTokenLoaded(true)
  const hasOAuthClient = !!(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET)
  const hasRefreshToken = !!effectiveRefreshToken

  let oauthValid = false
  let connectedEmail: string | undefined
  let oauthError: string | undefined

  if (hasOAuthClient && effectiveRefreshToken) {
    try {
      const oauth2Client = getOAuth2Auth(effectiveRefreshToken)!
      const drive = createDriveClient({ version: 'v3', auth: oauth2Client })
      const about = await drive.about.get({ fields: 'user(emailAddress)' })
      oauthValid = true
      connectedEmail = about.data.user?.emailAddress || undefined
      isOAuthKnownExpired = false
    } catch (err: any) {
      oauthValid = false
      isOAuthKnownExpired = true
      const payload = err?.response?.data
      const rawErr = payload?.error_description || (typeof payload?.error === 'string' ? payload.error : payload?.error?.message) || err?.message
      oauthError = typeof rawErr === 'string' ? rawErr : 'OAuth token expired or revoked'
    }
  } else if (!hasOAuthClient) {
    oauthError = 'GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET not configured'
  } else {
    oauthError = 'Not connected. Click Login with Google Drive.'
  }

  return {
    hasOAuthClient,
    hasRefreshToken,
    oauthValid,
    connectedEmail,
    oauthError,
    folderId: DEFAULT_FOLDER_ID
  }
}

export interface UploadResult {
  fileId: string
  fileName: string
  webViewLink?: string
  webContentLink?: string
  mimeType?: string
  size?: number
}

export async function uploadFileToDrive(fileName: string, mimeType: string, buffer: Buffer, folderId: string = DEFAULT_FOLDER_ID): Promise<UploadResult> {
  return withDriveRetry(async (drive) => {
    const stream = Readable.from(buffer)
    const response = await drive.files.create({
      requestBody: {
        name: fileName,
        parents: folderId === 'root' ? undefined : [folderId]
      },
      media: {
        mimeType,
        body: stream
      },
      fields: 'id, name, webViewLink, webContentLink, mimeType, size',
      supportsAllDrives: true
    })

    const data = response.data
    if (!data.id) {
      throw new Error('Google Drive upload failed: No file ID returned')
    }

    return {
      fileId: data.id,
      fileName: data.name || fileName,
      webViewLink: data.webViewLink || undefined,
      webContentLink: data.webContentLink || undefined,
      mimeType: data.mimeType || mimeType,
      size: data.size ? parseInt(data.size, 10) : buffer.length
    }
  })
}

export async function getDriveFileBuffer(fileId: string): Promise<Buffer> {
  return withDriveRetry(async (drive) => {
    const response = await drive.files.get({ fileId, alt: 'media', supportsAllDrives: true }, { responseType: 'arraybuffer' })
    return Buffer.from(response.data as ArrayBuffer)
  })
}

export async function deleteDriveFile(fileId: string): Promise<boolean> {
  return withDriveRetry(async (drive) => {
    try {
      await drive.files.delete({ fileId, supportsAllDrives: true })
      return true
    } catch {
      return false
    }
  })
}

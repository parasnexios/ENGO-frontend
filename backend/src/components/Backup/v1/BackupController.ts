import STATUS_CODES from 'http-status-codes'
import jwt from 'jsonwebtoken'
import { CustomRequest, CustomResponse } from '../../../environment'
import { createResponse } from '../../../utils/helper'
import { logger } from '../../../utils/logger'
import { performDatabaseBackup, listDbBackups, restoreDatabaseFromBackup } from '../../../utils/backupService'
import {
  buildGoogleDriveAuthUrl,
  exchangeGoogleDriveCode,
  getGoogleDriveAuthStatus,
  saveGoogleDriveRefreshToken,
  clearGoogleDriveRefreshToken
} from '../../../utils/googleDriveService'

class BackupController {
  private getJwtSecret(): string {
    return process.env.JWT_SECRET || 'engo-secret'
  }

  async googleDriveCallback(req: CustomRequest, res: CustomResponse) {
    const code = typeof req.query.code === 'string' ? req.query.code : ''
    const stateToken = typeof req.query.state === 'string' ? req.query.state : ''
    const oauthError = typeof req.query.error === 'string' ? req.query.error : ''

    if (oauthError) {
      return res.status(400).send(`<h3>Google Drive Authorization Failed</h3><p>${oauthError}</p><p>You can close this window.</p>`)
    }

    if (!code || !stateToken) {
      return res.status(400).send('<h3>Missing authorization code or state parameter.</h3>')
    }

    try {
      const decoded = jwt.verify(stateToken, this.getJwtSecret()) as any
      if (decoded?.purpose !== 'engo_gdrive_oauth' || !decoded?.redirectUri) {
        return res.status(403).send('<h3>Invalid OAuth state.</h3>')
      }

      const result = await exchangeGoogleDriveCode(code, decoded.redirectUri)
      const returnUrl = decoded.returnUrl as string | undefined

      if (returnUrl) {
        const sep = returnUrl.includes('?') ? '&' : '?'
        return res.redirect(`${returnUrl}${sep}drive=connected`)
      }

      return res.send(`
        <html>
          <body style="font-family:sans-serif;background:#0f172a;color:#fff;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;">
            <div style="text-align:center;padding:24px;border:1px solid #334155;border-radius:16px;background:#1e293b;">
              <h2 style="color:#34d399;">Google Drive Connected!</h2>
              <p>${result.email ? `Authorized as <b>${result.email}</b>.` : 'Refresh token saved securely.'}</p>
              <p style="color:#94a3b8;font-size:13px;">You can close this window and return to ENGO.</p>
              <script>setTimeout(() => window.close(), 1500);</script>
            </div>
          </body>
        </html>
      `)
    } catch (error: any) {
      logger.error(__filename, 'googleDriveCallback', '', 'Google Drive OAuth callback error', error)
      return res.status(500).send(`<h3>Failed to connect Google Drive</h3><p>${error?.message || 'Unknown error'}</p>`)
    }
  }

  async getGoogleDriveStatus(req: CustomRequest, res: CustomResponse) {
    try {
      const status = await getGoogleDriveAuthStatus()
      return createResponse(res, STATUS_CODES.OK, 'Google Drive status fetched successfully.', status)
    } catch (error: any) {
      logger.error(__filename, 'getGoogleDriveStatus', '', 'Google Drive status error', error)
      return createResponse(res, STATUS_CODES.INTERNAL_SERVER_ERROR, error?.message || 'Failed to check Google Drive status.')
    }
  }

  async getGoogleDriveAuthUrl(req: CustomRequest, res: CustomResponse) {
    try {
      const proto = (req.headers['x-forwarded-proto'] as string)?.split(',')[0] || req.protocol
      const host = (req.headers['x-forwarded-host'] as string)?.split(',')[0] || req.get('host')
      const defaultRedirectUri = `${proto}://${host}${req.baseUrl}/google-drive/callback`

      const redirectUri = typeof req.query.redirectUri === 'string' && req.query.redirectUri.trim() ? req.query.redirectUri.trim() : defaultRedirectUri
      const returnUrl = typeof req.query.returnUrl === 'string' && req.query.returnUrl.trim() ? req.query.returnUrl.trim() : undefined

      const state = jwt.sign(
        { purpose: 'engo_gdrive_oauth', redirectUri, returnUrl, userId: req.user?.userId },
        this.getJwtSecret(),
        { expiresIn: '15m' }
      )

      const authUrl = buildGoogleDriveAuthUrl(redirectUri, state)
      return createResponse(res, STATUS_CODES.OK, 'Google Drive auth URL generated.', { authUrl, redirectUri })
    } catch (error: any) {
      logger.error(__filename, 'getGoogleDriveAuthUrl', '', 'Google Drive auth-url error', error)
      return createResponse(res, STATUS_CODES.INTERNAL_SERVER_ERROR, error?.message || 'Failed to generate Google Drive auth URL.')
    }
  }

  async saveGoogleDriveToken(req: CustomRequest, res: CustomResponse) {
    try {
      const { refreshToken, code, redirectUri } = req.body || {}
      if (refreshToken && typeof refreshToken === 'string') {
        await saveGoogleDriveRefreshToken(refreshToken)
        const status = await getGoogleDriveAuthStatus()
        if (!status.oauthValid) {
          return createResponse(res, STATUS_CODES.BAD_REQUEST, status.oauthError || 'Saved refresh token failed verification.', status)
        }
        return createResponse(res, STATUS_CODES.OK, 'Google Drive refresh token updated and verified!', status)
      }

      if (code && typeof code === 'string') {
        const effectiveRedirect = redirectUri || 'https://developers.google.com/oauthplayground'
        await exchangeGoogleDriveCode(code, effectiveRedirect)
        const status = await getGoogleDriveAuthStatus()
        return createResponse(res, STATUS_CODES.OK, 'Google Drive connected via authorization code!', status)
      }

      return createResponse(res, STATUS_CODES.BAD_REQUEST, 'Provide either refreshToken or code.')
    } catch (error: any) {
      logger.error(__filename, 'saveGoogleDriveToken', '', 'Save Google Drive token error', error)
      return createResponse(res, STATUS_CODES.INTERNAL_SERVER_ERROR, error?.message || 'Failed to save Google Drive credentials.')
    }
  }

  async disconnectGoogleDrive(req: CustomRequest, res: CustomResponse) {
    try {
      await clearGoogleDriveRefreshToken()
      const status = await getGoogleDriveAuthStatus()
      return createResponse(res, STATUS_CODES.OK, 'Google Drive disconnected.', status)
    } catch (error: any) {
      logger.error(__filename, 'disconnectGoogleDrive', '', 'Disconnect Google Drive error', error)
      return createResponse(res, STATUS_CODES.INTERNAL_SERVER_ERROR, error?.message || 'Failed to disconnect Google Drive.')
    }
  }

  async backupNow(req: CustomRequest, res: CustomResponse) {
    try {
      const result = await performDatabaseBackup()
      return createResponse(res, STATUS_CODES.OK, 'Database backup created and uploaded to Google Drive!', result)
    } catch (error: any) {
      logger.error(__filename, 'backupNow', '', 'Manual backup error', error)
      return createResponse(res, STATUS_CODES.INTERNAL_SERVER_ERROR, error?.message || 'Failed to perform database backup.')
    }
  }

  async listBackups(req: CustomRequest, res: CustomResponse) {
    try {
      const backups = await listDbBackups()
      return createResponse(res, STATUS_CODES.OK, 'Google Drive backups fetched successfully.', backups)
    } catch (error: any) {
      logger.error(__filename, 'listBackups', '', 'List backups error', error)
      return createResponse(res, STATUS_CODES.INTERNAL_SERVER_ERROR, error?.message || 'Failed to list backups.')
    }
  }

  async restoreBackup(req: CustomRequest, res: CustomResponse) {
    try {
      const fileId = String(req.params.fileId || '')
      if (!fileId) {
        return createResponse(res, STATUS_CODES.BAD_REQUEST, 'fileId parameter is required.')
      }
      const result = await restoreDatabaseFromBackup(fileId)
      return createResponse(res, STATUS_CODES.OK, result.message, result)
    } catch (error: any) {
      logger.error(__filename, 'restoreBackup', '', 'Database restore error', error)
      return createResponse(res, STATUS_CODES.INTERNAL_SERVER_ERROR, error?.message || 'Failed to restore database backup.')
    }
  }
}

export default new BackupController()

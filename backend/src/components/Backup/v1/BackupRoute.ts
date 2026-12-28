import { Request, Response, Router } from 'express'
import authorization from '../../../middlewares/authorization'
import { USER_ROLE } from '../../../utils/constants'
import BackupController from './BackupController'

const router = Router()
const adminOnly = [authorization.isProtectedRouteAuthorized, authorization.requireRole(USER_ROLE.ADMIN)]

// Public OAuth callback (authenticated via signed JWT state)
router.get('/google-drive/callback', (req: Request, res: Response) => BackupController.googleDriveCallback(req, res))

// Admin-only Google Drive & DB Backup/Restore endpoints
router.get('/google-drive/status', adminOnly, (req: Request, res: Response) => BackupController.getGoogleDriveStatus(req, res))
router.get('/google-drive/auth-url', adminOnly, (req: Request, res: Response) => BackupController.getGoogleDriveAuthUrl(req, res))
router.post('/google-drive/token', adminOnly, (req: Request, res: Response) => BackupController.saveGoogleDriveToken(req, res))
router.post('/google-drive/disconnect', adminOnly, (req: Request, res: Response) => BackupController.disconnectGoogleDrive(req, res))
router.post('/backup-now', adminOnly, (req: Request, res: Response) => BackupController.backupNow(req, res))
router.get('/list', adminOnly, (req: Request, res: Response) => BackupController.listBackups(req, res))
router.post('/restore/:fileId', adminOnly, (req: Request, res: Response) => BackupController.restoreBackup(req, res))

export default router

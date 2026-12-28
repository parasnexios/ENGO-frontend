import cron from 'node-cron'
import { logger } from '../utils/logger'
import { getGoogleDriveAuthStatus } from '../utils/googleDriveService'
import { performDatabaseBackup } from '../utils/backupService'

export const startBackupCronJob = () => {
  // Run daily at 2:00 AM IST
  cron.schedule(
    '0 2 * * *',
    async () => {
      try {
        const status = await getGoogleDriveAuthStatus()
        if (!status.oauthValid) {
          logger.info(__filename, 'startBackupCronJob', '', 'Skipping daily auto-backup: Google Drive is not connected')
          return
        }

        const result = await performDatabaseBackup()
        logger.info(
          __filename,
          'startBackupCronJob',
          '',
          `Daily auto-backup uploaded: ${result.fileName} (cleaned ${result.cleanedCount} old backup(s))`
        )
      } catch (error) {
        logger.error(__filename, 'startBackupCronJob', '', 'Daily auto-backup failed', error)
      }
    },
    { timezone: 'Asia/Kolkata' }
  )
}

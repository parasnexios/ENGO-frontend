// Must run before any other import - dbConfig (pulled in transitively by every
// component's schema) reads DB_* from process.env at module-load time, so .env
// has to be loaded first regardless of how this process was launched
// (npm run dev:node, npm start, Docker, etc.)
import 'dotenv/config'

import { Server } from 'http'
import { logger } from './utils/logger'

/**
 * Load App
 */
import app from './app'
import sequelize from './utils/dbConfig'
import { CURRENT_API_VERSION, NIVARAN_URL } from './utils/constants'
import { startGreetingCronJob } from './jobs/greetingCron'
import { startBackupCronJob } from './jobs/backupCron'
import { restoreAllSessions } from './utils/whatsappService'

let server: Server
const port: number = Number(process.env.PORT) || 3000
;(async () => {
  try {
    await sequelize.authenticate()
    logger.info(__filename, '', '', `DB Connection has been established successfully`, ``)

    server = app.listen(port, async () => {
      logger.info(__filename, '', '', `Server is running on ${port}`, ``)
      logger.info(__filename, '', `Api Doc Url`, `${process.env.API_BASE_URL}${NIVARAN_URL}/${CURRENT_API_VERSION}/docs`)
    })

    startGreetingCronJob()
    startBackupCronJob()
    restoreAllSessions().catch((err) => {
      logger.error(__filename, 'restoreAllSessions', '', 'Failed to restore WhatsApp sessions', err)
    })
  } catch (err) {
    logger.error(__filename, '', '', `Unable to connect to the server`, err)
    process.exit(1)
  }
})()

const exitHandler = (eventType: string) => {
  logger.info(__filename, 'Server', '', `Closing http server.`, eventType)
  server.close(() => {
    logger.info(__filename, 'Server', '', `Http server closed.`, '')
    // sequelize.close()
    process.exit(1)
  })
}

// unhandled promise rejections
process.on('unhandledRejection', (promise) => {
  console.error('Promise Rejection ( Unhandled ):', promise)
})
;[`exit`, `SIGINT`, `SIGUSR1`, `SIGUSR2`, `uncaughtException`, `SIGTERM`].forEach((eventType) => {
  process.on(eventType, exitHandler.bind(null, eventType))
})

import cron from 'node-cron'
import { logger } from '../utils/logger'
import greetingHelper from '../components/Greeting/v1/GreetingHelper'

export const startGreetingCronJob = () => {
  // Run daily at midnight (00:00)
  cron.schedule('0 0 * * *', async () => {
    try {
      const logs = await greetingHelper.processDailyGreetings()
      logger.info(__filename, 'startGreetingCronJob', '', `Daily automated greetings processed for ${logs.length} donors`)
    } catch (error) {
      logger.error(__filename, 'startGreetingCronJob', '', 'Daily automated greetings job failed', error)
    }
  })
}

import { logger } from '../../../utils/logger'
import { notificationModel } from '../model'

class NotificationHelper {
  /**
   * @description fire-and-forget notification log. Never throws - a failed
   * notification send should not fail the calling flow, but it's always logged.
   */
  async log({
    channel,
    to_address,
    template_name,
    status,
    payload
  }: {
    channel: 'sms' | 'email'
    to_address: string
    template_name: string
    status: 'sent' | 'failed'
    payload?: object
  }) {
    try {
      await notificationModel.addOne({
        channel,
        to_address,
        template_name,
        status,
        payload: payload || {}
      })
    } catch (error) {
      logger.error(__filename, 'log', '', 'Failed to write notification log', error)
    }
  }
}

export default new NotificationHelper()

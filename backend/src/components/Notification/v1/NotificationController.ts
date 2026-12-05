import STATUS_CODES from 'http-status-codes'
import { CustomRequest, CustomResponse, Pager } from '../../../environment'

import { DEFAULT_PAGE, RECORDS_PER_PAGE } from '../../../utils/constants'
import CustomError from '../../../utils/customError'
import { createResponse, getDefaultSortOrder, handleHTTPError } from '../../../utils/helper'
import { logger } from '../../../utils/logger'
import { notificationModel } from '../model'

class NotificationController {
  /**
   * @description read-only log of every notification attempt (sms/email)
   */
  async getNotificationList(req: CustomRequest, res: CustomResponse) {
    try {
      let { page, records_per_page, sort_order }: any = req.query
      const { show_all, channel, status }: any = req.query

      sort_order = getDefaultSortOrder(sort_order)
      page = page ? +page : DEFAULT_PAGE
      records_per_page = records_per_page ? +records_per_page : RECORDS_PER_PAGE
      const other = {
        order: [['created_at', sort_order]],
        offset: !show_all ? (page - 1) * records_per_page : undefined,
        limit: !show_all ? records_per_page : undefined
      }
      const condition: any = {}
      if (channel) condition.channel = channel
      if (status) condition.status = status

      const { count, rows } = await notificationModel.findAndCountAll({
        count: !show_all,
        condition,
        attributes: ['notification_id', 'channel', 'to_address', 'template_name', 'status', 'payload', 'created_at'],
        other
      })

      const pager: Pager | object = show_all
        ? {}
        : {
            sort_order,
            page,
            records_per_page,
            filtered_records: rows.length,
            total_records: count
          }

      return createResponse(res, STATUS_CODES.OK, res.__('NOTIFICATION.LIST'), { data: rows }, pager)
    } catch (error) {
      logger.error(__filename, 'getNotificationList', req.custom.request_uuid, res.__('NOTIFICATION.LIST'), error)
      handleHTTPError({ error, res })
    }
  }

  async getNotificationDetail(req: CustomRequest, res: CustomResponse) {
    try {
      const { notification_id } = req.query
      const notificationDetail = await notificationModel.findOne({
        condition: { notification_id },
        attributes: ['notification_id', 'channel', 'to_address', 'template_name', 'status', 'payload', 'created_at']
      })
      if (!notificationDetail) {
        throw new CustomError('NOTIFICATION.NOT_EXIST')
      }

      return createResponse(res, STATUS_CODES.OK, res.__('NOTIFICATION.DETAILS'), { data: notificationDetail })
    } catch (error) {
      logger.error(__filename, 'getNotificationDetail', req.custom.request_uuid, res.__('NOTIFICATION.DETAILS'), error)
      handleHTTPError({ error, res })
    }
  }
}

export default new NotificationController()

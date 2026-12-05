import STATUS_CODES from 'http-status-codes'
import { Sequelize, Op } from 'sequelize'
import { CustomRequest, CustomResponse } from '../../../environment'
import { createResponse } from '../../../utils/helper'
import { logger } from '../../../utils/logger'
import { donorModel } from '../../Donor/model'
import { donorCategoryModel } from '../../DonorCategory/model'
import { eventModel } from '../../Event/model'

class DashboardController {
  async getMetrics(req: CustomRequest, res: CustomResponse) {
    try {
      const todayMonth = new Date().getMonth() + 1
      const todayDay = new Date().getDate()

      const totalDonors = await donorModel.count({ condition: { is_active: true } })
      const totalCategories = await donorCategoryModel.count({ condition: { is_active: true } })
      const activeEvents = await eventModel.count({ condition: { is_active: true, status: 'UPCOMING' } })

      const todaysBirthdays = await donorModel.count({
        condition: {
          is_active: true,
          [Op.and]: [Sequelize.where(Sequelize.literal('EXTRACT(MONTH FROM dob)'), todayMonth), Sequelize.where(Sequelize.literal('EXTRACT(DAY FROM dob)'), todayDay)]
        }
      })

      const todaysAnniversaries = await donorModel.count({
        condition: {
          is_active: true,
          [Op.and]: [
            Sequelize.where(Sequelize.literal('EXTRACT(MONTH FROM anniversary_date)'), todayMonth),
            Sequelize.where(Sequelize.literal('EXTRACT(DAY FROM anniversary_date)'), todayDay)
          ]
        }
      })

      const recentDonors = await donorModel.findAndCountAll({
        condition: { is_active: true },
        other: { limit: 5, order: [['created_at', 'DESC']] },
        count: false
      })

      const upcomingEvents = await eventModel.findAndCountAll({
        condition: { is_active: true, status: 'UPCOMING' },
        other: { limit: 5, order: [['event_date', 'ASC']] },
        count: false
      })

      return createResponse(res, STATUS_CODES.OK, 'Dashboard metrics fetched successfully.', {
        totalDonors,
        totalCategories,
        activeEvents,
        todaysBirthdays,
        todaysAnniversaries,
        recentDonors: recentDonors.rows,
        upcomingEvents: upcomingEvents.rows
      })
    } catch (error: any) {
      logger.error(__filename, 'getMetrics', '', 'Error fetching dashboard metrics', error)
      return createResponse(res, STATUS_CODES.INTERNAL_SERVER_ERROR, 'Failed to fetch dashboard metrics.')
    }
  }
}

export default new DashboardController()

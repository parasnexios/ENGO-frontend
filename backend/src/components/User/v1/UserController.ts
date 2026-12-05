import STATUS_CODES from 'http-status-codes'
import { CustomRequest, CustomResponse, Pager } from '../../../environment'

import sequelize from '../../../utils/dbConfig'
import { DEFAULT_PAGE, RECORDS_PER_PAGE } from '../../../utils/constants'
import CustomError from '../../../utils/customError'
import { createResponse, getDefaultSortOrder, handleHTTPError } from '../../../utils/helper'
import { logger } from '../../../utils/logger'
import ServiceError from '../../../utils/serviceError'
import { userModel } from '../model'
import helperObj from './UserHelper'

class UserController {
  async getUserList(req: CustomRequest, res: CustomResponse) {
    try {
      let { page, records_per_page, sort_order }: any = req.query
      const { search, sort_by, show_all }: any = req.query

      const allowFields = ['name', 'email', 'role']

      sort_order = getDefaultSortOrder(sort_order)
      const { orderBy, sortField } = await helperObj.getOrderSequelize(sort_by, sort_order)
      page = page ? +page : DEFAULT_PAGE
      records_per_page = records_per_page ? +records_per_page : RECORDS_PER_PAGE
      const other = {
        order: orderBy,
        offset: !show_all ? (page - 1) * records_per_page : undefined,
        limit: !show_all ? records_per_page : undefined,
        subQuery: false
      }
      let condition: any = {}

      if (search) {
        const filters = JSON.parse(search)
        condition = helperObj.filters(condition, filters, allowFields)
      }

      const { count, rows } = await userModel.findAndCountAll({
        count: !show_all,
        condition,
        attributes: ['user_id', 'name', 'email', 'role', 'is_active', 'created_at'],
        other
      })

      const pager: Pager | object = show_all
        ? {}
        : {
            sort_order,
            page,
            records_per_page,
            sort_field: sortField,
            filtered_records: rows.length,
            total_records: count
          }

      return createResponse(res, STATUS_CODES.OK, res.__('USER.LIST'), { data: rows }, pager)
    } catch (error) {
      logger.error(__filename, 'getUserList', req.custom.request_uuid, res.__('USER.LIST'), error)
      handleHTTPError({ error, res })
    }
  }

  /**
   * @description get user detail
   * @param req
   * @param res
   */
  async getUserDetail(req: CustomRequest, res: CustomResponse) {
    try {
      const { user_id } = req.query
      const condition = { user_id }
      const userDetail = await userModel.findOne({
        condition,
        attributes: ['user_id', 'name', 'email', 'role', 'is_active', 'created_at']
      })
      if (!userDetail) {
        throw new CustomError('USER.NOT_EXIST')
      }

      const resObj = {
        data: userDetail
      }

      return createResponse(res, STATUS_CODES.OK, res.__('USER.DETAILS'), resObj)
    } catch (error) {
      logger.error(__filename, 'getUserDetail', req.custom.request_uuid, res.__('USER.DETAILS'), error)
      handleHTTPError({ error, res })
    }
  }

  /**
   * @description create user
   * @param req
   * @param res
   */
  async createUser(req: CustomRequest, res: CustomResponse) {
    try {
      const { name, email, password, role, is_active } = req.body

      const transaction = await sequelize.transaction()

      try {
        try {
          await helperObj.createUser({
            userObj: {
              name,
              email,
              password,
              role,
              is_active
            },
            transaction
          })
        } catch (error: any) {
          if (!(error instanceof ServiceError)) {
            throw error
          }
          switch (error.error) {
            case 'USER_ALREADY_EXIST':
              throw new CustomError(['USER.ALREADY_EXISTS'])
            default:
              throw error
          }
        }

        await transaction.commit()
      } catch (error) {
        await transaction.rollback()
        throw error
      }
      return createResponse(res, STATUS_CODES.OK, res.__('USER.CREATE'))
    } catch (error) {
      logger.error(__filename, 'createUser', req.custom.request_uuid, 'Error during create user', error)
      handleHTTPError({ error, res })
    }
  }

  async updateUser(req: CustomRequest, res: CustomResponse) {
    try {
      const { name, email, password, role, is_active } = req.body
      const { user_id }: any = req.query

      const transaction = await sequelize.transaction()

      try {
        try {
          await helperObj.updateUser({
            updateObj: {
              name,
              email,
              password,
              role,
              is_active
            },
            transaction,
            user_id
          })
        } catch (error: any) {
          if (!(error instanceof ServiceError)) {
            throw error
          }

          switch (error.error) {
            case 'USER_NOT_EXIST':
              throw new CustomError(['USER.NOT_EXIST'])
            case 'USER_ALREADY_EXIST':
              throw new CustomError(['USER.ALREADY_EXISTS'])
            default:
              throw error
          }
        }

        await transaction.commit()
      } catch (error) {
        await transaction.rollback()
        throw error
      }
      return createResponse(res, STATUS_CODES.OK, res.__('USER.UPDATE'))
    } catch (error) {
      logger.error(__filename, 'updateUser', req.custom.request_uuid, 'Error during update user', error)
      handleHTTPError({ error, res })
    }
  }

  async deleteUser(req: CustomRequest, res: CustomResponse) {
    try {
      const { user_id } = req.query
      const condition = { user_id }

      await userModel.delete(condition)

      return createResponse(res, STATUS_CODES.OK, res.__('USER.DELETE'))
    } catch (error) {
      logger.error(__filename, 'deleteUser', req.custom.request_uuid, 'Error during delete user', error)
      handleHTTPError({ error, res })
    }
  }
}

export default new UserController()

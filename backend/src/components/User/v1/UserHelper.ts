import bcrypt from 'bcryptjs'
import { Op, Transaction } from 'sequelize'
import { Order } from '../../../environment'
import { logger } from '../../../utils/logger'
import ServiceError from '../../../utils/serviceError'
import { isNullish } from '../../../utils/validator/customValidations'
import { userModel } from '../model'

const SALT_ROUNDS = 10

class UserHelper {
  /**
   * @description Get user list filters
   * @param condition
   * @param filters
   * @param allowFields
   */
  filters(condition: any, filters: any, allowFields: any[]) {
    for (const key in filters) {
      if (allowFields.includes(key)) {
        if (key === 'role') {
          condition[key] = filters[key]
        } else {
          condition[key] = { [Op.iLike]: '%' + filters[key] + '%' }
        }
      }
    }
    return condition
  }

  /**
   * @description Get user list order Sequelize
   * @param sortBy
   * @param sortOrder
   */
  getOrderSequelize(sortBy: string, sortOrder: string): Order {
    let orderBy = [['created_at', sortOrder]],
      sortField = 'created_at'
    if (sortBy) {
      orderBy = [[sortBy, sortOrder]]
      sortField = sortBy
    }
    return { orderBy, sortField }
  }

  async createUser({
    userObj,
    transaction
  }: {
    userObj: {
      name?: string
      email?: string
      password?: string
      role?: string
      is_active?: boolean
    }
    transaction: Transaction
  }) {
    const email = userObj.email ? String(userObj.email).trim().toLowerCase() : ''

    const existingUser = await userModel.findOne({
      condition: { email },
      attributes: ['user_id'],
      other: { raw: true }
    })

    if (existingUser) {
      throw new ServiceError('USER_ALREADY_EXIST')
    }

    const hashedPassword = await bcrypt.hash(String(userObj.password), SALT_ROUNDS)

    const created = await userModel.addOne(
      {
        name: userObj.name,
        email,
        password: hashedPassword,
        role: userObj.role,
        is_active: userObj.is_active
      },
      transaction
    )

    return created
  }

  async updateUser({
    updateObj,
    transaction,
    user_id
  }: {
    updateObj: {
      name?: string
      email?: string
      password?: string
      role?: string
      is_active?: boolean
      [key: string]: any
    }
    transaction: Transaction
    user_id: string
  }) {
    try {
      const validationPromises: Promise<any>[] = []

      validationPromises.push(
        (async () => {
          const userDetail = await userModel.findOne({
            condition: { user_id },
            attributes: ['user_id'],
            other: { raw: true }
          })

          if (!userDetail) {
            throw new ServiceError('USER_NOT_EXIST')
          }
        })()
      )

      if (updateObj.email) {
        const email = String(updateObj.email).trim().toLowerCase()
        validationPromises.push(
          (async () => {
            const existingUser = await userModel.findOne({
              condition: {
                email,
                user_id: { [Op.ne]: user_id }
              },
              attributes: ['user_id'],
              other: { raw: true }
            })

            if (existingUser) {
              throw new ServiceError('USER_ALREADY_EXIST')
            }
          })()
        )
      }

      await Promise.all(validationPromises)

      const updateUserObj: any = {}

      for (const key of Object.keys(updateObj)) {
        if (!isNullish(updateObj[key])) {
          switch (key) {
            case 'email':
              updateUserObj[key] = String(updateObj[key]).trim().toLowerCase()
              break
            case 'password':
              updateUserObj[key] = await bcrypt.hash(String(updateObj[key]), SALT_ROUNDS)
              break
            case 'name':
            case 'role':
            case 'is_active':
              updateUserObj[key] = updateObj[key]
              break
            default:
              break
          }
        }
      }

      await userModel.update(updateUserObj, { user_id }, transaction)
    } catch (error) {
      logger.error(__filename, 'updateUser', '', 'update user function error', error)
      throw error
    }
  }
}

export default new UserHelper()

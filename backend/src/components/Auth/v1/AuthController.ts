import bcrypt from 'bcryptjs'
import STATUS_CODES from 'http-status-codes'
import { CustomRequest, CustomResponse } from '../../../environment'
import CustomError from '../../../utils/customError'
import { createResponse, handleHTTPError } from '../../../utils/helper'
import { logger } from '../../../utils/logger'
import { signToken } from '../../../utils/jwt'
import { userModel } from '../../User/model'

const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.ENV === 'prod',
  sameSite: 'lax' as const,
  maxAge: 7 * 24 * 60 * 60 * 1000
}

class AuthController {
  /**
   * @description authenticate a user by email/password and issue a JWT
   * @param req
   * @param res
   */
  async login(req: CustomRequest, res: CustomResponse) {
    try {
      const { email, password } = req.body

      const user: any = await userModel.findOne({
        condition: { email: String(email).trim().toLowerCase() },
        attributes: ['user_id', 'name', 'email', 'password', 'role', 'is_active'],
        other: { raw: true }
      })

      if (!user || !user.is_active) {
        throw new CustomError('AUTH.INVALID_CREDENTIALS')
      }

      const isPasswordValid = await bcrypt.compare(String(password), user.password)
      if (!isPasswordValid) {
        throw new CustomError('AUTH.INVALID_CREDENTIALS')
      }

      const token = signToken({
        user_id: user.user_id,
        email: user.email,
        role: user.role
      })

      res.cookie('token', token, COOKIE_OPTIONS)

      return createResponse(res, STATUS_CODES.OK, res.__('AUTH.LOGIN'), {
        data: {
          token,
          user: {
            user_id: user.user_id,
            name: user.name,
            email: user.email,
            role: user.role
          }
        }
      })
    } catch (error) {
      logger.error(__filename, 'login', req.custom.request_uuid, 'Error during login', error)
      handleHTTPError({ error, res })
    }
  }

  /**
   * @description clear the auth cookie
   * @param req
   * @param res
   */
  async logout(req: CustomRequest, res: CustomResponse) {
    try {
      res.clearCookie('token', COOKIE_OPTIONS)
      return createResponse(res, STATUS_CODES.OK, res.__('AUTH.LOGOUT'))
    } catch (error) {
      logger.error(__filename, 'logout', req.custom.request_uuid, 'Error during logout', error)
      handleHTTPError({ error, res })
    }
  }

  /**
   * @description return the currently authenticated user
   * @param req
   * @param res
   */
  async me(req: CustomRequest, res: CustomResponse) {
    try {
      const userDetail = await userModel.findOne({
        condition: { user_id: req.custom.user_id },
        attributes: ['user_id', 'name', 'email', 'role', 'is_active', 'created_at']
      })

      if (!userDetail) {
        throw new CustomError('USER.NOT_EXIST')
      }

      return createResponse(res, STATUS_CODES.OK, res.__('AUTH.ME'), { data: userDetail })
    } catch (error) {
      logger.error(__filename, 'me', req.custom.request_uuid, 'Error fetching current user', error)
      handleHTTPError({ error, res })
    }
  }
}

export default new AuthController()

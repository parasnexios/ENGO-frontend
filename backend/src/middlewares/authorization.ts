import { NextFunction } from 'express'
import STATUS_CODES from 'http-status-codes'
import { CustomRequest, CustomResponse } from '../environment'
import { createResponse } from '../utils/helper'
import { logger } from '../utils/logger'
import { verifyToken } from '../utils/jwt'

class Authorization {
  /**
   * @description Extracts the JWT from the `token` cookie or an `Authorization: Bearer <token>`
   * header, verifies it and attaches the decoded user onto req.user / req.custom.
   * @param {Object} req
   * @param {Object} res
   * @param {Object} next
   */
  isProtectedRouteAuthorized(req: CustomRequest, res: CustomResponse, next: NextFunction) {
    try {
      const { authorization } = req.headers
      const bearerToken = authorization && authorization.startsWith('Bearer ') ? authorization.slice(7) : undefined
      const token = bearerToken || (req as any).cookies?.token

      if (!token) {
        return createResponse(res, STATUS_CODES.UNAUTHORIZED, 'Authorization Token is required.')
      }

      const payload = verifyToken(token)

      req.user = {
        userId: payload.user_id,
        email: payload.email,
        roles: [payload.role]
      }
      req.custom.user_id = payload.user_id
      req.custom.email = payload.email
      req.custom.roles = payload.role

      next()
    } catch (err: any) {
      logger.error(__filename, 'isProtectedRouteAuthorized', '', 'Authorization error', err)
      return createResponse(res, STATUS_CODES.UNAUTHORIZED, 'Invalid or expired token.')
    }
  }

  /**
   * @description Restricts a route to the given roles. Must run after isProtectedRouteAuthorized
   * so req.user.roles is populated.
   * @param {...string} roles
   */
  requireRole(...roles: string[]) {
    return (req: CustomRequest, res: CustomResponse, next: NextFunction) => {
      const userRole = req.user?.roles?.[0]
      if (!userRole || !roles.includes(userRole)) {
        return createResponse(res, STATUS_CODES.FORBIDDEN, "You don't have permission for this module.")
      }
      next()
    }
  }
}

const middlewareObj = new Authorization()
export default middlewareObj

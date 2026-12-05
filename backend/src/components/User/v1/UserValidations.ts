import { NextFunction, Request, Response } from 'express'
import { createValidationResponse } from '../../../utils/helper'
import { isEmail, isEmpty, isString } from '../../../utils/validator'

const ROLES = ['ADMIN', 'CUSTOMER_CARE', 'SERVICE_ENGINEER', 'SPARE_PARTS']

class UserValidation {
  /**
   * @description Validation for user detail
   * @param req
   * @param res
   * @param next
   */
  getUserDetail(req: Request, res: Response, next: NextFunction) {
    const { user_id } = req.query
    const errors: any = {}

    if (isEmpty(user_id)) {
      errors.user_id = res.__('VALIDATIONS.required', 'user_id')
    }

    if (Object.keys(errors).length > 0) {
      createValidationResponse(res, errors)
    } else {
      next()
    }
  }

  /**
   * @description Validation for user create
   * @param req
   * @param res
   * @param next
   */
  createUser(req: Request, res: Response, next: NextFunction) {
    const { name, email, password, role }: any = req.body
    const errors: any = {}

    if (isEmpty(name)) {
      errors.name = req.__('VALIDATIONS.required', 'name')
    } else if (isEmpty(email)) {
      errors.email = req.__('VALIDATIONS.required', 'email')
    } else if (!isEmail(email)) {
      errors.email = req.__('VALIDATIONS.invalid', 'email')
    } else if (isEmpty(password)) {
      errors.password = req.__('VALIDATIONS.required', 'password')
    } else if (isEmpty(role)) {
      errors.role = req.__('VALIDATIONS.required', 'role')
    } else if (!isString(role) || !ROLES.includes(String(role))) {
      errors.role = req.__('VALIDATIONS.invalid', 'role')
    }

    if (Object.keys(errors).length > 0) {
      createValidationResponse(res, errors)
    } else {
      next()
    }
  }

  /**
   * @description Validation for user update
   * @param req
   * @param res
   * @param next
   */
  updateUser(req: Request, res: Response, next: NextFunction) {
    const { user_id }: any = req.query
    const { email, role }: any = req.body
    const errors: any = {}

    if (isEmpty(user_id)) {
      errors.user_id = req.__('VALIDATIONS.required', 'user_id')
    } else if (!isEmpty(email) && !isEmail(email)) {
      errors.email = req.__('VALIDATIONS.invalid', 'email')
    } else if (!isEmpty(role) && (!isString(role) || !ROLES.includes(String(role)))) {
      errors.role = req.__('VALIDATIONS.invalid', 'role')
    }

    if (Object.keys(errors).length > 0) {
      createValidationResponse(res, errors)
    } else {
      next()
    }
  }

  deleteUser(req: Request, res: Response, next: NextFunction) {
    const { user_id }: any = req.query
    const errors: any = {}
    if (isEmpty(user_id)) {
      errors.user_id = req.__('VALIDATIONS.required', 'user_id')
    }

    if (Object.keys(errors).length > 0) {
      createValidationResponse(res, errors)
    } else {
      next()
    }
  }
}

export default new UserValidation()

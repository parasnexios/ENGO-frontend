import { NextFunction, Request, Response } from 'express'
import { createValidationResponse } from '../../../utils/helper'
import { isEmail, isEmpty } from '../../../utils/validator'

class AuthValidation {
  /**
   * @description Validation for login
   * @param req
   * @param res
   * @param next
   */
  login(req: Request, res: Response, next: NextFunction) {
    const { email, password }: any = req.body
    const errors: any = {}

    if (isEmpty(email)) {
      errors.email = req.__('VALIDATIONS.required', 'email')
    } else if (!isEmail(email)) {
      errors.email = req.__('VALIDATIONS.invalid', 'email')
    } else if (isEmpty(password)) {
      errors.password = req.__('VALIDATIONS.required', 'password')
    }

    if (Object.keys(errors).length > 0) {
      createValidationResponse(res, errors)
    } else {
      next()
    }
  }
}

export default new AuthValidation()

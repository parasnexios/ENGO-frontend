import { NextFunction, Request, Response } from 'express'
import { createValidationResponse } from '../../../utils/helper'
import { isEmpty } from '../../../utils/validator'

class NotificationValidation {
  getNotificationDetail(req: Request, res: Response, next: NextFunction) {
    const { notification_id } = req.query
    const errors: any = {}

    if (isEmpty(notification_id)) {
      errors.notification_id = res.__('VALIDATIONS.required', 'notification_id')
    }

    if (Object.keys(errors).length > 0) {
      createValidationResponse(res, errors)
    } else {
      next()
    }
  }
}

export default new NotificationValidation()

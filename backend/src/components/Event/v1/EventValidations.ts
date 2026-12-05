import { NextFunction } from 'express'
import STATUS_CODES from 'http-status-codes'
import { CustomRequest, CustomResponse } from '../../../environment'
import { createResponse } from '../../../utils/helper'

class EventValidations {
  createEvent(req: CustomRequest, res: CustomResponse, next: NextFunction) {
    const { title, event_date, venue } = req.body
    if (!title || typeof title !== 'string' || !title.trim()) {
      return createResponse(res, STATUS_CODES.BAD_REQUEST, 'Event title is required.')
    }
    if (!event_date) {
      return createResponse(res, STATUS_CODES.BAD_REQUEST, 'Event date is required.')
    }
    if (!venue || typeof venue !== 'string' || !venue.trim()) {
      return createResponse(res, STATUS_CODES.BAD_REQUEST, 'Venue is required.')
    }
    next()
  }
}

export default new EventValidations()

import { NextFunction } from 'express'
import STATUS_CODES from 'http-status-codes'
import { CustomRequest, CustomResponse } from '../../../environment'
import { createResponse } from '../../../utils/helper'

class DonorValidations {
  createDonor(req: CustomRequest, res: CustomResponse, next: NextFunction) {
    const { name, mobile } = req.body
    if (!name || typeof name !== 'string' || !name.trim()) {
      return createResponse(res, STATUS_CODES.BAD_REQUEST, 'Donor name is required.')
    }
    if (!mobile || typeof mobile !== 'string' || !mobile.trim()) {
      return createResponse(res, STATUS_CODES.BAD_REQUEST, 'Donor mobile number is required.')
    }
    next()
  }
}

export default new DonorValidations()

import { NextFunction } from 'express'
import STATUS_CODES from 'http-status-codes'
import { CustomRequest, CustomResponse } from '../../../environment'
import { createResponse } from '../../../utils/helper'

class DonorCategoryValidations {
  createCategory(req: CustomRequest, res: CustomResponse, next: NextFunction) {
    const { name } = req.body
    if (!name || typeof name !== 'string' || !name.trim()) {
      return createResponse(res, STATUS_CODES.BAD_REQUEST, 'Category name is required.')
    }
    next()
  }
}

export default new DonorCategoryValidations()

import { Response } from 'express'
import STATUS_CODES from 'http-status-codes'
import CustomError from '../customError'
import { logger } from '../logger'

/**
 * @description Create Response
 * @param {Object} res
 * @param {Number} status
 * @param {String} message
 * @param {Object} payload
 * @param {Object} pager
 */
export const createResponse = (res: Response, status: number, message: string, payload: object | null = {}, pager: object = {}) => {
  const resPager = typeof pager !== 'undefined' ? pager : {}
  const resObj: { status: number; message: string; payload: object | null; pager: object | undefined } = {
    status,
    message,
    payload,
    pager: undefined
  }
  if (Object.keys(resPager as object).length !== 0) resObj.pager = resPager
  return res.status(status).json(resObj)
}

/**
 * @description Send Validation Response
 * @param {Object} res
 * @param {errors} errors - Errors Object
 *
 * @return {*|Sequelize.json|Promise<any>}
 */
export const createValidationResponse = (res: Response, errors: { [x: string]: string }) => {
  return createResponse(res, STATUS_CODES.UNPROCESSABLE_ENTITY, errors[Object.keys(errors)[0]], { error: errors[Object.keys(errors)[0]] }, {})
  // return createResponse(res, STATUS_CODES.UNPROCESSABLE_ENTITY, 'Validation errors:', { error: errors }, {})
}

/**
 * @description Get Default sort Order
 * @param sortOrder
 */
export const getDefaultSortOrder = (sortOrder: string): string => {
  const order: string = sortOrder && ['asc', 'desc'].indexOf(sortOrder.toLowerCase()) !== -1 ? (sortOrder.toLowerCase() === 'asc' ? 'ASC' : 'DESC') : 'DESC'
  return order
}

/**
 * @description Central error handler for controllers - maps CustomError to a validation
 * response and everything else to a logged 500
 * @param {Object} params
 * @param {unknown} params.error
 * @param {Response} params.res
 */
export const handleHTTPError = ({ error, res }: { error: unknown; res: Response }) => {
  if (error instanceof CustomError) {
    return createResponse(res, STATUS_CODES.UNPROCESSABLE_ENTITY, res.__(error.errorMessages[0]))
  }
  logger.error(__filename, 'handleHTTPError', '', res.__('SERVER_ERROR_MESSAGE'), error)
  return createResponse(res, STATUS_CODES.INTERNAL_SERVER_ERROR, res.__('SERVER_ERROR_MESSAGE'))
}

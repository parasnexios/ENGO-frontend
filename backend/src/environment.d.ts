import { Request, Response } from 'express'
import { Authorize } from './services/identityTypes'

declare namespace Environment {
  /**
   * Custom request that includes all the types of express Request Object
   */
  interface CustomRequest extends Request {
    user?: Authorize.ResponseObj
    files?: buffer
    custom?: CustomRequestObject
  }

  /**
   * Custom response that includes all the types of express Response Object
   */
  interface CustomResponse extends Response {
    body?: object
  }

  /**
   * Order by object type
   */
  interface Order {
    orderBy: any
    sortField?: string
    sort_field?: string
  }

  /**
   * Pager
   */
  interface Pager {
    sortField: string
    sortOrder: string
    rowNumber: number
    recordsPerPage: number
    filteredRecords: number
    totalRecords: number
  }
  interface AxiosResponse {
    data: any
    body: { [x: string]: string }
  }
}

export = Environment

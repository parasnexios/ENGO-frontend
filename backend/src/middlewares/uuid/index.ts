import express, { Response, NextFunction } from 'express'
import { v4 as uuid } from 'uuid'
import { CustomRequest } from '../../environment'

export default (app: express.Application) => {
  app.use((req: CustomRequest, res: Response, next: NextFunction) => {
    if (req.custom && req.custom.request_uuid) {
      return next()
    }
    const uuidObj = {
      request_uuid: uuid()
    }
    req.custom = uuidObj
    next()
  })
}

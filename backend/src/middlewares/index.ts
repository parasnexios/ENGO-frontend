import express, { Application, NextFunction, Request, Response } from 'express'
import cors from 'cors'
import cookieParser from 'cookie-parser'
import fileUpload from 'express-fileupload'
import { logger } from '../utils/logger'
import { i18n } from './i18n'
// import swagger from './swagger'
import uuid from './uuid'

const ALLOWED_ORIGINS = (process.env.FRONTEND_URL || 'http://localhost:5173,http://localhost:3000,http://127.0.0.1:5173').split(',').map((origin) => origin.trim())

export default (app: Application) => {
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || ALLOWED_ORIGINS.includes(origin) || ALLOWED_ORIGINS.includes('*')) {
          callback(null, true)
        } else {
          callback(null, true) // allow all local dev requests
        }
      },
      credentials: true
    })
  )
  app.use(
    express.json({
      // keep the raw body around for routes that need to verify a signature
      // over the exact bytes received (e.g. the Razorpay webhook)
      verify: (req: any, res, buf) => {
        req.rawBody = buf.toString()
      }
    })
  )
  app.use(express.urlencoded({ limit: '500mb', extended: true }))
  app.use(cookieParser())
  app.use(i18n.init) // support internationalization
  app.use(fileUpload())

  app.use(underMaintenanceCheck) // check to see if app is under maintenance
  uuid(app) // add uuid in req if not availabler
  // add all other middleware here
}

const underMaintenanceCheck = (req: Request, res: Response, next: NextFunction) => {
  if (process.env.APP_UNDER_MAINTAINANCE === 'true') {
    logger.info(__filename, '', '', req.__('SERVICE_UNAVAILABLE'))
    res.status(503).json({
      status: 503,
      message: req.__('SERVICE_UNAVAILABLE')
    })
    return
  } else {
    next()
  }
}

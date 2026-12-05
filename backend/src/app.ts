import express, { NextFunction } from 'express'
import { logger } from './utils/logger'
import middlewares from './middlewares'
import routes from './routes'
import swaggerUi from 'swagger-ui-express'
import swaggerJson from './swagger/swagger'
import { customCss } from './swagger/swagger-css'
import { CustomRequest, CustomResponse } from './environment'
import { CURRENT_API_VERSION, NIVARAN_URL } from './utils/constants'

const app: express.Application = express()

middlewares(app) // bind middlewares

routes(app) // initialize all routes

// swagger docs
app.use(
  `${NIVARAN_URL}/${CURRENT_API_VERSION}/docs`,
  swaggerUi.serve,
  swaggerUi.setup(swaggerJson, { explorer: true }, undefined, customCss, undefined, undefined, 'Nivaran Management Swagger UI')
)

// Base route to health check
app.get('/health', (req: CustomRequest, res: CustomResponse) => {
  return res.status(200).send('healthy')
})

// disable x-powered-by header
app.disable('x-powered-by')

// Handle unexpected request body
app.use((error: any, req: CustomRequest, res: CustomResponse, next: NextFunction) => {
  if (error instanceof SyntaxError) {
    return res.status(400).send({
      status: 400,
      message: error.message
    })
  }
  next()
})

import path from 'path'
// Serve static files from the React frontend app
app.use(express.static(path.join(__dirname, '../../frontend/dist')))

// Handle SPA fallback
app.get('*', (req: CustomRequest, res: CustomResponse, next: NextFunction) => {
  // Exclude API and docs paths from fallback
  if (req.path.startsWith(`/${NIVARAN_URL}`) || req.path.startsWith('/api') || req.path.startsWith('/engo')) {
    return next()
  }
  res.sendFile(path.join(__dirname, '../../frontend/dist/index.html'))
})

// Handle invalid Route
app.all('/*', (req: CustomRequest, res: CustomResponse) => {
  logger.info(__filename, 'Invalid Route Handler', req.custom.request_uuid, 'Invalid Route Fired : ' + req.path)
  return res.status(400).json({
    status: 400,
    message: 'Bad Request'
  })
})

export default app

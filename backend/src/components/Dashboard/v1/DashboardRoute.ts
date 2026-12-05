import { Router } from 'express'
import authorization from '../../../middlewares/authorization'
import DashboardController from './DashboardController'

const router = Router()

router.get('/metrics', authorization.isProtectedRouteAuthorized, DashboardController.getMetrics)

export default router

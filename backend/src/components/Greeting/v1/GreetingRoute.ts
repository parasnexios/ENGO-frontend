import { Router } from 'express'
import authorization from '../../../middlewares/authorization'
import GreetingController from './GreetingController'

const router = Router()

router.get('/today', authorization.isProtectedRouteAuthorized, GreetingController.getTodaysGreetings)
router.post('/send', authorization.isProtectedRouteAuthorized, GreetingController.sendGreetingManual)
router.get('/logs', authorization.isProtectedRouteAuthorized, GreetingController.getGreetingLogs)
router.post('/trigger-daily', authorization.isProtectedRouteAuthorized, GreetingController.triggerAutoGreetings)

export default router

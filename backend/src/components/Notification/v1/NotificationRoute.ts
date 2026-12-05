import { Request, Response, Router } from 'express'
import Controller from './NotificationController'
import Validations from './NotificationValidations'
import Authorization from '../../../middlewares/authorization'
import { list } from '../../../utils/validator/customValidations'
import { USER_ROLE } from '../../../utils/constants'

const router = Router()

// Notification log is a system audit trail - Admin only
const adminOnly = [Authorization.isProtectedRouteAuthorized, Authorization.requireRole(USER_ROLE.ADMIN)]

router.get('/', [...adminOnly, list], (req: Request, res: Response) => {
  Controller.getNotificationList(req, res)
})

router.get('/detail', [...adminOnly, Validations.getNotificationDetail], (req: Request, res: Response) => {
  Controller.getNotificationDetail(req, res)
})

export default router

import { Router } from 'express'
import authorization from '../../../middlewares/authorization'
import EventController from './EventController'
import EventValidations from './EventValidations'

const router = Router()

router.get('/', authorization.isProtectedRouteAuthorized, EventController.getEvents)
router.get('/:id', authorization.isProtectedRouteAuthorized, EventController.getEventById)
router.post('/', authorization.isProtectedRouteAuthorized, EventValidations.createEvent, EventController.createEvent)
router.put('/:id', authorization.isProtectedRouteAuthorized, EventController.updateEvent)
router.delete('/:id', authorization.isProtectedRouteAuthorized, EventController.deleteEvent)

router.post('/:id/invite', authorization.isProtectedRouteAuthorized, EventController.sendInvitations)
router.get('/:id/invitations', authorization.isProtectedRouteAuthorized, EventController.getEventInvitations)

export default router

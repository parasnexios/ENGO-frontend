import { Router } from 'express'
import authorization from '../../../middlewares/authorization'
import { USER_ROLE } from '../../../utils/constants'
import StickerController from './StickerController'

const router = Router()

router.get('/generate', authorization.isProtectedRouteAuthorized, authorization.requireRole(USER_ROLE.ADMIN), StickerController.generateStickers)

export default router

import { Router } from 'express'
import authorization from '../../../middlewares/authorization'
import StickerController from './StickerController'

const router = Router()

router.get('/generate', authorization.isProtectedRouteAuthorized, StickerController.generateStickers)

export default router

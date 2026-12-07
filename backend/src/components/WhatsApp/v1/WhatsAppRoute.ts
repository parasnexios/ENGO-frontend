import { Router } from 'express'
import authorization from '../../../middlewares/authorization'
import WhatsAppController from './WhatsAppController'

const router = Router()

router.get('/status', authorization.isProtectedRouteAuthorized, (req, res) => WhatsAppController.getStatus(req, res))
router.get('/connect', authorization.isProtectedRouteAuthorized, (req, res) => WhatsAppController.connect(req, res))
router.post('/connect', authorization.isProtectedRouteAuthorized, (req, res) => WhatsAppController.connect(req, res))
router.get('/wait-pairing', authorization.isProtectedRouteAuthorized, (req, res) => WhatsAppController.waitPairing(req, res))
router.post('/wait-pairing', authorization.isProtectedRouteAuthorized, (req, res) => WhatsAppController.waitPairing(req, res))
router.post('/pairing-code', authorization.isProtectedRouteAuthorized, (req, res) => WhatsAppController.pairingCode(req, res))
router.post('/disconnect', authorization.isProtectedRouteAuthorized, (req, res) => WhatsAppController.disconnect(req, res))
router.post('/send-message', authorization.isProtectedRouteAuthorized, (req, res) => WhatsAppController.sendMessage(req, res))
router.post('/send-bulk', authorization.isProtectedRouteAuthorized, (req, res) => WhatsAppController.sendBulk(req, res))
router.get('/history', authorization.isProtectedRouteAuthorized, (req, res) => WhatsAppController.getHistory(req, res))

export default router

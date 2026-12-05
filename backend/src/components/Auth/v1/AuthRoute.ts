import { Request, Response, Router } from 'express'
import Controller from './AuthController'
import Validations from './AuthValidations'
import Authorization from '../../../middlewares/authorization'

const router = Router()

router.post('/login', [Validations.login], (req: Request, res: Response) => {
  Controller.login(req, res)
})

router.post('/logout', [Authorization.isProtectedRouteAuthorized], (req: Request, res: Response) => {
  Controller.logout(req, res)
})

router.get('/me', [Authorization.isProtectedRouteAuthorized], (req: Request, res: Response) => {
  Controller.me(req, res)
})

export default router

import { Request, Response, Router } from 'express'
import Controller from './UserController'
import Validations from './UserValidations'
import Authorization from '../../../middlewares/authorization'
import { list } from '../../../utils/validator/customValidations'
import { USER_ROLE } from '../../../utils/constants'

const router = Router()

// User management is Admin-only across the board
const adminOnly = [Authorization.isProtectedRouteAuthorized, Authorization.requireRole(USER_ROLE.ADMIN)]

/**
 * @typedef Get User list
 * @property {string} search
 * @property {number} page
 * @property {number} records_per_page
 * @property {string} sort_by
 * @property {string} sort_order
 * @property {string} show_all
 */
router.get('/', [...adminOnly, list], (req: Request, res: Response) => {
  Controller.getUserList(req, res)
})

router.get('/detail', [...adminOnly, Validations.getUserDetail], (req: Request, res: Response) => {
  Controller.getUserDetail(req, res)
})

router.post('/', [...adminOnly, Validations.createUser], (req: Request, res: Response) => {
  Controller.createUser(req, res)
})

router.put('/', [...adminOnly, Validations.updateUser], (req: Request, res: Response) => {
  Controller.updateUser(req, res)
})

router.delete('/', [...adminOnly, Validations.deleteUser], (req: Request, res: Response) => {
  Controller.deleteUser(req, res)
})

export default router

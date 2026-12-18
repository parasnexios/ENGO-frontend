import { Router } from 'express'
import authorization from '../../../middlewares/authorization'
import { USER_ROLE } from '../../../utils/constants'
import DonorCategoryController from './DonorCategoryController'
import DonorCategoryValidations from './DonorCategoryValidations'

const router = Router()

router.get('/', authorization.isProtectedRouteAuthorized, DonorCategoryController.getCategories)
router.post('/', authorization.isProtectedRouteAuthorized, DonorCategoryValidations.createCategory, DonorCategoryController.createCategory)
router.put('/:id', authorization.isProtectedRouteAuthorized, authorization.requireRole(USER_ROLE.ADMIN), DonorCategoryController.updateCategory)
router.delete('/:id', authorization.isProtectedRouteAuthorized, authorization.requireRole(USER_ROLE.ADMIN), DonorCategoryController.deleteCategory)

export default router

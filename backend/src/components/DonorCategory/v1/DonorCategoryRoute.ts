import { Router } from 'express'
import authorization from '../../../middlewares/authorization'
import DonorCategoryController from './DonorCategoryController'
import DonorCategoryValidations from './DonorCategoryValidations'

const router = Router()

router.get('/', authorization.isProtectedRouteAuthorized, DonorCategoryController.getCategories)
router.post('/', authorization.isProtectedRouteAuthorized, DonorCategoryValidations.createCategory, DonorCategoryController.createCategory)
router.put('/:id', authorization.isProtectedRouteAuthorized, DonorCategoryController.updateCategory)
router.delete('/:id', authorization.isProtectedRouteAuthorized, DonorCategoryController.deleteCategory)

export default router

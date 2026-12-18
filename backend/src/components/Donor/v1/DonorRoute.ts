import { Router } from 'express'
import authorization from '../../../middlewares/authorization'
import { USER_ROLE } from '../../../utils/constants'
import DonorController from './DonorController'
import DonorValidations from './DonorValidations'

const router = Router()

router.get('/', authorization.isProtectedRouteAuthorized, DonorController.getDonors)
router.get('/locations', authorization.isProtectedRouteAuthorized, DonorController.getDonorAreasAndCities)
router.get('/:id', authorization.isProtectedRouteAuthorized, DonorController.getDonorById)
router.post('/', authorization.isProtectedRouteAuthorized, DonorValidations.createDonor, DonorController.createDonor)
router.put('/:id', authorization.isProtectedRouteAuthorized, authorization.requireRole(USER_ROLE.ADMIN), DonorController.updateDonor)
router.delete('/:id', authorization.isProtectedRouteAuthorized, authorization.requireRole(USER_ROLE.ADMIN), DonorController.deleteDonor)

export default router

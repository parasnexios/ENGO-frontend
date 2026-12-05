import { Router } from 'express'
import authorization from '../../../middlewares/authorization'
import DonorController from './DonorController'
import DonorValidations from './DonorValidations'

const router = Router()

router.get('/', authorization.isProtectedRouteAuthorized, DonorController.getDonors)
router.get('/locations', authorization.isProtectedRouteAuthorized, DonorController.getDonorAreasAndCities)
router.get('/:id', authorization.isProtectedRouteAuthorized, DonorController.getDonorById)
router.post('/', authorization.isProtectedRouteAuthorized, DonorValidations.createDonor, DonorController.createDonor)
router.put('/:id', authorization.isProtectedRouteAuthorized, DonorController.updateDonor)
router.delete('/:id', authorization.isProtectedRouteAuthorized, DonorController.deleteDonor)

export default router

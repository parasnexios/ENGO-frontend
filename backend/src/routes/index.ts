import { Application } from 'express'
import AuthRoutes from '../components/Auth/v1'
import UserRoutes from '../components/User/v1'
import DonorCategoryRoutes from '../components/DonorCategory/v1'
import DonorRoutes from '../components/Donor/v1'
import EventRoutes from '../components/Event/v1'
import GreetingRoutes from '../components/Greeting/v1'
import StickerRoutes from '../components/Sticker/v1'
import DashboardRoutes from '../components/Dashboard/v1'
import WhatsAppRoutes from '../components/WhatsApp/v1'
import BackupRoutes from '../components/Backup/v1'
import { CURRENT_API_VERSION, NIVARAN_URL } from '../utils/constants'

/**
 * Init All ENGO Software routes here
 */
export default (app: Application) => {
  app.use(NIVARAN_URL + '/' + CURRENT_API_VERSION + '/auth', AuthRoutes)
  app.use(NIVARAN_URL + '/' + CURRENT_API_VERSION + '/user', UserRoutes)
  app.use(NIVARAN_URL + '/' + CURRENT_API_VERSION + '/donor-category', DonorCategoryRoutes)
  app.use(NIVARAN_URL + '/' + CURRENT_API_VERSION + '/donor', DonorRoutes)
  app.use(NIVARAN_URL + '/' + CURRENT_API_VERSION + '/event', EventRoutes)
  app.use(NIVARAN_URL + '/' + CURRENT_API_VERSION + '/greeting', GreetingRoutes)
  app.use(NIVARAN_URL + '/' + CURRENT_API_VERSION + '/sticker', StickerRoutes)
  app.use(NIVARAN_URL + '/' + CURRENT_API_VERSION + '/dashboard', DashboardRoutes)
  app.use(NIVARAN_URL + '/' + CURRENT_API_VERSION + '/whatsapp', WhatsAppRoutes)
  app.use(NIVARAN_URL + '/' + CURRENT_API_VERSION + '/backup', BackupRoutes)
}

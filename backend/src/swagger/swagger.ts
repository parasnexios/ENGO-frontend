import { CURRENT_API_VERSION, NIVARAN_URL } from '../utils/constants'
import paths from './paths'

const swaggerJson = {
  openapi: '3.0.0',
  info: {
    version: '1.0.0',
    title: 'API: ENGO NGO Management API',
    description:
      'NGO Management backend: Donor information, donor categories, search & filter, birthday & anniversary greetings, events/camps management, printable donor stickers.'
  },
  schemes: ['http', 'https'],
  servers: [
    {
      url: `${process.env.API_BASE_URL}${NIVARAN_URL}/${CURRENT_API_VERSION}`
    }
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'Login via POST /auth/login, then pass the returned token as `Authorization: Bearer <token>`.'
      }
    },
    schemas: {}
  },
  security: [{ bearerAuth: [] }],
  paths,
  definitions: {},
  tags: [
    { name: 'Auth', description: 'Authentication and session' },
    { name: 'User', description: 'Staff and Admin users' },
    { name: 'DonorCategory', description: 'Donor business / profession categories' },
    { name: 'Donor', description: 'Donor records management, search & filter' },
    { name: 'Event', description: 'NGO events and camps management & invitations' },
    { name: 'Greeting', description: 'Automated & manual birthday/anniversary greetings' },
    { name: 'Sticker', description: 'Printable donor stickers / label generation' },
    { name: 'Dashboard', description: 'Overview statistics and metrics' }
  ]
}

export default swaggerJson

const paths = {
  '/auth/login': {
    post: {
      tags: ['Auth'],
      summary: 'Login with email and password',
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              properties: {
                email: { type: 'string' },
                password: { type: 'string' }
              },
              required: ['email', 'password']
            }
          }
        }
      },
      responses: {
        200: { description: 'Login successful' }
      }
    }
  },
  '/donor': {
    get: {
      tags: ['Donor'],
      summary: 'Get list of donors with filters and pagination',
      responses: { 200: { description: 'Success' } }
    },
    post: {
      tags: ['Donor'],
      summary: 'Add a new donor record',
      responses: { 201: { description: 'Created' } }
    }
  },
  '/donor-category': {
    get: {
      tags: ['DonorCategory'],
      summary: 'Get all donor categories',
      responses: { 200: { description: 'Success' } }
    },
    post: {
      tags: ['DonorCategory'],
      summary: 'Add a new donor category',
      responses: { 201: { description: 'Created' } }
    }
  },
  '/event': {
    get: {
      tags: ['Event'],
      summary: 'Get all NGO events / camps',
      responses: { 200: { description: 'Success' } }
    },
    post: {
      tags: ['Event'],
      summary: 'Create a new NGO event / camp',
      responses: { 201: { description: 'Created' } }
    }
  },
  '/greeting/today': {
    get: {
      tags: ['Greeting'],
      summary: "Get today's birthday & anniversary donors",
      responses: { 200: { description: 'Success' } }
    }
  },
  '/sticker/generate': {
    get: {
      tags: ['Sticker'],
      summary: 'Generate printable donor stickers / labels data',
      responses: { 200: { description: 'Success' } }
    }
  },
  '/dashboard/metrics': {
    get: {
      tags: ['Dashboard'],
      summary: 'Get overview dashboard metrics',
      responses: { 200: { description: 'Success' } }
    }
  }
}

export default paths

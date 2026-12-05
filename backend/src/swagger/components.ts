/**
 * Shared OpenAPI building blocks - response envelope, error responses, reusable
 * parameters - so each path definition in ./paths only has to describe what's
 * actually different about that endpoint.
 */

export const envelope = (dataSchema: any, withPager = false) => ({
  type: 'object',
  properties: {
    status: { type: 'integer', example: 200 },
    message: { type: 'string' },
    payload: {
      type: 'object',
      properties: {
        data: dataSchema
      }
    },
    ...(withPager
      ? {
          pager: {
            type: 'object',
            properties: {
              sort_order: { type: 'string', example: 'DESC' },
              page: { type: 'integer', example: 1 },
              records_per_page: { type: 'integer', example: 10 },
              sort_field: { type: 'string' },
              filtered_records: { type: 'integer' },
              total_records: { type: 'integer' }
            }
          }
        }
      : {})
  }
})

export const errorEnvelope = {
  type: 'object',
  properties: {
    status: { type: 'integer' },
    message: { type: 'string' },
    payload: { type: 'object' }
  }
}

export const okResponse = (dataSchema: any, withPager = false, description = 'Success') => ({
  description,
  content: {
    'application/json': {
      schema: envelope(dataSchema, withPager)
    }
  }
})

export const standardErrorResponses = {
  '401': {
    description: 'Missing or invalid auth token',
    content: { 'application/json': { schema: errorEnvelope } }
  },
  '403': {
    description: "Authenticated but the user's role isn't allowed on this route",
    content: { 'application/json': { schema: errorEnvelope } }
  },
  '422': {
    description: 'Validation error or business-rule failure (not found, duplicate, etc.)',
    content: { 'application/json': { schema: errorEnvelope } }
  }
}

export const listQueryParams = (extra: any[] = []) => [
  { name: 'search', in: 'query', schema: { type: 'string' }, description: 'JSON-encoded {field: value} filters' },
  { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
  { name: 'records_per_page', in: 'query', schema: { type: 'integer', default: 10 } },
  { name: 'sort_by', in: 'query', schema: { type: 'string' } },
  { name: 'sort_order', in: 'query', schema: { type: 'string', enum: ['asc', 'desc'] } },
  { name: 'show_all', in: 'query', schema: { type: 'boolean' }, description: 'Skip pagination and return every matching row' },
  ...extra
]

// Authenticated user shape attached to req.user after JWT verification
declare namespace Authorize {
  interface ResponseObj {
    userId?: number
    email?: string
    roles?: string[]
  }
}

export { Authorize }

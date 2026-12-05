import jwt from 'jsonwebtoken'

export type IJwtPayload = {
  user_id: number
  email: string
  role: string
}

const getSecret = () => {
  return process.env.JWT_SECRET as string
}

export const signToken = (payload: IJwtPayload): string => {
  return jwt.sign(payload, getSecret(), {
    expiresIn: (process.env.JWT_EXPIRES_IN || '7d') as any
  })
}

export const verifyToken = (token: string): IJwtPayload => {
  return jwt.verify(token, getSecret()) as IJwtPayload
}

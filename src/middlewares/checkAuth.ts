import { NextFunction, Request, Response } from 'express'
import { JwtPayload, verifyToken } from '../utils/token'

export interface AuthRequest extends Request {
  user?: JwtPayload
}

export function checkAuth(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const authHeader = req.headers.authorization

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, message: 'Unauthorized: Missing token' })
    }

    const token = authHeader.split(' ')[1] as string
    const decoded = verifyToken(token)

    req.user = decoded
    next()
  } catch (err) {
    return res.status(401).json({ success: false, message: 'Unauthorized: Invalid token' })
  }
}

import { NextFunction, Request, Response } from 'express'
import { ZodType } from 'zod'
import { sendError } from '../utils/sendError'

export const validate =
  <T>(schema: ZodType<T>) =>
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await schema.safeParseAsync(req.body)
      if (!result.success) {
        const errors = result.error.issues.map(({ message }) => message)
        return sendError(res, 400, errors.join(', '))
      }
      req.body = result.data
      next()
    } catch (err: any) {
      return sendError(res, 500, err.message || 'Validation failed')
    }
  }

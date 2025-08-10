import { Router } from 'express'
import {
  createUser,
  getUsers,
  getUserById,
  updateUser,
  deleteUser,
  uploadAvatar,
} from './controller'
import { validate } from '../../middlewares/validate'
import { createUserSchema, updateUserSchema } from './schema'
import { upload } from '../../middlewares/upload'
import { checkAuth } from '../../middlewares/checkAuth'

const userRouter = Router()

// Create new user
userRouter.post('/', validate(createUserSchema), createUser)

// Get all users (with pagination + filter)
userRouter.get('/', getUsers)

// Get single user by ID
userRouter.get('/:id', getUserById)

// Update user by ID
userRouter.put('/:id', checkAuth, validate(updateUserSchema), updateUser)

// Upload avatar for user
userRouter.post('/:id/avatar', checkAuth, upload.single('avatar'), uploadAvatar)

// Delete user by ID
userRouter.delete('/:id', checkAuth, deleteUser)

export default userRouter

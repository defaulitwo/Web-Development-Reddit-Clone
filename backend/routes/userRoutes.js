import { Router } from "express";
import { getUserById, createUser, deleteLoggedInUser, getLoggedInUser } from "../controllers/userController.js";
import { authenticateUserRequired } from "../middleware/auth.js";

const router = Router()

// create user endpoint
router.post('/', createUser)

// fetch logged in user endpoint
router.get('/me', authenticateUserRequired, getLoggedInUser)

// delete logged in user endpoint
router.delete('/me', authenticateUserRequired, deleteLoggedInUser)

// update logged in user endpoint
// TODO
// router.patch('/me', authenticateToken, ...)

// read user endpoint
router.get('/:id', getUserById)

export default router
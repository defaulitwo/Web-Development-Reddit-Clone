import { Router } from "express";
import { getUserById, createUser, deleteLoggedInUser, getLoggedInUser } from "../controllers/userController.js";
import { authenticateToken } from "../middleware/auth.js";

const router = Router()

// create user endpoint
router.post('/', createUser)

// fetch logged in user endpoint
router.get('/me', authenticateToken, getLoggedInUser)

// delete logged in user endpoint
router.delete('/me', authenticateToken, deleteLoggedInUser)

// update logged in user endpoint
// TODO
// router.patch('/me', authenticateToken, ...)

// read user endpoint
router.get('/:id', getUserById)

export default router
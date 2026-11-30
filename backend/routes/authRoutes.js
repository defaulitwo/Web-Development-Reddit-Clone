import { Router } from "express";
import { login, logout, refreshAccessToken, register } from "../controllers/authController.js";

const router = Router()

// register endpoint
router.post('/register', register)

// login endpoint
router.post('/login', login)

// logout endpoint
router.post('/logout', logout)

// refresh access token endpoint
router.post('/refresh', refreshAccessToken)

export default router
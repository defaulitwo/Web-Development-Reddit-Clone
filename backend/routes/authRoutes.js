import { Router } from "express";
import { login, logout, refreshAccessToken, register } from "../controllers/authController.js";
import { validateRequest } from "../middleware/validateRequest.js";
import { loginSchema, registerSchema } from "../schemas/authSchemas.js";

const router = Router()

// register endpoint
router.post('/register', validateRequest(registerSchema), register)

// login endpoint
router.post('/login', validateRequest(loginSchema), login)

// logout endpoint
router.post('/logout', logout)

// refresh access token endpoint
router.post('/refresh', refreshAccessToken)

export default router
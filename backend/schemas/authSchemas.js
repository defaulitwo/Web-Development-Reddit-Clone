import { email, z } from 'zod'

export const registerSchema = z.object(
  {
    username: z.string()
    .min(3)
    .max(20)
    .regex(/^[a-zA-Z0-9]+$/),
    
    email: z.email(),
    
    password: z.string()
    .min(8)
  }
) 

export const loginSchema = z.object(
  {
    username: z.string(),

    password: z.string()
  }
)
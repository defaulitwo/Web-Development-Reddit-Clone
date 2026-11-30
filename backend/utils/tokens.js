import jwt from 'jsonwebtoken'
import crypto from 'crypto'

export function createTokenPayload(user) {
  return {
      id: user.id,
      username: user.username
  };
}

export function generateAccessToken(user) {
  return jwt.sign(createTokenPayload(user), process.env.ACCESS_TOKEN_SECRET, { expiresIn: process.env.ACCESS_TOKEN_DURATION })
}

export function generateRefreshToken(user) {
  return jwt.sign(createTokenPayload(user), process.env.ACCESS_TOKEN_SECRET)
}

export function hashRefreshToken(token) {
  return crypto.hash('sha256', token, 'hex')
}

export function extractToken(req) {
  const authHeader = req.headers?.authorization

  if (!authHeader)
    return null

  const [scheme, token] = authHeader.split(' ')

  if (scheme !== 'Bearer' || !token)
    return null
  
  return token
}
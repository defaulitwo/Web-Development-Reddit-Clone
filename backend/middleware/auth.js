import jwt from 'jsonwebtoken'
import { sendResponse } from '../utils/apiResponse.js'
import { extractToken } from '../utils/tokens.js'

// returns 401 unauthorized if user has no token or invalid token
export function authenticateUserRequired(req, res, next) {
  const token = extractToken(req)
  
  if (token == null)
    return sendResponse(res, 401)

  jwt.verify(token, process.env.ACCESS_TOKEN_SECRET, (err, user) => {
    if (err) return sendResponse(res, 403)
    // user is the base64 decoded user object that was stored in the JWT
    // which can act as a "passport" in the requests
    
    // successfully authorized
    req.user = user
    return next()
  })
}

// sets req.user to null if user has no token (not logged in)
export function authenticateUserOptional(req, res, next) {
  const token = extractToken(req)
  
  if (token == null) {
    req.user = null
    return next()
  }

  jwt.verify(token, process.env.ACCESS_TOKEN_SECRET, (err, user) => {
    if (err) return sendResponse(res, 403)
    // user is the base64 decoded user object that was stored in the JWT
    // which can act as a "passport" in the requests
    
    // successfully authorized
    req.user = user
    return next()
  })
}
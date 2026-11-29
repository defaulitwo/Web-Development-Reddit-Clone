import jwt from 'jsonwebtoken'
import { sendResponse } from '../utils/apiResponse.js'

export function authenticateToken(req, res, next) {
  const authHeader = req.headers?.authorization
  let token = null

  if (authHeader)
    token = authHeader.split(' ')[1]
  
  if (token == null)
    return sendResponse(res, 401)
  
  jwt.verify(token, process.env.ACCESS_TOKEN_SECRET, (err, user) => {
    if (err) return sendResponse(res, 403)
    // user is the base64 decoded user object that was stored in the JWT
    // which can act as a "passport" in the requests
    
    // successfully authorized
    req.user = user
    next()
    return
  })

  // return sendResponse(res, 401)
}
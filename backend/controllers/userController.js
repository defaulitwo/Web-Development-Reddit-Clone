import User from "../models/User.js"
import mongoose from "mongoose";
import { hashPassword, verifyPassword } from "../utils/password.js"
import { sendResponse } from "../utils/apiResponse.js"
import { serializeUserPublic, serializeUserSelf } from "../utils/userSerializer.js"

export async function getUserById(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return sendResponse(res, 400, null, "invalid user id");
  }

  try {
    const user = await User.findById(req.params.id)
    if (user == null) {
      return sendResponse(res, 404) 
    }

    return sendResponse(res, 200, serializeUserPublic(user))
  }
  catch (error) {
    return sendResponse(res, 500, null)
  }
}

export async function createUser(req, res) {
  const username = req.body?.username
  const email = req.body?.email
  const password = req.body?.password
  
  if (username == null || email == null || password == null) {
    return sendResponse(res, 400)
  }

  try {
    const existingUser = await User.findOne(
      {
        $or: [
          { username: username },
          { email: email }
        ]
      }
    )

    if (existingUser) {
      return sendResponse(res, 409, null, "username or email already exist")
    }

    const user = await User.create(
      {
        username: username,
        email: email,
        passwordHash: await hashPassword(password)
      }
    )

    return sendResponse(res, 201, serializeUserPublic(user))
  }
  catch (error) {
    return sendResponse(res, 500)
  }
}

export async function getLoggedInUser(req, res) {
  if (req.user == null)
    return sendResponse(res, 401)

  try {
    const loggedInUser = await User.findById(req.user.id)
    
    if (loggedInUser == null)
      return sendResponse(res, 404)

    return sendResponse(res, 200, serializeUserSelf(loggedInUser))
  }
  catch (error) {
    return sendResponse(res, 500)
  }
}

export async function deleteLoggedInUser(req, res) {
  if (req.user == null)
    return sendResponse(res, 401)

  try {
    const deletedUser = await User.findByIdAndDelete(req.user.id)

    if(!deletedUser)
      return sendResponse(res, 404)

    return sendResponse(res, 200)
  }
  catch (error) {
    return sendResponse(res, 500)
  }
}
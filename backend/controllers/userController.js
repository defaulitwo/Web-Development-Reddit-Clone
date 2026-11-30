import User from "../models/User.js"
import mongoose from "mongoose";
import { hashPassword } from "../utils/password.js"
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
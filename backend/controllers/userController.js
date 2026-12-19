import User from "../models/User.js"
import mongoose from "mongoose";
import { sendResponse } from "../utils/apiResponse.js"
import { serializeUserPublic, serializeUserSelf } from "../utils/userSerializer.js"
import { email } from "zod";
import RefreshToken from "../models/RefreshToken.js";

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
    return sendResponse(res, 500)
  }
}

export async function getLoggedInUser(req, res) {
  try {
    const loggedInUser = await User.findOne({ _id: req.user.id, isDeleted: false })

    if (loggedInUser == null)
      return sendResponse(res, 404)

    return sendResponse(res, 200, serializeUserSelf(loggedInUser))
  }
  catch (error) {
    return sendResponse(res, 500)
  }
}

export async function deleteLoggedInUser(req, res) {
  try {
    // set user to deleted in database, remove fields
    const deletedUser = await User.findByIdAndUpdate(req.user.id,
      {
        $set: { isDeleted: true, deletedAt: new Date() },
        $unset: { email: 1, username: 1, passwordHash: 1 }
      },
    )

    if (!deletedUser)
      return sendResponse(res, 404)

    // invalidate all refresh tokens (sessions)
    await RefreshToken.deleteMany(
      { userId: deletedUser._id },
    )

    return sendResponse(res, 200)
  }
  catch (error) {
    return sendResponse(res, 500)
  }
}
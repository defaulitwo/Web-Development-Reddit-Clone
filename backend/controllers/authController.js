import { sendResponse } from "../utils/apiResponse.js"
import { hashPassword, verifyPassword } from "../utils/password.js"
import { generateAccessToken, generateRefreshToken, hashRefreshToken } from "../utils/tokens.js"
import User from "../models/User.js"
import RefreshToken from "../models/RefreshToken.js"

const REFRESH_TOKEN_EXPIRY = 7 * 24 * 60 * 60 * 1000

export async function register(req, res) {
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

export async function login(req, res) {
  const username = req.body?.username
  const password = req.body?.password
  
  if (username == null || password == null) {
    return sendResponse(res, 400)
  }

  try
  {
    // need to explicitly select passwordHash because it has select: false in model
    const user = await User.findOne(
      {
        username: username
      }
    ).select('+passwordHash')
    
    if (user == null 
      || await verifyPassword(password, user.passwordHash) == false) {
      return sendResponse(res, 401, null, 'incorrect username or password')
    }
    // user is successfully authenticated here, create access token and send it to user
    const accessToken = generateAccessToken(user)
    const refreshToken = generateRefreshToken(user)
    
    await RefreshToken.create(
      {
        userId: user._id,
        tokenHash: hashRefreshToken(refreshToken),
        expiresAt: new Date(Date.now() + REFRESH_TOKEN_EXPIRY)
      }
    )

    res.cookie('refreshToken', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: REFRESH_TOKEN_EXPIRY,
      path: "/api/auth"
    });
    
    return sendResponse(res, 200, { accessToken: accessToken })
  }
  catch (error) {
    return sendResponse(res, 500)
  }
}

export async function logout(req, res) {
  try {
    const refreshToken = req.cookies?.refreshToken;

    if (refreshToken) {
      const hashedToken = hashRefreshToken(refreshToken);

      await RefreshToken.findOneAndDelete({
        tokenHash: hashedToken
      });
    }

    res.clearCookie("refreshToken", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      path: "/api/auth"
    });

    // note: react frontend should clear access token from its memory upon logging out, this has nothing to do with the backend

    return sendResponse(res, 200, null, "logged out successfully");
  }
  catch (error) {
    console.error(error);
    return sendResponse(res, 500);
  }
}

export async function refreshAccessToken(req, res) {
  try {
    const refreshToken = req.cookies?.refreshToken;

    if (!refreshToken)
      return sendResponse(res, 401);

    const hashedRefreshToken = hashRefreshToken(refreshToken);

    const storedToken = await RefreshToken.findOne({
      tokenHash: hashedRefreshToken,
      expiresAt: { $gt: new Date() }
    });

    if (!storedToken)
      return sendResponse(res, 401);

    const user = await User.findById(storedToken.userId);

    if (!user)
      return sendResponse(res, 401);

    const newRefreshToken = generateRefreshToken(user);
    const newHashedToken = hashRefreshToken(newRefreshToken);

    // invalidate old refresh token
    await RefreshToken.findByIdAndDelete(storedToken._id);

    // create new refresh token
    await RefreshToken.create({
      userId: user._id,
      tokenHash: newHashedToken,
      expiresAt: new Date(Date.now() + REFRESH_TOKEN_EXPIRY)
    });

    // tell client to set new refresh token in cookie header
    res.cookie('refreshToken', newRefreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: REFRESH_TOKEN_EXPIRY,
      path: "/api/auth"
    });

    const accessToken = generateAccessToken(user);

    return sendResponse(res, 200, { accessToken });
  }
  catch (error) {
    console.error(error);
    return sendResponse(res, 500);
  }
}
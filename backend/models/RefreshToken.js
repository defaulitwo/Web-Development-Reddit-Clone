import mongoose from "mongoose";
const { Schema, model } = mongoose

const refreshTokenSchema = new Schema({
  userId: {
    type: Schema.Types.ObjectId,
    ref: "User",
    required: true
  },
  tokenHash: {
    type: String,
    required: true
  },
  expiresAt: {
    type: Date,
    required: true
  }
});

const RefreshToken = mongoose.model('RefreshToken', refreshTokenSchema)

export default RefreshToken
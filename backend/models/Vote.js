import mongoose from "mongoose";

const voteSchema = new mongoose.Schema({
  user:       { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  targetType: { type: String, enum: ["Post", "Comment"], required: true },
  target:     { type: mongoose.Schema.Types.ObjectId, required: true },
  value:      { type: Number, enum: [1, -1], required: true },
}, { timestamps: true });


voteSchema.index({ user: 1, targetType: 1, target: 1 }, { unique: true });// at most one vote per user per target
voteSchema.index({ targetType: 1, target: 1 });

export default mongoose.model("Vote", voteSchema);
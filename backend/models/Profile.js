import mongoose from "mongoose";
const profileSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            unique: true,
        },
        displayName: {
            type: String,
            trim: true,
            maxlength: [30, "display name can't exceed 30 characters"],
            default: "",
        },
        bio: {
            type: String,
            trim: true,
            maxlength: [300, "bio can't exceed 300 characters"],
            default: "",
        },
        avatar: {
            type: String,
            trim: true,
            default: "",
        },
        banner: {
            type: String,
            trim: true,
            default: "",
        },
    },
    { timestamps: true }
);
export default mongoose.model("Profile", profileSchema);
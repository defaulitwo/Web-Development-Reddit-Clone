import mongoose from "mongoose";

const messageSchema = new mongoose.Schema(
    {
        conversation: { type: mongoose.Schema.Types.ObjectId, ref: "Conversation", required: true },
        sender: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
        body: { type: String, required: true, trim: true, maxlength: 2000 },
        readAt: { type: Date, default: null },
    },
    { timestamps: true }
);

messageSchema.index({ conversation: 1, createdAt: -1, _id: -1 }); // history pagination
messageSchema.index({ conversation: 1, sender: 1, readAt: 1 });   // unread counts

export default mongoose.model("Message", messageSchema);
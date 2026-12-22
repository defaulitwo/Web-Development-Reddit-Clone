import mongoose from "mongoose";

const conversationSchema = new mongoose.Schema(
    {
        participants: [{ type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }],
        // "<smallerId>_<largerId>" -> guarantees exactly one conversation per pair of users
        participantKey: { type: String, required: true, unique: true },
        lastMessage: {
            body: { type: String },
            sender: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
            createdAt: { type: Date },
        },
        // null until the first message is sent (so empty chats don't show in the inbox)
        lastMessageAt: { type: Date, default: null },
    },
    { timestamps: true }
);

conversationSchema.index({ participants: 1, lastMessageAt: -1 });

export default mongoose.model("Conversation", conversationSchema);
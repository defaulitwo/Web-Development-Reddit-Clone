import mongoose from "mongoose";

const commentSchema = new mongoose.Schema(
    {
        post: { type: mongoose.Schema.Types.ObjectId, ref: "Post", required: true },
        author: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
        // null = top-level comment, otherwise this is a reply to another comment
        parent: { type: mongoose.Schema.Types.ObjectId, ref: "Comment", default: null },
        body: { type: String, required: true, maxlength: 10000 },
        score: { type: Number, default: 0 },
        editedAt: { type: Date, default: null },
        deletedBy: { type: String, enum: ["author", "moderator", null], default: null },
        upvotes: { type: [mongoose.Schema.Types.ObjectId], default: [], select: false },
        downvotes: { type: [mongoose.Schema.Types.ObjectId], default: [], select: false },
    },
    { timestamps: true }
);

commentSchema.index({ post: 1, parent: 1 });
commentSchema.index({ post: 1, createdAt: 1 });


export default mongoose.model("Comment", commentSchema);

import mongoose from "mongoose";

const postSchema = new mongoose.Schema(
    {
        title: { type: String, required: true, trim: true, maxlength: 300 },
        body: { type: String, default: "", maxlength: 40000 },
        author: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
        community: { type: mongoose.Schema.Types.ObjectId, ref: "Community", required: true },
        upvotes: { type: [mongoose.Schema.Types.ObjectId], default: [], select: false },
        downvotes: { type: [mongoose.Schema.Types.ObjectId], default: [], select: false },
        score: { type: Number, default: 0 },
        commentCount: { type: Number, default: 0 },
        editedAt: { type: Date, default: null },
    },
    { timestamps: true }
);

postSchema.index({ community: 1, createdAt: -1, _id: -1 }); // for new sorting
postSchema.index({ community: 1, score: -1, createdAt: -1, _id: -1 }); // for top sorting

// Profile posts
postSchema.index({ author: 1, community: null, createdAt: -1, _id: -1 });
postSchema.index({ author: 1, community: null, score: -1, createdAt: -1, _id: -1 });

export default mongoose.model("Post", postSchema);

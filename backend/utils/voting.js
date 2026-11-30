import mongoose from "mongoose";
// Shared by posts and comments.
// value: 1 = upvote, -1 = downvote, 0 = remove vote

export async function applyVote(Model, id, userId, value) {
    const uid = new mongoose.Types.ObjectId(userId);
    const arr = (field) => ({ $ifNull: [`$${field}`, []] });
    const add = (field) => ({ $setUnion: [arr(field), [uid]] });
    const remove = (field) => ({ $setDifference: [arr(field), [uid]] });

    const pipeline = [
        {
            $set: {
                upvotes: value === 1 ? add("upvotes") : remove("upvotes"),
                downvotes: value === -1 ? add("downvotes") : remove("downvotes"),
            },
        },
        { $set: { score: { $subtract: [{ $size: "$upvotes" }, { $size: "$downvotes" }] } } },
    ];

    return Model.findOneAndUpdate({ _id: id }, pipeline, {
        returnDocument: "after",
        projection: { score: 1 },
    });
}
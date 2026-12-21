import mongoose from "mongoose";
import Post from "../models/Post.js";
import { summarizePostContent } from "../services/aiService.js";
import { sendResponse } from "../utils/apiResponse.js";

// POST /api/ai/posts/:id/summarize
export async function summarizePost(req, res) {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
        return sendResponse(res, 400, null, "invalid post id");
    }

    const post = await Post.findById(id)
        .populate("community", "name")
        .populate("author", "username");

    if (!post) {
        return sendResponse(res, 404, null, "post not found");
    }
    if (post.deletedBy) {
        return sendResponse(res, 400, null, "cannot summarize a deleted post");
    }

    try {
        const summary = await summarizePostContent(post);
        return sendResponse(
            res,
            200,
            { postId: post._id, summary },
            "post summarized successfully"
        );
    } catch (error) {
        const status = error.statusCode || error.status || 502;
        return sendResponse(
            res,
            status,
            null,
            error.message === "GEMINI_API_KEY is not configured on the server"
                ? "AI service is not configured"
                : status === 503
                    ? "AI model is busy right now, please try again shortly"
                    : "unable to generate summary right now"
        );
    }
}
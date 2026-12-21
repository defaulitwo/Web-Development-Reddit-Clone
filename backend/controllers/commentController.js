import Comment from "../models/Comment.js";
import Post from "../models/Post.js";
import CommunityMember from "../models/CommunityMember.js";
import { sendResponse } from "../utils/apiResponse.js";
import { applyVote } from "../utils/voting.js";
import { paginate } from "../utils/pagination.js";
import Community from "../models/Community.js";

// POST /api/posts/:postId/comments    body: { body, parent? }
// parent = id of the comment being replied to
export async function createComment(req, res) {
    const { postId } = req.params;
    const { body, parent } = req.body;

    if (!(await Post.exists({ _id: postId, deletedBy: null })))
        return sendResponse(res, 404, null, "post does not exist or was deleted");

    const post = await Post.findOne({ _id: postId, deletedBy: null }).select("community");
    if (!post)
        return sendResponse(res, 404, null, "post does not exist or was deleted");

    if (!(await CommunityMember.exists({ user: req.user.id, community: post.community })))
        return sendResponse(res, 403, null, "you must join this community to comment");


    if (parent && !(await Comment.exists({ _id: parent, post: postId })))
        return sendResponse(res, 400, null, "parent comment is not in this post");

    const comment = await Comment.create({
        post: postId,
        author: req.user.id,
        parent: parent || null,
        body,
    });
    await Post.updateOne({ _id: postId }, { $inc: { commentCount: 1 } });

    return sendResponse(res, 201, comment);
}

// GET /api/posts/:postId/comments?sort=new|top
export async function getComments(req, res) {

    const filter = {
        post: req.params.postId
    };
    const sort = req.query.sort === "top"
        ? { score: -1, createdAt: 1, _id: -1 }
        : { createdAt: 1, _id: 1 };

    const result = await paginate(Comment, filter, req.query, {
        sort,
        populate: [
            { path: "author", select: "username" }
        ]
    });

    return sendResponse(res, 200, result);
}

// GET /api/comments/:id
export async function getCommentById(req, res) {
    const comment = await Comment.findById(req.params.id).populate("author", "username");
    if (!comment) return sendResponse(res, 404);

    return sendResponse(res, 200, comment);
}

// PATCH /api/comments/:id    body: { body }   (author only)
export async function updateComment(req, res) {
    const comment = await Comment.findById(req.params.id);
    if (!comment) return sendResponse(res, 404);
    const post = await Post.findById(comment.post);
    if (!post) return sendResponse(res, 404, null, "post not found");
    if (post.deletedBy) return sendResponse(res, 400, null, "post was deleted")
    if (comment.author.toString() !== req.user.id) return sendResponse(res, 403);
    if (comment.deletedBy) return sendResponse(res, 400, null, "comment was deleted");

    comment.body = req.body.body;
    comment.editedAt = new Date();
    await comment.save();

    return sendResponse(res, 200, comment);
}

// DELETE /api/comments/:id   (author only)
// Soft delete (like Reddit's "[deleted]") so replies under it are not orphaned.
export async function deleteComment(req, res) {
    const comment = await Comment.findById(req.params.id);
    if (!comment) return sendResponse(res, 404);
    if (comment.deletedBy) return sendResponse(res, 400, null, "comment already deleted");

    const isAuthor = comment.author.toString() === req.user.id;
    let isModerator = false;

    if (!isAuthor) {
        const post = await Post.findById(comment.post);
        const community = post ? await Community.findById(post.community) : null;
        isModerator = Boolean(
            community &&
            (community.creator.toString() === req.user.id ||
                community.moderators.some((id) => id.toString() === req.user.id))
        );
    }

    if (!isAuthor && !isModerator) return sendResponse(res, 403);

    comment.body = isAuthor ? "[deleted]" : "[removed]";
    comment.deletedBy = isAuthor ? "author" : "moderator";
    await comment.save();

    return sendResponse(res, 200);
}

// PUT /api/comments/:id/vote    body: { value: 1 | -1 | 0 }
export async function voteComment(req, res) {
    const value = req.body.value;
    if (![1, -1, 0].includes(value))
        return sendResponse(res, 400, null, "value must be 1, -1 or 0");

    const comment = await Comment.findById(req.params.id);
    if (!comment) return sendResponse(res, 404, null, "comment not found");
    if (comment.deletedBy) return sendResponse(res, 400, null, "cannot vote on a deleted comment");  // Prevent voting on deleted comments

    const post = await Post.findById(comment.post);
    if (!post || post.deletedBy) return sendResponse(res, 400, null, "cannot vote on a comment under a deleted post"); // Prevent voting on comments under deleted posts

    const result = await applyVote(Comment, "Comment", req.params.id, req.user.id, value);
    if (!result) return sendResponse(res, 404, null, "comment not found");

    return sendResponse(res, 200, { score: result.score, value: req.body.value });
}
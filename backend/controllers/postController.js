import Post from "../models/Post.js";
import Comment from "../models/Comment.js";
import Community from "../models/Community.js";
import CommunityMember from "../models/CommunityMember.js";
import { sendResponse } from "../utils/apiResponse.js";
import { applyVote } from "../utils/voting.js";
import { paginate } from "../utils/pagination.js";

// POST /api/posts            body: { title, body, community }
export async function createPost(req, res) {
    const { title, body, community } = req.body;

    if (!(await Community.exists({ _id: community, isDeleted: false })))
        return sendResponse(res, 404, null, "community does not exist");

    if (!(await CommunityMember.exists({ user: req.user.id, community })))
        return sendResponse(res, 403, null, "you must join the community to create a post");

    const post = await Post.create({ title, body, community, author: req.user.id });
    return sendResponse(res, 201, post);
}

// GET /api/posts?
export async function getPosts(req, res) {
    let filter = {};
    if (req.query.community) {
        if (!(await Community.exists({ _id: req.query.community, isDeleted: false })))
            return sendResponse(res, 404, null, "community does not exist");
        filter = { community: req.query.community };
    } else {
        const deletedCommunities = await Community.find({ isDeleted: true }).select("_id");
        const deletedIds = deletedCommunities.map((c) => c._id);
        if (deletedIds.length > 0) filter = { community: { $nin: deletedIds } };
    }
    const sort = req.query.sort === "top"
        ? { score: -1, createdAt: -1, _id: -1 }
        : { createdAt: -1, _id: -1 };
    const result = await paginate(Post, filter, req.query, {
        sort,
        populate: [
            { path: "author", select: "username" },
            { path: "community", select: "name" }
        ]
    });

    return sendResponse(res, 200, result);
}

// GET /api/posts/:id
export async function getPostById(req, res) {
    const post = await Post.findById(req.params.id)
        .populate("author", "username")
        .populate("community", "name");
    if (!post) return sendResponse(res, 404);

    return sendResponse(res, 200, post);
}

// PATCH /api/posts/:id    
export async function updatePost(req, res) {
    const post = await Post.findById(req.params.id);
    if (!post) return sendResponse(res, 404);
    if (post.deletedBy) return sendResponse(res, 400, null, "post was deleted");
    if (post.author.toString() !== req.user.id) return sendResponse(res, 403);

    if (req.body.title !== undefined) post.title = req.body.title;
    if (req.body.body !== undefined) post.body = req.body.body;
    post.editedAt = new Date();
    await post.save();

    return sendResponse(res, 200, post);
}

// DELETE /api/posts/:id      
export async function deletePost(req, res) {
    const post = await Post.findById(req.params.id);
    if (!post) return sendResponse(res, 404);
    if (post.deletedBy) return sendResponse(res, 400, null, "post already deleted");

    const community = await Community.findById(post.community);
    if (!community) return sendResponse(res, 404);
    const isAuthor = post.author.toString() === req.user.id;

    const isModerator = community.moderators.some(id => id.toString() === req.user.id);

    if (!isAuthor && !isModerator)
        return sendResponse(res, 403);

    post.body = "[deleted]";
    post.deletedBy = isAuthor ? "author" : "moderator";
    await post.save();

    return sendResponse(res, 200);
}

// PUT /api/posts/:id/vote    body: { value: 1 | -1 | 0 }
export async function votePost(req, res) {
    const value = req.body.value;
    if (![1, -1, 0].includes(value))
        return sendResponse(res, 400, null, "value must be 1, -1 or 0");
    const target = await Post.findById(req.params.id, { deletedBy: 1 });
    if (!target) return sendResponse(res, 404);
    if (target.deletedBy) return sendResponse(res, 400, null, "post was deleted");

    const post = await applyVote(Post, "Post", req.params.id, req.user.id, value);
    return sendResponse(res, 200, { score: post.score, value });
}
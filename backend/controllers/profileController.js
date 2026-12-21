import User from "../models/User.js";
import Profile from "../models/Profile.js";
import Community from "../models/Community.js";
import CommunityMember from "../models/CommunityMember.js";
import Post from "../models/Post.js";
import Comment from "../models/Comment.js";
import { sendResponse } from "../utils/apiResponse.js";
import { paginate } from "../utils/pagination.js";

async function resolveUserId(req) {
    if (!req.params.username) return req.user.id;
    const user = await User.findOne({
        username: req.params.username.trim().toLowerCase(),
        isDeleted: false,
    }).select("_id");
    return user ? user._id : null;
}

export async function getProfile(req, res) {
    const { username } = req.params;

    if (!username || !username.trim())
        return sendResponse(res, 400, null, "username is required");

    const user = await User.findOne({
        username: username.trim().toLowerCase(),
        isDeleted: false,
    }).select("_id username");

    if (!user)
        return sendResponse(res, 404, null, "user profile not found");

    const profile = await Profile.findOne({
        user: user._id,
    }).select("displayName bio avatar banner createdAt updatedAt");

    const result = {
        user,
        profile: profile || {
            displayName: "",
            bio: "",
            avatar: "",
            banner: "",
        },
    };

    return sendResponse(
        res,
        200,
        result,
        "profile retrieved successfully"
    );
}

export async function getmyProfile(req, res) {

    const user = await User.findOne({
        _id: req.user.id,
        isDeleted: false,
    }).select("_id username");

    if (!user)
        return sendResponse(res, 404, null, "user not found");

    const profile = await Profile.findOne({
        user: user._id,
    }).select("displayName bio avatar banner createdAt updatedAt");

    const result = {
        user,
        profile: profile || {
            displayName: "",
            bio: "",
            avatar: "",
            banner: "",
        },
    };

    return sendResponse(
        res,
        200,
        result,
        "your profile retrieved successfully"
    );
}

export async function updateProfile(req, res) {
    const { displayName, bio, avatar, banner } = req.body;

    if (
        displayName === undefined &&
        bio === undefined &&
        avatar === undefined &&
        banner === undefined
    )
        return sendResponse(res, 400, null, "no profile information provided");

    const user = await User.findOne({
        _id: req.user.id,
        isDeleted: false,
    }).select("_id username");

    if (!user)
        return sendResponse(res, 404, null, "user not found");

    let profile = await Profile.findOne({
        user: user._id,
    });

    if (!profile) {
        profile = new Profile({
            user: user._id,
        });
    }

    if (displayName !== undefined) {
        if (typeof displayName !== "string")
            return sendResponse(res, 400, null, "display name must be a string");

        if (displayName.trim().length > 30)
            return sendResponse(res, 400, null, "display name cannot exceed 30 characters");

        profile.displayName = displayName.trim();
    }

    if (bio !== undefined) {
        if (typeof bio !== "string")
            return sendResponse(res, 400, null, "bio must be a string");

        if (bio.trim().length > 300)
            return sendResponse(res, 400, null, "bio cannot exceed 300 characters");

        profile.bio = bio.trim();
    }

    if (avatar !== undefined) {
        if (typeof avatar !== "string")
            return sendResponse(res, 400, null, "avatar must be a string");

        profile.avatar = avatar.trim();
    }

    if (banner !== undefined) {
        if (typeof banner !== "string")
            return sendResponse(res, 400, null, "banner must be a string");

        profile.banner = banner.trim();
    }

    await profile.save();

    return sendResponse(
        res,
        200,
        {
            user,
            profile,
        },
        "profile updated successfully"
    );
}


export async function get_user_communities(req, res) {


    const userId = await resolveUserId(req);
    if (!userId) return sendResponse(res, 404, null, "user profile not found");

    const memberships = await CommunityMember.find({
        user: userId,
    }).select("community");

    const communityIds = memberships.map(
        member => member.community
    );

    const filter = {
        isDeleted: false,
        $or: [
            { creator: userId },
            { _id: { $in: communityIds } },
        ],
    };

    const result = await paginate(
        Community,
        filter,
        req.query,
        {
            sort: { createdAt: -1, _id: -1 },
            select: "name lowername creator moderators membercount icon backgroundbanner description createdAt",
        }
    );

    return sendResponse(res, 200, result, "your communities retrieved successfully");
}


export async function get_user_posts(req, res) {


    const userId = await resolveUserId(req);
    if (!userId) return sendResponse(res, 404, null, "user profile not found");

    const deletedCommunities = await Community.find({ isDeleted: true }).select("_id");
    const deletedCommunityIds = deletedCommunities.map((community) => community._id);

    const result = await paginate(
        Post,
        {
            author: userId,
            deletedBy: null,
            community: { $nin: deletedCommunityIds },
        },
        req.query,
        {
            sort: { createdAt: -1, _id: -1 },
            populate: {
                path: "community",
                select: "name lowername icon",
            },
        }
    );

    return sendResponse(
        res,
        200,
        result,
        "your posts retrieved successfully"
    );
}

export async function get_user_comments(req, res) {
    const userId = await resolveUserId(req);
    if (!userId) return sendResponse(res, 404, null, "user profile not found");

    const result = await paginate(
        Comment,
        {
            author: userId,
            deletedBy: null,
        },
        req.query,
        {
            sort: { createdAt: -1, _id: -1 },
            populate: [
                { path: "author", select: "username" },
                {
                    path: "post",
                    select: "title community deletedBy",
                    populate: { path: "community", select: "name lowername icon" },
                },
            ],
        }
    );

    return sendResponse(
        res,
        200,
        result,
        "your comments retrieved successfully"
    );
}
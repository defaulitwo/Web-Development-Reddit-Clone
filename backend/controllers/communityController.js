import Community from "../models/Community.js";
import CommunityMember from "../models/CommunityMember.js";
import { sendResponse } from "../utils/apiResponse.js";
import { paginate } from "../utils/pagination.js";
import User from "../models/User.js";
import Profile from "../models/Profile.js";
import mongoose from 'mongoose';

function validCommunityId(id) {
    return mongoose.isValidObjectId(id);
}
function sameId(first, second) {
    return (String(first) === String(second));
}
// function getUserId(req) {
//     const id = req.user && (req.user.id);
//     return id;
// }
// async function findCommunityByIdOrName(param) {
//     const raw = param?.trim();
//     if (!raw) return null;

//     if (validCommunityId(raw)) {
//         const byId = await Community.findById(raw);
//         if (byId) return byId;
//     }

//     return Community.findOne({ lowername: raw.toLowerCase() });
// }

export async function createCommunity(req, res) {
    const { name, icon, backgroundbanner, description } = req.body;
    const lowername = name.toLowerCase();

    const exists = await Community.findOne({ lowername, isDeleted: false });
    if (exists) {
        return sendResponse(res, 409, null, "community name already exists");
    }
    const community = await Community.create({
        name,
        lowername,
        creator: req.user.id,
        moderators: [req.user.id],
        membercount: 1,
        icon,
        backgroundbanner,
        description,
    });

    await CommunityMember.create({
        user: req.user.id,
        community: community._id,
    });

    return sendResponse(res, 201, { community }, "community created successfully");
}

// getCommunities

export async function getJoinedCommunities(req, res) {
    const memberships = await CommunityMember.find({ user: req.user.id }).select("community");
    const communityIds = memberships.map((membership) => membership.community);

    const result = await paginate(
        Community,
        { _id: { $in: communityIds }, isDeleted: false },
        req.query,
        {
            sort: { createdAt: -1, _id: -1 },
            select: "name lowername icon backgroundbanner description membercount creator",
        }
    );

    return sendResponse(res, 200, result, "joined communities retrieved successfully");
}

export async function getCommunities(req, res) {
    const result = await paginate(
        Community,
        { isDeleted: false },
        req.query,
        {
            sort: { createdAt: -1, _id: -1 },
            select: "name lowername icon backgroundbanner description membercount creator moderators createdAt",
        }
    );

    return sendResponse(res, 200, result, "communities retrieved successfully");
}

export async function getCommunity(req, res) {
    const { id } = req.params;

    const community = await Community.findOne({ _id: id, isDeleted: false })
        .populate("moderators", "username");
    if (!community)
        return sendResponse(res, 404, null, "community not found");

    return sendResponse(res, 200, { community }, "community retrieved successfully");
}

export async function updateCommunity(req, res) {
    const { name, icon, backgroundbanner, description } = req.body;
    const { id } = req.params;

    const community = await Community.findOne({ _id: id, isDeleted: false });
    if (!community)
        return sendResponse(res, 404, null, "community not found");

    if (!sameId(community.creator, req.user.id))
        return sendResponse(res, 403, null, "only the creator can update this community");

    if (name !== undefined) {
        const nextLowername = name.toLowerCase();

        const exists = await Community.findOne({
            lowername: nextLowername,
            isDeleted: false,
            _id: { $ne: community._id },
        });

        if (exists)
            return sendResponse(res, 409, null, "community name already exists");

        community.name = name;
        community.lowername = nextLowername;
    }

    if (icon !== undefined)
        community.icon = icon;

    if (backgroundbanner !== undefined)
        community.backgroundbanner = backgroundbanner;

    if (description !== undefined)
        community.description = description;

    await community.save();

    return sendResponse(res, 200, { community }, "community updated successfully");
}

export async function deleteCommunity(req, res) {
    const { id } = req.params;

    const community = await Community.findOne({ _id: id, isDeleted: false });
    if (!community)
        return sendResponse(res, 404, null, "community not found");

    if (!sameId(community.creator, req.user.id))
        return sendResponse(res, 403, null, "only the creator can delete this community");

    community.isDeleted = true;
    community.deletedAt = new Date();
    await community.save();

    return sendResponse(
        res,
        200,
        { id: community._id, name: community.name },
        "community deleted successfully"
    );
}

// hard deletion
// export async function deleteCommunity(req, res) {
//     const { id } = req.params;

//     if (!id || !id.trim())
//         return sendResponse(res, 400, null, "community id or name is required");

//     const community = await findCommunityByIdOrName(id);

//     if (!community)
//         return sendResponse(res, 404, null, "community not found");

//     if (!sameId(community.creator, req.user.id))
//         return sendResponse(res, 403, null, "only the creator can delete this community");

//     await CommunityMember.deleteMany({
//         community: community._id,
//     });

//     await Community.deleteOne({
//         _id: community._id,
//     });

//     return sendResponse(res, 200, { name: community.name }, "community deleted successfully");
// }

export async function joinCommunity(req, res) {
    const { id } = req.params;

    const community = await Community.findOne({ _id: id, isDeleted: false });
    if (!community)
        return sendResponse(res, 404, null, "community not found");

    const alreadyMember = await CommunityMember.findOne({
        user: req.user.id,
        community: community._id,
    });

    if (alreadyMember)
        return sendResponse(res, 200, { community }, "you have already joined this community");

    await CommunityMember.create({
        user: req.user.id,
        community: community._id,
    });

    const updatedCommunity = await Community.findByIdAndUpdate(
        community._id,
        { $inc: { membercount: 1 } },
        { returnDocument: "after" }
    );

    return sendResponse(res, 200, { community: updatedCommunity }, "you joined the community successfully");
}

export async function leaveCommunity(req, res) {
    const { id } = req.params;

    const community = await Community.findOne({ _id: id, isDeleted: false });
    if (!community)
        return sendResponse(res, 404, null, "community not found");

    if (sameId(community.creator, req.user.id))
        return sendResponse(res, 400, null, "the creator cannot leave their own community");

    const membership = await CommunityMember.findOneAndDelete({
        user: req.user.id,
        community: community._id,
    });

    if (!membership)
        return sendResponse(res, 400, null, "you have not joined this community");

    const updatedCommunity = await Community.findOneAndUpdate(
        {
            _id: community._id,
            membercount: { $gt: 1 },
        },
        {
            $inc: { membercount: -1 },
            $pull: { moderators: req.user.id },
        },
        { returnDocument: "after" }
    );

    return sendResponse(res, 200, { community: updatedCommunity }, "you left the community successfully");
}

export async function addModerator(req, res) {
    const { id } = req.params;

    const community = await Community.findOne({ _id: id, isDeleted: false });
    if (!community)
        return sendResponse(res, 404, null, "community not found");

    if (!sameId(community.creator, req.user.id))
        return sendResponse(res, 403, null, "only the creator can manage moderators");

    const target = await User.findOne({
        username: req.body.username.toLowerCase(),
        isDeleted: false,
    }).select("_id username");

    if (!target)
        return sendResponse(res, 404, null, "user not found");

    const isMember = await CommunityMember.findOne({
        user: target._id,
        community: community._id,
    });

    if (!isMember)
        return sendResponse(res, 400, null, "user must join the community before becoming a moderator");

    if (community.moderators.some((modId) => sameId(modId, target._id)))
        return sendResponse(res, 409, null, "user is already a moderator");

    const updatedCommunity = await Community.findByIdAndUpdate(
        community._id,
        { $addToSet: { moderators: target._id } },
        { returnDocument: "after" }
    ).populate("moderators", "username");

    return sendResponse(res, 200, { community: updatedCommunity }, "moderator added successfully");
}

export async function removeModerator(req, res) {
    const { id, username } = req.params;

    const community = await Community.findOne({ _id: id, isDeleted: false });
    if (!community)
        return sendResponse(res, 404, null, "community not found");

    if (!sameId(community.creator, req.user.id))
        return sendResponse(res, 403, null, "only the creator can manage moderators");

    const target = await User.findOne({
        username: username.toLowerCase(),
        isDeleted: false,
    }).select("_id username");

    if (!target)
        return sendResponse(res, 404, null, "user not found");

    if (sameId(community.creator, target._id))
        return sendResponse(res, 400, null, "cannot remove the creator as moderator");

    if (!community.moderators.some((modId) => sameId(modId, target._id)))
        return sendResponse(res, 404, null, "user is not a moderator");

    const updatedCommunity = await Community.findByIdAndUpdate(
        community._id,
        { $pull: { moderators: target._id } },
        { returnDocument: "after" }
    ).populate("moderators", "username");

    return sendResponse(res, 200, { community: updatedCommunity }, "moderator removed successfully");
}

export async function getCommunityMembers(req, res) {
    const { id } = req.params;

    const community = await Community.findOne({ _id: id, isDeleted: false }).select("_id");
    if (!community)
        return sendResponse(res, 404, null, "community not found");

    const memberIds = await CommunityMember.find({ community: community._id }).distinct("user");

    const q = String(req.query.q || "").trim();
    const filter = { _id: { $in: memberIds }, isDeleted: false };
    if (q) {
        const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        filter.username = { $regex: `^${escaped}`, $options: "i" };
    }

    const result = await paginate(User, filter, req.query, {
        sort: { username: 1, _id: 1 },
        select: "_id username",
    });

    const userIds = result.items.map((u) => u._id);
    const profiles = await Profile.find({ user: { $in: userIds } }).select("user displayName avatar");
    const profileMap = new Map(profiles.map((p) => [String(p.user), p]));

    const items = result.items.map((u) => {
        const prof = profileMap.get(String(u._id));
        return {
            id: u._id,
            username: u.username,
            displayName: prof?.displayName || "",
            avatar: prof?.avatar || "",
        };
    });

    return sendResponse(
        res,
        200,
        { items, pagination: result.pagination },
        "community members retrieved successfully"
    );
}
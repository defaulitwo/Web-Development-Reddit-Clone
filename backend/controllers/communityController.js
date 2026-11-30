import Community from "../models/Community.js";
import CommunityMember from "../models/CommunityMember.js";
import { sendResponse } from "../utils/apiResponse.js";
import mongoose from 'mongoose';

function validCommunityId(id) {
    return mongoose.isValidObjectId(id);
}
function sameId(first, second) {
    return (String(first) === String(second));
}
function getUserId(req) {
  const id = req.user && (req.user.id);
  return id;
}

export async function createCommunity(req,res) {
    if (req.user == null) {
        return sendResponse(res, 401, null, "Login is required");
    }
    const {name,icon,backgroundbanner,description} = req.body;
    if(typeof name !== "string" || !name.trim())
        return sendResponse(res, 400, null, "name of the community is required");
    const trimmedname = name.trim();
    const lowername = trimmedname.toLowerCase();
    const exists = await Community.findOne({lowername});
    if(exists)
        return sendResponse(res, 409, null, "community name already exists");
    
    const community = await Community.create({
        name: trimmedname,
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

    return sendResponse(res, 201, community)
}

// getCommunities

export async function getJoinedCommunities(req,res) {
    
    const allJoinedCommunities = await CommunityMember.find({user: req.user.id })
    .populate("community","name lowername icon backgroundbanner description membercount creator");
    const activeJoinedCommunities = allJoinedCommunities.map((allJoinedCommunities) => allJoinedCommunities.community).filter(Boolean);
    return sendResponse(res,200,activeJoinedCommunities);

}

export async function updateCommunity(req, res) {
    const id = req.params.id;
    const { name, icon, backgroundbanner, description } = req.body;

    if (!getUserId(req))
        return sendResponse(res, 401, null, "Login is required");

    if (!validCommunityId(id))
        return sendResponse(res, 400, null, "invalid community id");

    const community = await Community.findById(id);

    if (!community)
        return sendResponse(res, 404, null, "community not found");

    if (!sameId(community.creator, req.user.id))
        return sendResponse(res, 403, null, "only the creator can update this community");

    if (name !== undefined) {
        if (typeof name !== "string" || !name.trim())
            return sendResponse(res, 400, null, "community name cannot be empty");

        const trimmedname = name.trim();
        const lowername = trimmedname.toLowerCase();

        const exists = await Community.findOne({
            lowername,
            _id: { $ne: community._id },
        });

        if (exists)
            return sendResponse(res, 403, null, "community name already exists");

        community.name = trimmedname;
        community.lowername = lowername;
    }

    if (icon !== undefined)
        community.icon = icon;

    if (backgroundbanner !== undefined)
        community.backgroundbanner = backgroundbanner;

    if (description !== undefined)
        community.description = description;

    await community.save();

    return sendResponse(res, 200, community, "community updated successfully");
}



export async function deleteCommunity(req, res) {
    const id = req.params.id;
    if (!getUserId(req))
        return sendResponse(res, 401, null, "login is required");

    if (!validCommunityId(id))
        return sendResponse(res, 400, null, "invalid community id");

    const community = await Community.findById(id);

    if (!community)
        return sendResponse(res, 404, null, "community not found");

    if (!sameId(community.creator, req.user.id))
        return sendResponse(res, 403, null, "only the creator can delete this community");

    await CommunityMember.deleteMany({
        community: community._id,
    });

    await Community.deleteOne({
        _id: community._id,
    });

    return sendResponse(res, 200, { communityId: id }, "community deleted successfully");
}

export async function joinCommunity(req, res) {
    const id = req.params.id;

    if (!getUserId(req))
        return sendResponse(res, 401, null, "login is required");

    if (!validCommunityId(id))
        return sendResponse(res, 400, null, "invalid community id");

    const community = await Community.findById(id);

    if (!community)
        return sendResponse(res, 404, null, "community not found");


    const alreadyMember = await CommunityMember.findOne({
        user: req.user.id,
        community: community._id,
    });

    if (alreadyMember)
        return sendResponse(res, 200, community, "you have already joined this community");

    await CommunityMember.create({
            user: req.user.id,
            community: community._id,
    });

    const updatedCommunity = await Community.findByIdAndUpdate(
        community._id,
        { $inc: { membercount: 1 } },
        { new: true }
    );

    return sendResponse(res,200,updatedCommunity,"you joined the community successfully");
}


export async function leaveCommunity(req, res) {
    const id = req.params.id;

    if (!getUserId(req))
        return sendResponse(res, 401, null, "login is required");

    if (!validCommunityId(id))
        return sendResponse(res, 400, null, "invalid community id");

    const community = await Community.findById(id);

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
        { $inc: { membercount: -1 } },
        { new: true }
    );

    return sendResponse(res,200,updatedCommunity,"you left the community successfully");
}
// profile
// return user communities , return user posts , return user comments
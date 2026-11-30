import Community from "../models/Community.js";
import CommunityMember from "../models/CommunityMember.js";
import { sendResponse } from "../utils/apiResponse.js";


export async function createCommunity(req,res) {
    const {name,icon,backgroundbanner,description} = req.body;
    if(!name || !name.trim())
        return sendResponse(res, 400, null, "name of the community is required");
    const trimmedname = name.trim();
    const lowername = trimmedname.toLowerCase();
    const exists = await Community.findOne({lowername});
    if(exists)
        return sendResponse(res, 409, null, "community name already exists");
    
    const community = await Community.create({
        name: trimmedname,
        lowername,
        creator: req.user._id,
        moderators: [req.user._id],
        membercount: 1,
        icon,
        backgroundbanner,
        description,
    });
    
    await CommunityMember.create({
        user: req.user._id,
        community: community._id,
    });

    return sendResponse(res, 201, community)
}
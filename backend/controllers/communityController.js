import Community from "../models/Community.js";
import CommunityMember from "../models/CommunityMember.js";


export async function createCommunity(req,res) {
    const {name,icon,backgroundbanner,description} = req.body;
    if(!name || !name.trim())
        return res.status(400).json({message: "name of the community is required"});
    const trimmedname = name.trim();
    const lowername = trimmedname.toLowerCase();
    const exists = await Community.findOne({lowername});
    if(exists)
        return res.status(409).json({message: "Community name already exists"});
    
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

    return res.status(201).json({community,});
}
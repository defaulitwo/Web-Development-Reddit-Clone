import mongoose from "mongoose";
import User from "../models/User.js";
import Profile from "../models/Profile.js";
import Conversation from "../models/Conversation.js";
import Message from "../models/Message.js";
import { sendResponse } from "../utils/apiResponse.js";
import { paginate } from "../utils/pagination.js";
import { emitToUser } from "../utils/socket.js";

const sameId = (a, b) => String(a) === String(b);
const participantKeyFor = (a, b) => [String(a), String(b)].sort().join("_");
const otherParticipantId = (conv, userId) => conv.participants.find((p) => !sameId(p, userId));

// returns the conversation only if the logged-in user is one of its 2 participants
async function findMyConversation(id, userId) {
    const conv = await Conversation.findById(id);
    if (!conv || !conv.participants.some((p) => sameId(p, userId))) return null;
    return conv;
}

// Map(userId -> { _id, username, displayName, avatar })
async function describeUsers(userIds) {
    const [users, profiles] = await Promise.all([
        User.find({ _id: { $in: userIds } }).select("_id username isDeleted"),
        Profile.find({ user: { $in: userIds } }).select("user displayName avatar"),
    ]);
    const profileMap = new Map(profiles.map((p) => [String(p.user), p]));
    return new Map(
        users.map((u) => [
            String(u._id),
            {
                _id: u._id,
                username: u.isDeleted ? "[deleted user]" : u.username,
                displayName: profileMap.get(String(u._id))?.displayName || "",
                avatar: profileMap.get(String(u._id))?.avatar || "",
            },
        ])
    );
}

// POST /api/chats    body: { username }   -> find or create the 1-to-1 conversation
export async function startConversation(req, res) {
    const target = await User.findOne({
        username: req.body.username.toLowerCase(),
        isDeleted: false,
    }).select("_id");

    if (!target) return sendResponse(res, 404, null, "user not found");
    if (sameId(target._id, req.user.id))
        return sendResponse(res, 400, null, "you cannot message yourself");

    const participantKey = participantKeyFor(req.user.id, target._id);
    let conv = await Conversation.findOne({ participantKey });

    if (!conv) {
        try {
            conv = await Conversation.create({
                participants: [req.user.id, target._id],
                participantKey,
            });
        } catch (error) {
            // two simultaneous requests: the unique index rejects the second one
            if (error.code !== 11000) throw error;
            conv = await Conversation.findOne({ participantKey });
        }
    }

    return sendResponse(res, 200, { conversationId: conv._id });
}

// GET /api/chats    -> inbox (conversations that have at least one message)
export async function listConversations(req, res) {
    const convs = await Conversation.find({
        participants: req.user.id,
        lastMessageAt: { $ne: null },
    })
        .sort({ lastMessageAt: -1, _id: -1 })
        .limit(50);

    const people = await describeUsers(convs.map((c) => otherParticipantId(c, req.user.id)));

    const unreadRows = await Message.aggregate([
        {
            $match: {
                conversation: { $in: convs.map((c) => c._id) },
                sender: { $ne: new mongoose.Types.ObjectId(req.user.id) },
                readAt: null,
            },
        },
        { $group: { _id: "$conversation", count: { $sum: 1 } } },
    ]);
    const unreadMap = new Map(unreadRows.map((r) => [String(r._id), r.count]));

    const conversations = convs.map((c) => ({
        _id: c._id,
        other: people.get(String(otherParticipantId(c, req.user.id))) || null,
        lastMessage: c.lastMessage,
        lastMessageAt: c.lastMessageAt,
        unreadCount: unreadMap.get(String(c._id)) || 0,
    }));

    return sendResponse(res, 200, { conversations });
}

// GET /api/chats/unread-count    -> number for the header badge
export async function getUnreadCount(req, res) {
    const ids = await Conversation.find({ participants: req.user.id }).distinct("_id");
    const count = await Message.countDocuments({
        conversation: { $in: ids },
        sender: { $ne: req.user.id },
        readAt: null,
    });
    return sendResponse(res, 200, { count });
}

// GET /api/chats/:id    -> who am I talking to
export async function getConversation(req, res) {
    const conv = await findMyConversation(req.params.id, req.user.id);
    if (!conv) return sendResponse(res, 404, null, "conversation not found");

    const otherId = otherParticipantId(conv, req.user.id);
    const people = await describeUsers([otherId]);

    return sendResponse(res, 200, {
        conversation: { _id: conv._id, other: people.get(String(otherId)) || null },
    });
}

// GET /api/chats/:id/messages?limit=&after=    -> newest first (frontend reverses)
export async function getMessages(req, res) {
    const conv = await findMyConversation(req.params.id, req.user.id);
    if (!conv) return sendResponse(res, 404, null, "conversation not found");

    const result = await paginate(Message, { conversation: conv._id }, req.query, {
        sort: { createdAt: -1, _id: -1 },
    });

    return sendResponse(res, 200, result);
}

// POST /api/chats/:id/messages    body: { body }
export async function sendMessage(req, res) {
    const conv = await findMyConversation(req.params.id, req.user.id);
    if (!conv) return sendResponse(res, 404, null, "conversation not found");

    const msg = await Message.create({
        conversation: conv._id,
        sender: req.user.id,
        body: req.body.body,
    });

    conv.lastMessage = { body: msg.body, sender: msg.sender, createdAt: msg.createdAt };
    conv.lastMessageAt = msg.createdAt;
    await conv.save();

    const payload = {
        _id: msg._id,
        conversation: msg.conversation,
        sender: msg.sender,
        body: msg.body,
        readAt: msg.readAt,
        createdAt: msg.createdAt,
    };

    // real-time push: receiver + the sender's other open tabs
    emitToUser(otherParticipantId(conv, req.user.id), "message:new", payload);
    emitToUser(req.user.id, "message:new", payload);

    return sendResponse(res, 201, { chatMessage: payload });
}

// PUT /api/chats/:id/read    -> mark the other user's messages as read
export async function markRead(req, res) {
    const conv = await findMyConversation(req.params.id, req.user.id);
    if (!conv) return sendResponse(res, 404, null, "conversation not found");

    const result = await Message.updateMany(
        { conversation: conv._id, sender: { $ne: req.user.id }, readAt: null },
        { $set: { readAt: new Date() } }
    );

    if (result.modifiedCount > 0) {
        emitToUser(otherParticipantId(conv, req.user.id), "message:read", {
            conversation: conv._id,
            readerId: req.user.id,
        });
    }

    return sendResponse(res, 200, { updated: result.modifiedCount });
}
import mongoose from 'mongoose';
const communityMemberSchema = new mongoose.Schema(
    {
        community: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Community",
            required: true,
        },

        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        }

    },
    { timestamps: true }
);

communityMemberSchema.index({ community: 1, user: 1 }, { unique: true });
// gurantees any user join a specific community once under any circumstances even concurrent requests
communityMemberSchema.index({ user: 1 });
export default mongoose.model("CommunityMember", communityMemberSchema);
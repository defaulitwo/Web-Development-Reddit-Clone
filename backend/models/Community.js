import mongoose from 'mongoose';
const communitySchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, "Community name is required"],
            // unique: true,
            trim: true,
            minlength: [3, "Community name can't be less than 3 characters"],
            maxlength: [21, "Community name can't be more than 21 characters"],
            match: [/^[a-zA-Z0-9_]+$/, "only letters & numbers & underscore are allowed"],

        },

        lowername: {
            type: String,
            required: [true, "Community name is required"],
            // unique: true,
            lowercase: true,
        }, // we use name to display it the same way the user wrote at first
        //and we use lowername to check each time wether the name exists or not and to check any logic
        //no need to handle any name logic in lowername since it is handled in name

        creator: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        }, // the user that calss create community is automatically the creator

        moderators: [{
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
        },],
        membercount: {
            type: Number,
            default: 1,// the creator
            min: 1,// cannot be negative if we won't allow admin to leave so we need to set this to 1
        },
        icon: {
            type: String,// url for the image
            default: "",
        },
        backgroundbanner: {
            type: String,// url for the image
            default: "",
        },
        description: {
            type: String,
            trim: true,
            maxlength: [500, "description can't exceed 500 characters"],
            default: "",
        },
        isDeleted: {
            type: Boolean,
            default: false,
        },
        deletedAt: {
            type: Date,
            default: null,
        },
    },
    { timestamps: true }//so we can store creating and updating dates in case we add filters

);

// communitySchema.index({lowername: 1});//index for searching on lowername in ascending order
// if (unique: true) creates one so we can remove this
communitySchema.index({ name: 1 }, { unique: true, partialFilterExpression: { isDeleted: false } }
);
communitySchema.index({ lowername: 1 }, { unique: true, partialFilterExpression: { isDeleted: false } }
);

export default mongoose.model("Community", communitySchema);
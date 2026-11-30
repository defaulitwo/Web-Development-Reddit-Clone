import mongoose from "mongoose";
const { Schema, model } = mongoose

const userSchema = mongoose.Schema(
    {
        // required: true -> can't be empty
        // unique: true -> creates a unique index; it is not a Mongoose validator. Duplicate values produce MongoDB duplicate-key errors.
        // select: false -> doesn't when  queried by default, to prevent security critical fields from accidentally leaking into api response
        username: { 
            type: String, 
            required: [true, 'username is required'], 
            // unique: true,
            trim: true,
            lowercase: true, // ex: username Bob is equivalent to bob
            minlength: [3, 'username can be atleast 3 characters'],
            maxlength: [20, 'username can be at most 20 characters'],
            match: [/^[a-zA-Z0-9]+$/, 'username must be alpha-numeric'] 
        },
        email: {
            type: String,
            required: true,
            unique: true,
            trim: true,
            lowercase: true,
            match: /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/
        },
        passwordHash: { 
            type: String, 
            required: true, 
            select: false,
        },
        isDeleted: {
            type: Boolean,
            default: false
        },
        deletedAt: {
            type: Date,
            default: null
        }
    },
    {
        timestamps: true
    }
);

// enforce unique usernames only on users who are not deleted
userSchema.index(
    { username: 1 },
    {
      unique: true,
      partialFilterExpression: {
        isDeleted: false
      }
    }
  );

const User = mongoose.model('User', userSchema);

export default User;
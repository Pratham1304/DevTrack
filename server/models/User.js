const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const { env } = require("../config/env");

const userSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, "Name is required"],
            trim: true,
            minlength: [2, "Name must be at least 2 characters"],
            maxlength: [80, "Name must be at most 80 characters"]
        },
        email: {
            type: String,
            required: [true, "Email is required"],
            unique: true,
            lowercase: true,
            trim: true,
            maxlength: [254, "Email is too long"],
            match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Email is invalid"]
        },
        password: {
            type: String,
            required: [true, "Password is required"],
            // Validated against the plaintext (validation runs before the hash hook).
            // The full password policy lives in the auth validators; bcrypt only
            // uses the first 72 bytes, so longer input is rejected here as well.
            minlength: [8, "Password must be at least 8 characters"],
            maxlength: [72, "Password must be at most 72 characters"],
            select: false
        }
    },
    {
        timestamps: true
    }
);

// Hash on create and whenever the password changes.
// Note: query-level updates (findOneAndUpdate, updateOne) bypass this hook, so
// password changes must always go through document.save().
userSchema.pre("save", async function () {
    if (!this.isModified("password")) return;

    this.password = await bcrypt.hash(this.password, env.BCRYPT_ROUNDS);
});

// The document must have been loaded with .select("+password").
userSchema.methods.comparePassword = function (candidate) {
    if (!this.password || typeof candidate !== "string") return Promise.resolve(false);

    return bcrypt.compare(candidate, this.password);
};

userSchema.set("toJSON", {
    transform: (doc, ret) => {
        ret.id = ret._id.toString();
        delete ret._id;
        delete ret.__v;
        delete ret.password;
        return ret;
    }
});

const User = mongoose.model("User", userSchema);

module.exports = User;

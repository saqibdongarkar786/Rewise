const mongoose = require("mongoose");

const leetCodeSnapshotSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true
        },

        fetchedAt: {
            type: Date,
            default: Date.now
        },

        expiresAt: {
            type: Date,
            required: true,
            index: true
        },

        totalSolved: {
            type: Number,
            default: 0
        },

        easySolved: {
            type: Number,
            default: 0
        },

        mediumSolved: {
            type: Number,
            default: 0
        },

        hardSolved: {
            type: Number,
            default: 0
        },

        topics: {
            type: [
                {
                    name: String,
                    solved: {
                        type: Number,
                        default: 0
                    }
                }
            ],
            default: []
        },

        submissions: {
            type: [
                {
                    date: Date,
                    count: {
                        type: Number,
                        default: 0
                    }
                }
            ],
            default: []
        },

        lastActivity: {
            type: Date,
            default: null
        },

        source: {
            type: String,
            default: "leetcode"
        },

        isDemo: {
            type: Boolean,
            default: false
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model(
    "LeetCodeSnapshot",
    leetCodeSnapshotSchema
);
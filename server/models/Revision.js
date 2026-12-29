const mongoose = require("mongoose");

const revisionSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true
        },

        concept: {
            type: String,
            required: true,
            trim: true
        },

        priorityScore: {
            type: Number,
            default: 0,
            min: 0,
            max: 100
        },

        priorityLevel: {
            type: String,
            default: "Low"
        },

        reason: {
            type: String,
            default: ""
        },

        recommendedAction: {
            type: String,
            default: ""
        },

        retentionAtCreation: {
            type: Number,
            default: 0,
            min: 0,
            max: 100
        },

        practiceGapAtCreation: {
            type: Number,
            default: 0,
            min: 0,
            max: 100
        },

        completed: {
            type: Boolean,
            default: false
        },

        completedAt: {
            type: Date,
            default: null
        },

        repetitionCount: {
            type: Number,
            default: 0
        },

        intervalDays: {
            type: Number,
            default: 1
        },

        nextReviewDate: {
            type: Date,
            default: null,
            index: true
        },

        lastReviewedAt: {
            type: Date,
            default: null
        },

        repetitionStage: {
            type: String,
            default: "Stage 1 (1-Day Interval)"
        }
    },
    {
        timestamps: true
    }
);

revisionSchema.index(
    {
        userId: 1,
        concept: 1
    },
    {
        unique: true,
        partialFilterExpression: {
            completed: false
        }
    }
);

module.exports = mongoose.model("Revision", revisionSchema);
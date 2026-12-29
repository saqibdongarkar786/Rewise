const mongoose = require("mongoose");

const skillSchema = new mongoose.Schema(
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

        category: {
            type: String,
            default: "Algorithms"
        },

        theoryScore: {
            type: Number,
            default: 0,
            min: 0,
            max: 100
        },

        practiceScore: {
            type: Number,
            default: 0,
            min: 0,
            max: 100
        },

        practiceGap: {
            type: Number,
            default: 0,
            min: 0,
            max: 100
        },

        overallScore: {
            type: Number,
            default: 0,
            min: 0,
            max: 100
        },

        status: {
            type: String,
            default: "Developing"
        },

        priorityScore: {
            type: Number,
            default: 0,
            min: 0,
            max: 100
        },

        importance: {
            type: Number,
            default: 0.5
        },
        retention: {
    type: Number,
    default: 0,
    min: 0,
    max: 100
},

retentionStatus: {
    type: String,
    default: "No Evidence"
},

daysSinceActivity: {
    type: Number,
    default: null
},

memoryStrength: {
    type: Number,
    default: 1,
    min: 0
},

        practicalApplications: {
            type: [String],
            default: []
        }
    },
    {
        timestamps: true
    }
);

skillSchema.index(
    { userId: 1, concept: 1 },
    { unique: true }
);

module.exports = mongoose.model("Skill", skillSchema);
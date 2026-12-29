const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true
        },
        githubUsername: {
            type: String,
            trim: true,
            default: ""
        },
        leetcodeUsername: {
            type: String,
            trim: true,
            default: ""
        },
        demoMode: {
            type: Boolean,
            default: false
        },
        rankTier: {
            type: String,
            enum: ['Novice', 'Bronze', 'Silver', 'Gold', 'Diamond'],
            default: 'Novice'
        },
        unlockedThemes: {
            type: [String],
            default: ['default-light', 'default-dark']
        },
        activeTheme: {
            type: String,
            default: 'default-dark'
        },
        readinessScore: {
            type: Number,
            default: 0,
            index: true
        },
        theoryScore: {
            type: Number,
            default: 0
        },
        practiceScore: {
            type: Number,
            default: 0
        },
        rivalUsername: {
            type: String,
            trim: true,
            default: ""
        },
        currentStreak: {
            type: Number,
            default: 0
        },
        longestStreak: {
            type: Number,
            default: 0
        },
        lastActiveDate: {
            type: String,
            default: ""
        },
        streakActiveToday: {
            type: Boolean,
            default: false
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model("User", userSchema);
const mongoose = require("mongoose");

const githubSnapshotSchema = new mongoose.Schema(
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

        username: {
            type: String,
            required: true,
            trim: true
        },

        totalRepositories: {
            type: Number,
            default: 0
        },

        totalCommits: {
            type: Number,
            default: 0
        },

        languages: {
            type: [
                {
                    name: {
                        type: String,
                        required: true
                    },
                    bytes: {
                        type: Number,
                        default: 0
                    },
                    percentage: {
                        type: Number,
                        default: 0
                    }
                }
            ],
            default: []
        },

        repositories: {
            type: [
                {
                    name: {
                        type: String,
                        required: true
                    },

                    description: {
                        type: String,
                        default: ""
                    },

                    stars: {
                        type: Number,
                        default: 0
                    },

                    forks: {
                        type: Number,
                        default: 0
                    },

                    languages: {
                        type: [String],
                        default: []
                    },

                    topics: {
                        type: [String],
                        default: []
                    },

                    commits: {
                        type: Number,
                        default: 0
                    },

                    lastActivity: {
                        type: Date,
                        default: null
                    }
                }
            ],
            default: []
        },

        commitActivity: {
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
            default: "github"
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
    "GitHubSnapshot",
    githubSnapshotSchema
);
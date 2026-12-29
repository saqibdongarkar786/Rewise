const mongoose = require("mongoose");
const User = require("../models/User");
const GitHubSnapshot = require("../models/GitHubSnapshot");

const {
    fetchAndNormalizeGitHubData
} = require("../services/githubService");

const {
    createCacheDates,
    getCacheStatus
} = require("../services/cacheService");

const {
    demoGitHubData
} = require("../../demo/demoData");

const syncGitHub = async (req, res, next) => {
    let existingSnapshot = null;
    try {
        const { userId } = req.params;

        if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
            return res.status(400).json({
                success: false,
                data: null,
                error: {
                    code: "INVALID_USER_ID",
                    message: "Valid user ID is required."
                }
            });
        }

        console.log(`[GitHub] Sync requested for user: ${userId}`);

        const user = await User.findById(userId);

        if (!user) {
            return res.status(404).json({
                success: false,
                data: null,
                error: {
                    code: "USER_NOT_FOUND",
                    message: "Rewise user was not found."
                }
            });
        }

        console.log(
            `[GitHub] User found: ${user.githubUsername}`
        );

        if (!user.githubUsername) {
            return res.status(400).json({
                success: false,
                data: null,
                error: {
                    code: "GITHUB_USERNAME_MISSING",
                    message: "GitHub username is required."
                }
            });
        }

        existingSnapshot = await GitHubSnapshot
            .findOne({ userId })
            .sort({ fetchedAt: -1 });

        const cacheStatus =
            getCacheStatus(existingSnapshot);

        const demoMode =
            process.env.DEMO_MODE === "true" ||
            user.demoMode === true;

        /*
         * =========================================
         * DEMO MODE
         * =========================================
         */

        if (demoMode) {
            console.log("[GitHub] Demo mode enabled.");

            if (existingSnapshot?.isDemo) {
                console.log(
                    "[GitHub] Returning existing demo snapshot."
                );

                return res.json({
                    success: true,
                    data: {
                        snapshot: existingSnapshot,
                        source: "demo",
                        cacheStatus: "demo"
                    },
                    error: null
                });
            }

            console.log(
                "[GitHub] Creating demo GitHub snapshot."
            );

            const { fetchedAt, expiresAt } =
                createCacheDates();

            const snapshot =
                await GitHubSnapshot.create({
                    userId: user._id,
                    fetchedAt,
                    expiresAt,

                    username: user.githubUsername,

                    totalRepositories:
                        demoGitHubData.totalRepositories,

                    totalCommits:
                        demoGitHubData.totalCommits,

                    languages:
                        demoGitHubData.languages,

                    repositories:
                        demoGitHubData.repositories,

                    commitActivity:
                        demoGitHubData.commitActivity,

                    lastActivity:
                        demoGitHubData.lastActivity,

                    source: "github-demo",
                    isDemo: true
                });

            console.log(
                "[GitHub] Demo snapshot created."
            );

            return res.json({
                success: true,
                data: {
                    snapshot,
                    source: "demo",
                    cacheStatus: "demo"
                },
                error: null
            });
        }

        /*
         * =========================================
         * REAL DATA CACHE
         * =========================================
         */

        const forceSync = req.query.force === "true" || req.body?.force === true;

        if (cacheStatus === "fresh" && !forceSync) {
            console.log(
                "[GitHub] Returning fresh cached snapshot."
            );

            return res.json({
                success: true,
                data: {
                    snapshot: existingSnapshot,
                    source: "cache",
                    cacheStatus: "fresh"
                },
                error: null
            });
        }

        /*
         * =========================================
         * REAL GITHUB API
         * =========================================
         */

        console.log(
            `[GitHub] Fetching real GitHub data for: ${user.githubUsername}`
        );

        const normalizedData =
            await fetchAndNormalizeGitHubData(
                user.githubUsername
            );

        console.log(
            "[GitHub] GitHub data normalized successfully."
        );

        const { fetchedAt, expiresAt } =
            createCacheDates();

        const snapshot =
            await GitHubSnapshot.create({
                userId: user._id,
                fetchedAt,
                expiresAt,

                username:
                    normalizedData.username,

                totalRepositories:
                    normalizedData.totalRepositories,

                totalCommits:
                    normalizedData.totalCommits,

                languages:
                    normalizedData.languages,

                repositories:
                    normalizedData.repositories,

                commitActivity:
                    normalizedData.commitActivity,

                lastActivity:
                    normalizedData.lastActivity,

                source: "github",
                isDemo: false
            });

        console.log(
            "[GitHub] Real GitHub snapshot saved successfully."
        );

        return res.json({
            success: true,
            data: {
                snapshot,
                source: "github",
                cacheStatus: "refreshed"
            },
            error: null
        });

    } catch (error) {
        console.error(
            "[GitHub] Sync failed:",
            error
        );

        if (existingSnapshot) {
            console.log("[GitHub] Serving cached snapshot as fallback after fetch failure.");
            return res.json({
                success: true,
                data: {
                    snapshot: existingSnapshot,
                    source: "cache",
                    cacheStatus: "fallback",
                    warning: error.message
                },
                error: null
            });
        }

        next(error);
    }
};

module.exports = {
    syncGitHub
};
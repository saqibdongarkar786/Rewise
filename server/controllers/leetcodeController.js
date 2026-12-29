const mongoose = require("mongoose");
const User = require("../models/User");
const LeetCodeSnapshot = require("../models/LeetCodeSnapshot");

const {
    fetchAndNormalizeLeetCodeData
} = require("../services/leetcodeService");

const {
    createCacheDates,
    getCacheStatus
} = require("../services/cacheService");

const {
    demoLeetCodeData
} = require("../../demo/demoData");


const syncLeetCode = async (req, res, next) => {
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

        if (!user.leetcodeUsername) {
            return res.status(400).json({
                success: false,
                data: null,
                error: {
                    code: "LEETCODE_USERNAME_MISSING",
                    message: "LeetCode username is required."
                }
            });
        }

        existingSnapshot = await LeetCodeSnapshot
            .findOne({ userId })
            .sort({ fetchedAt: -1 });

        const cacheStatus = getCacheStatus(existingSnapshot);
        const forceSync = req.query.force === "true" || req.body?.force === true;

        // Return fresh cache only if not an explicit sync request
        if (cacheStatus === "fresh" && !forceSync) {
            return res.json({
                success: true,
                data: {
                    snapshot: existingSnapshot,
                    source: existingSnapshot.isDemo ? "demo" : "cache",
                    cacheStatus: "fresh"
                },
                error: null
            });
        }


        /*
         * DEMO MODE
         */
        if (process.env.DEMO_MODE === "true" || user.demoMode === true) {
            if (existingSnapshot?.isDemo) {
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

            const { fetchedAt, expiresAt } = createCacheDates();

            const snapshot = await LeetCodeSnapshot.create({
                userId: user._id,

                fetchedAt,
                expiresAt,

                totalSolved: demoLeetCodeData.totalSolved,
                easySolved: demoLeetCodeData.easySolved,
                mediumSolved: demoLeetCodeData.mediumSolved,
                hardSolved: demoLeetCodeData.hardSolved,

                topics: demoLeetCodeData.topics,
                submissions: demoLeetCodeData.submissions,

                lastActivity: demoLeetCodeData.lastActivity,

                source: "leetcode-demo",
                isDemo: true
            });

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


        // Real LeetCode API
        const normalizedData =
            await fetchAndNormalizeLeetCodeData(user.leetcodeUsername);

        const { fetchedAt, expiresAt } = createCacheDates();

        const snapshot = await LeetCodeSnapshot.create({
            userId: user._id,

            fetchedAt,
            expiresAt,

            totalSolved: normalizedData.totalSolved,
            easySolved: normalizedData.easySolved,
            mediumSolved: normalizedData.mediumSolved,
            hardSolved: normalizedData.hardSolved,

            topics: normalizedData.topics,
            submissions: normalizedData.submissions,

            lastActivity: normalizedData.lastActivity,

            source: "leetcode",
            isDemo: false
        });

        return res.json({
            success: true,
            data: {
                snapshot,
                source: "leetcode",
                cacheStatus: "refreshed"
            },
            error: null
        });

    } catch (error) {
        if (existingSnapshot) {
            console.log("[LeetCode] Serving cached snapshot as fallback after fetch failure.");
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
    syncLeetCode
};
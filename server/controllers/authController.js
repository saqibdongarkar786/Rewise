const mongoose = require("mongoose");
const User = require("../models/User");
const { DUMMY_DEVELOPERS, getDemoLeaderboard, DUMMY_GITHUB_HANDLES, cleanupDummyUsersFromRealData } = require("../services/leaderboardSeedService");

const createUser = async (req, res, next) => {
    try {
        const {
            name,
            githubUsername,
            leetcodeUsername,
            demoMode
        } = req.body;

        if (!name || !name.trim()) {
            return res.status(400).json({
                success: false,
                data: null,
                error: {
                    code: "INVALID_NAME",
                    message: "Name is required."
                }
            });
        }

        const isDemoMode = Boolean(demoMode);

        // Reuse one dedicated Demo Mode profile.
        if (isDemoMode) {
            let demoUser = await User.findOne({
                name: "Rewise Demo User",
                demoMode: true
            });

            if (!demoUser) {
                demoUser = await User.create({
                    name: "Rewise Demo User",
                    githubUsername: "demo-user",
                    leetcodeUsername: "demo-user",
                    demoMode: true
                });
            }

            return res.status(200).json({
                success: true,
                data: {
                    user: demoUser
                },
                error: null
            });
        }

        // Normal real user profile
        const user = await User.create({
            name: name.trim(),
            githubUsername: githubUsername?.trim() || "",
            leetcodeUsername: leetcodeUsername?.trim() || "",
            demoMode: false
        });

        res.status(201).json({
            success: true,
            data: {
                user
            },
            error: null
        });

    } catch (error) {
        next(error);
    }
};

const updateUser = async (req, res, next) => {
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

        const {
            name,
            leetcodeUsername,
            githubUsername
        } = req.body;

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

        if (name !== undefined && name.trim()) {
            user.name = name.trim();
        }

        if (leetcodeUsername !== undefined) {
            user.leetcodeUsername = leetcodeUsername.trim();
        }

        if (githubUsername !== undefined) {
            user.githubUsername = githubUsername.trim();
        }

        await user.save();

        res.json({
            success: true,
            data: {
                user
            },
            error: null
        });

    } catch (error) {
        next(error);
    }
};

/*
 * Update user's active theme
 */
const updateTheme = async (req, res, next) => {
    try {
        const { userId } = req.params;
        const { activeTheme } = req.body;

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

        if (!activeTheme) {
            return res.status(400).json({
                success: false,
                error: { message: "Theme is required." }
            });
        }

        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({
                success: false,
                error: { message: "User not found." }
            });
        }

        const validThemes = ["theme-diamond", "theme-gold", "theme-silver", "theme-bronze", "default-dark", "default-light"];
        if (!validThemes.includes(activeTheme)) {
            return res.status(400).json({
                success: false,
                error: { message: "Invalid theme palette." }
            });
        }

        // Calculate global leaderboard rank (matching dashboardController logic for demo & real users)
        let isTopLeaderboard = false;
        if (user.demoMode) {
            const usersAboveCount = DUMMY_DEVELOPERS.filter(
                (d) => Number(d.readinessScore || 0) > Number(user.readinessScore || 0)
            ).length;
            isTopLeaderboard = usersAboveCount < 3;
        } else {
            const usersAboveCount = await User.countDocuments({
                demoMode: false,
                githubUsername: { $nin: DUMMY_GITHUB_HANDLES },
                readinessScore: { $gt: Number(user.readinessScore || 0) }
            });
            isTopLeaderboard = usersAboveCount < 3;
        }

        if (!Array.isArray(user.unlockedThemes)) {
            user.unlockedThemes = ["default-light", "default-dark"];
        }

        if (isTopLeaderboard && !user.unlockedThemes.includes(activeTheme)) {
            user.unlockedThemes.push(activeTheme);
        }

        if (!user.unlockedThemes.includes(activeTheme) && !isTopLeaderboard) {
            return res.status(403).json({
                success: false,
                data: null,
                error: { message: "Theme not unlocked yet." }
            });
        }

        user.activeTheme = activeTheme;
        await user.save();

        return res.status(200).json({
            success: true,
            data: { activeTheme: user.activeTheme }
        });

    } catch (error) {
        next(error);
    }
};

/*
 * Get Global Developer Leaderboard
 * - In Demo Mode (userId is demo user or demoMode=true): returns dummy developers list.
 * - In Real Mode: returns strictly real registered users from MongoDB.
 */
const getLeaderboard = async (req, res, next) => {
    try {
        const { userId, demoMode } = req.query;

        let isDemo = demoMode === "true";
        let demoUser = null;

        if (userId && mongoose.Types.ObjectId.isValid(userId)) {
            const userDoc = await User.findById(userId).lean();
            if (userDoc && userDoc.demoMode) {
                isDemo = true;
                demoUser = userDoc;
            }
        }

        // Return Demo Mode leaderboard (isolated strictly for demo users)
        if (isDemo) {
            if (!demoUser) {
                demoUser = await User.findOne({ demoMode: true }).lean();
            }
            const demoLeaderboard = getDemoLeaderboard(demoUser);
            return res.status(200).json({
                success: true,
                data: {
                    leaderboard: demoLeaderboard,
                    isDemo: true
                },
                error: null
            });
        }

        // Real Mode: Clean up any legacy duplicates/dummy records & query ONLY real unique registered users
        cleanupDummyUsersFromRealData().catch(() => {});

        const allUsers = await User.find({
            demoMode: false,
            githubUsername: { $nin: DUMMY_GITHUB_HANDLES }
        })
            .sort({ readinessScore: -1, createdAt: -1 })
            .select("name githubUsername leetcodeUsername rankTier readinessScore theoryScore practiceScore activeTheme")
            .lean();

        const seenGithub = new Set();
        const seenLeetcode = new Set();
        const seenNames = new Set();
        const uniqueLeaderboard = [];

        for (const u of allUsers) {
            const nameKey = (u.name || "").toLowerCase().trim();
            const gh = (u.githubUsername || "").toLowerCase().trim();
            const lc = (u.leetcodeUsername || "").toLowerCase().trim();

            if (nameKey && seenNames.has(nameKey)) continue;
            if (gh && seenGithub.has(gh)) continue;
            if (lc && seenLeetcode.has(lc)) continue;

            if (nameKey) seenNames.add(nameKey);
            if (gh) seenGithub.add(gh);
            if (lc) seenLeetcode.add(lc);

            uniqueLeaderboard.push(u);

            if (uniqueLeaderboard.length >= 50) {
                break;
            }
        }

        return res.status(200).json({
            success: true,
            data: {
                leaderboard: uniqueLeaderboard,
                isDemo: false
            },
            error: null
        });
    } catch (error) {
        next(error);
    }
};

/*
 * Set or update rival username
 */
const setRival = async (req, res, next) => {
    try {
        const { userId } = req.params;
        const { rivalUsername } = req.body;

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
                    message: "User not found."
                }
            });
        }

        user.rivalUsername = rivalUsername ? String(rivalUsername).trim() : "";
        await user.save();

        return res.status(200).json({
            success: true,
            data: {
                rivalUsername: user.rivalUsername
            },
            error: null
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    createUser,
    updateUser,
    updateTheme,
    getLeaderboard,
    setRival
};
const mongoose = require("mongoose");
const User = require("../models/User");
const LeetCodeSnapshot = require("../models/LeetCodeSnapshot");
const GitHubSnapshot = require("../models/GitHubSnapshot");
const Skill = require("../models/Skill");
const Revision = require("../models/Revision");
const {
    generateRevisionQueue
} = require("../services/recommendationService");

const {
    skillTaxonomy
} = require("../taxonomy/skillTaxonomy");

const {
    demoLeetCodeData,
    demoGitHubData
} = require("../../demo/demoData");

const {
    mapAllSkills,
    calculateSummaryScores
} = require("../services/skillMappingService");

const {
    calculateSkillRetention
} = require("../services/retentionService");

const {
    DUMMY_DEVELOPERS,
    DUMMY_GITHUB_HANDLES,
    findDemoRival
} = require("../services/leaderboardSeedService");

const {
    formatSpacedCountdown,
    calculateUnifiedActivityAndStreak
} = require("../services/spacedRepetitionService");

const {
    fetchAndNormalizeGitHubData
} = require("../services/githubService");

const {
    fetchAndNormalizeLeetCodeData
} = require("../services/leetcodeService");

const {
    createCacheDates
} = require("../services/cacheService");

/*
 * Return the most recent activity date
 * from LeetCode or GitHub.
 */
const getLatestActivity = (
    leetcodeSnapshot,
    githubSnapshot
) => {
    const dates = [
        leetcodeSnapshot?.lastActivity,
        githubSnapshot?.lastActivity
    ]
        .filter(Boolean)
        .map((date) => new Date(date))
        .filter((date) =>
            Number.isFinite(date.getTime())
        );

    if (!dates.length) {
        return null;
    }

    return new Date(
        Math.max(
            ...dates.map((date) =>
                date.getTime()
            )
        )
    );
};


/*
 * Get completed revision count for a skill.
 */
const getRevisionCompletionCount = async (
    userId,
    concept
) => {
    return Revision.countDocuments({
        userId,
        concept,
        completed: true
    });
};


/*
 * Recalculate and persist all skills using batch operations.
 */
const refreshSkills = async (
    userId,
    leetcodeSnapshot,
    githubSnapshot
) => {
    const mappedSkills = mapAllSkills(
        leetcodeSnapshot,
        githubSnapshot
    );

    const lastActivity =
        getLatestActivity(
            leetcodeSnapshot,
            githubSnapshot
        );

    // Fetch all completed revisions in 1 single fast query
    const completedRevisions = await Revision.find({
        userId,
        completed: true
    }).select("concept").lean();

    const completionCountMap = {};
    for (const rev of completedRevisions) {
        completionCountMap[rev.concept] = (completionCountMap[rev.concept] || 0) + 1;
    }

    const totalCommits = Number(githubSnapshot?.totalCommits || 0);
    const leetcodeTopics = leetcodeSnapshot?.topics || [];

    const bulkOps = [];
    const calculatedSkills = [];

    for (const skill of mappedSkills) {
        const conceptName = String(skill.concept || "").toLowerCase().trim();
        const taxonomyEntry = skillTaxonomy.find(
            (entry) => String(entry.concept || "").toLowerCase().trim() === conceptName
        );
        const supportedTopics = (taxonomyEntry?.leetcodeTopics || [skill.concept])
            .map((name) => String(name || "").toLowerCase().trim())
            .filter(Boolean);
        const topic = leetcodeTopics.find((item) =>
            supportedTopics.includes(String(item.name || "").toLowerCase().trim())
        );
        const acceptedProblems = Number(topic?.solved || 0);

        const relevantCommits = Math.round((Number(skill.practiceScore || 0) / 100) * totalCommits);
        const revisionCompletions = completionCountMap[skill.concept] || 0;

        const retentionData = calculateSkillRetention({
            lastActivity,
            acceptedProblems,
            relevantCommits,
            revisionCompletions
        });

        const skillDoc = {
            userId,
            concept: skill.concept,
            category: skill.category,
            theoryScore: skill.theoryScore,
            practiceScore: skill.practiceScore,
            practiceGap: skill.practiceGap,
            overallScore: skill.overallScore,
            status: skill.status,
            priorityScore: skill.priorityScore,
            importance: skill.importance,
            retention: retentionData.retention,
            retentionStatus: retentionData.retentionStatus,
            daysSinceActivity: retentionData.daysSinceActivity,
            memoryStrength: retentionData.memoryStrength,
            practicalApplications: skill.practicalApplications
        };

        calculatedSkills.push(skillDoc);

        bulkOps.push({
            updateOne: {
                filter: { userId, concept: skill.concept },
                update: { $set: skillDoc },
                upsert: true
            }
        });
    }

    if (bulkOps.length > 0) {
        await Skill.bulkWrite(bulkOps, { ordered: false });
    }

    // Sort by priorityScore descending
    return calculatedSkills.sort((a, b) => (b.priorityScore || 0) - (a.priorityScore || 0));
};

/*
 * Refresh pending revision recommendations in 1 single bulk operation.
 */
const refreshRevisionQueue = async (
    userId,
    skills,
    protectedConceptSet = new Set()
) => {
    const recommendations = generateRevisionQueue(skills, skillTaxonomy);

    // Fetch all concepts that the user has already completed
    const completedRevisions = await Revision.find({
        userId,
        completed: true
    }).select("concept").lean();

    const completedConceptSet = new Set(completedRevisions.map(c => String(c.concept || "").toLowerCase().trim()));

    // Exclude completed concepts and freshly reopened spaced-review concepts
    const pendingRecommendations = recommendations.filter((r) => {
        const key = String(r.concept || "").toLowerCase().trim();
        return !completedConceptSet.has(key) && !protectedConceptSet.has(key);
    });

    const keepConcepts = [
        ...pendingRecommendations.map(r => r.concept),
        ...skills
            .filter(s => protectedConceptSet.has(String(s.concept || "").toLowerCase().trim()))
            .map(s => s.concept)
    ];

    const deletePromise = Revision.deleteMany({
        userId,
        completed: false,
        concept: { $nin: keepConcepts }
    });

    const bulkOps = pendingRecommendations.map(recommendation => ({
        updateOne: {
            filter: {
                userId,
                concept: recommendation.concept,
                completed: false
            },
            update: {
                $set: {
                    priorityScore: recommendation.priorityScore,
                    priorityLevel: recommendation.priorityLevel,
                    reason: recommendation.reason,
                    recommendedAction: recommendation.recommendedAction,
                    retentionAtCreation: recommendation.retention,
                    practiceGapAtCreation: recommendation.practiceGap
                }
            },
            upsert: true
        }
    }));

    const bulkPromise = bulkOps.length > 0
        ? Revision.bulkWrite(bulkOps, { ordered: false })
        : Promise.resolve();

    await Promise.all([deletePromise, bulkPromise]);

    return pendingRecommendations;
};


/*
 * Get dashboard.
 */
const getDashboard = async (
    req,
    res,
    next
) => {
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

        const user = await User.findById(userId).lean();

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

        let [
            leetcodeSnapshot,
            githubSnapshot
        ] = await Promise.all([
            LeetCodeSnapshot
                .findOne({ userId })
                .sort({ fetchedAt: -1 })
                .lean(),

            GitHubSnapshot
                .findOne({ userId })
                .sort({ fetchedAt: -1 })
                .lean()
        ]);

        // If either snapshot is not present, attempt auto-sync for the missing platform
        if ((!leetcodeSnapshot && user.leetcodeUsername) || (!githubSnapshot && user.githubUsername)) {
            const isAutoDemo = Boolean(user.demoMode) || process.env.DEMO_MODE === "true";

            try {
                const autoTasks = [];
                if (!githubSnapshot && user.githubUsername) {
                    if (isAutoDemo) {
                        const { fetchedAt, expiresAt } = createCacheDates();
                        autoTasks.push(
                            GitHubSnapshot.create({
                                userId: user._id,
                                fetchedAt,
                                expiresAt,
                                username: user.githubUsername,
                                totalRepositories: demoGitHubData.totalRepositories,
                                totalCommits: demoGitHubData.totalCommits,
                                languages: demoGitHubData.languages,
                                repositories: demoGitHubData.repositories,
                                commitActivity: demoGitHubData.commitActivity,
                                lastActivity: demoGitHubData.lastActivity,
                                source: "github-demo",
                                isDemo: true
                            }).catch(err => {
                                console.warn("[Dashboard Auto-Sync] Demo GitHub:", err.message);
                                return null;
                            })
                        );
                    } else {
                        autoTasks.push(
                            fetchAndNormalizeGitHubData(user.githubUsername)
                                .then(async (normalizedData) => {
                                    const { fetchedAt, expiresAt } = createCacheDates();
                                    return GitHubSnapshot.create({
                                        userId: user._id,
                                        fetchedAt,
                                        expiresAt,
                                        username: normalizedData.username,
                                        totalRepositories: normalizedData.totalRepositories,
                                        totalCommits: normalizedData.totalCommits,
                                        languages: normalizedData.languages,
                                        repositories: normalizedData.repositories,
                                        commitActivity: normalizedData.commitActivity,
                                        lastActivity: normalizedData.lastActivity,
                                        source: "github",
                                        isDemo: false
                                    });
                                })
                                .catch(err => {
                                    console.warn("[Dashboard Auto-Sync] GitHub:", err.message);
                                    return null;
                                })
                        );
                    }
                }
                if (!leetcodeSnapshot && user.leetcodeUsername) {
                    if (isAutoDemo) {
                        const { fetchedAt, expiresAt } = createCacheDates();
                        autoTasks.push(
                            LeetCodeSnapshot.create({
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
                            }).catch(err => {
                                console.warn("[Dashboard Auto-Sync] Demo LeetCode:", err.message);
                                return null;
                            })
                        );
                    } else {
                        autoTasks.push(
                            fetchAndNormalizeLeetCodeData(user.leetcodeUsername)
                                .then(async (normalizedData) => {
                                    const { fetchedAt, expiresAt } = createCacheDates();
                                    return LeetCodeSnapshot.create({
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
                                })
                                .catch(err => {
                                    console.warn("[Dashboard Auto-Sync] LeetCode:", err.message);
                                    return null;
                                })
                        );
                    }
                }

                if (autoTasks.length > 0) {
                    const results = await Promise.all(autoTasks);
                    let idx = 0;
                    if (!githubSnapshot && user.githubUsername) {
                        const resGit = results[idx++];
                        if (resGit) githubSnapshot = resGit.toObject ? resGit.toObject() : resGit;
                    }
                    if (!leetcodeSnapshot && user.leetcodeUsername) {
                        const resLeet = results[idx++];
                        if (resLeet) leetcodeSnapshot = resLeet.toObject ? resLeet.toObject() : resLeet;
                    }
                }
            } catch (autoErr) {
                console.warn("[Dashboard Auto-Sync] General error:", autoErr.message);
            }
        }

        // Calculate and batch persist all skills in 1 bulkWrite
        const skills = await refreshSkills(
            userId,
            leetcodeSnapshot,
            githubSnapshot
        );

        // Safely reopen completed revisions whose spaced review date has arrived (before refreshing queue)
        const dueCompletedDocs = await Revision.find({
            userId,
            completed: true,
            nextReviewDate: { $ne: null, $lte: new Date() }
        }).select("_id concept").lean();

        const reopenedConceptSet = new Set();
        if (dueCompletedDocs.length > 0) {
            const seenDueConcepts = new Set();
            for (const doc of dueCompletedDocs) {
                const conceptKey = String(doc.concept || "").toLowerCase().trim();
                if (!conceptKey || seenDueConcepts.has(conceptKey)) continue;
                seenDueConcepts.add(conceptKey);
                reopenedConceptSet.add(conceptKey);

                // Delete any conflicting pending doc first to satisfy the unique partial index
                await Revision.deleteMany({
                    userId,
                    concept: doc.concept,
                    completed: false,
                    _id: { $ne: doc._id }
                });

                await Revision.updateOne(
                    { _id: doc._id },
                    {
                        $set: {
                            completed: false,
                            reason: "🔁 Scheduled Spaced Review due for memory reinforcement",
                            priorityLevel: "High",
                            priorityScore: 85
                        }
                    }
                );
            }
        }

        // Update revision queue in 1 bulkWrite (preserving freshly reopened spaced reviews)
        await refreshRevisionQueue(
            userId,
            skills,
            reopenedConceptSet
        );

        const [
            pendingRevisionsRaw,
            completedItemsRaw
        ] = await Promise.all([
            Revision
                .find({
                    userId,
                    completed: false
                })
                .sort({ priorityScore: -1 })
                .lean(),

            Revision
                .find({
                    userId,
                    completed: true
                })
                .sort({ completedAt: -1, updatedAt: -1 })
                .lean()
        ]);

        // Deduplicate pending revisions by concept name (keep single highest priority doc per concept)
        const seenPending = new Set();
        const revisions = [];
        const duplicatePendingIds = [];

        for (const rev of pendingRevisionsRaw) {
            const conceptKey = String(rev.concept || "").toLowerCase().trim();
            if (!conceptKey || seenPending.has(conceptKey)) {
                duplicatePendingIds.push(rev._id);
                continue;
            }
            seenPending.add(conceptKey);
            revisions.push(rev);
        }

        if (duplicatePendingIds.length > 0) {
            Revision.deleteMany({ _id: { $in: duplicatePendingIds } }).catch(() => {});
        }

        // Deduplicate completed items by concept name and attach countdown
        const seenCompleted = new Set();
        const completedItems = [];
        const duplicateCompletedIds = [];

        for (const rev of completedItemsRaw) {
            const conceptKey = String(rev.concept || "").toLowerCase().trim();
            if (!conceptKey || seenCompleted.has(conceptKey)) {
                duplicateCompletedIds.push(rev._id);
                continue;
            }
            seenCompleted.add(conceptKey);

            completedItems.push({
                ...rev,
                repetitionCount: rev.repetitionCount || 1,
                repetitionStage: rev.repetitionStage || "Stage 1 (1-Day Interval)",
                intervalDays: rev.intervalDays || 1,
                countdown: formatSpacedCountdown(rev.nextReviewDate)
            });
        }

        if (duplicateCompletedIds.length > 0) {
            Revision.deleteMany({ _id: { $in: duplicateCompletedIds } }).catch(() => {});
        }


        /*
         * Calculate summary from fresh skills.
         */
        const summary =
            calculateSummaryScores(
                skills
            );


        /*
         * Calculate retention average.
         */
        const retentionScore =
            skills.length
                ? Math.round(
                    skills.reduce(
                        (sum, skill) =>
                            sum +
                            Number(
                                skill.retention || 0
                            ),
                        0
                    ) / skills.length
                )
                : 0;


        /*
         * Consistency score.
         */
        const consistencyScore =
            calculateConsistencyScore(
                leetcodeSnapshot,
                githubSnapshot
            );


        /*
         * Final readiness score.
         */
        let readinessScore =
            Math.round(
                summary.theoryScore * 0.35 +
                summary.practiceScore * 0.35 +
                retentionScore * 0.20 +
                consistencyScore * 0.10
            );

        /*
         * Critical pending revisions.
         */
        const criticalRevisions =
            revisions.filter(
                (revision) =>
                    revision.priorityLevel ===
                    "Critical"
            );


        /*
         * Trigger rank evaluation based on the final readiness score.
         */
        const { user: updatedUser, rankUpNotification } = await evaluateUserRank(
            userId,
            readinessScore,
            summary.theoryScore,
            summary.practiceScore
        );

        /*
         * Calculate Dynamic Percentile Ranking and Global Leaderboard Position.
         */
        const isDemoUser = Boolean(user.demoMode);
        let totalUsersCount, usersBelowCount, usersAboveCount;
        let leaderboardRank, percentile, topPercentage;

        if (isDemoUser) {
            // For Demo Mode: evaluate ranking against dummy developers pool
            const demoScores = DUMMY_DEVELOPERS.map(d => Number(d.readinessScore || 0));
            usersAboveCount = demoScores.filter(s => s > readinessScore).length;
            usersBelowCount = demoScores.filter(s => s < readinessScore).length;
            totalUsersCount = demoScores.length + 1;
            leaderboardRank = usersAboveCount + 1;
            percentile = Math.round((usersBelowCount / (totalUsersCount - 1)) * 100);
            topPercentage = Math.max(1, 100 - percentile);
        } else {
            // For Real Mode: strictly compare against real registered users in DB
            [totalUsersCount, usersBelowCount, usersAboveCount] = await Promise.all([
                User.countDocuments({ demoMode: false, githubUsername: { $nin: DUMMY_GITHUB_HANDLES } }),
                User.countDocuments({ demoMode: false, githubUsername: { $nin: DUMMY_GITHUB_HANDLES }, readinessScore: { $lt: readinessScore } }),
                User.countDocuments({ demoMode: false, githubUsername: { $nin: DUMMY_GITHUB_HANDLES }, readinessScore: { $gt: readinessScore } })
            ]);

            leaderboardRank = usersAboveCount + 1;
            if (totalUsersCount <= 1) {
                percentile = 100;
                topPercentage = 1;
            } else {
                percentile = Math.round((usersBelowCount / (totalUsersCount - 1)) * 100);
                topPercentage = Math.max(1, 100 - percentile);
            }
        }

        const currentTier = updatedUser ? updatedUser.rankTier : (user.rankTier || "Novice");
        
        // VIP conditions: Rank #1, #2, or #3 on Global Leaderboard OR Top 3 Tiers (Silver, Gold, Diamond)
        const isVipThemeEligible = leaderboardRank <= 3 || ["Silver", "Gold", "Diamond"].includes(currentTier);

        /*
         * Fetch Rival Data (if rivalUsername is configured).
         */
        let rivalData = null;
        const rivalTarget = updatedUser?.rivalUsername || user.rivalUsername;
        if (rivalTarget && String(rivalTarget).trim()) {
            const rivalName = String(rivalTarget).trim();
            const escapeRegExp = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            const escapedName = escapeRegExp(rivalName);
            const nameRegex = new RegExp(`^${escapedName}$`, "i");

            // 1. Search in MongoDB User collection (real registered users)
            const rivalUser = await User.findOne({
                _id: { $ne: user._id },
                $or: [
                    { githubUsername: nameRegex },
                    { leetcodeUsername: nameRegex },
                    { name: nameRegex }
                ]
            }).select("name githubUsername leetcodeUsername rankTier readinessScore theoryScore practiceScore activeTheme").lean();

            if (rivalUser) {
                rivalData = {
                    found: true,
                    name: rivalUser.name,
                    githubUsername: rivalUser.githubUsername,
                    leetcodeUsername: rivalUser.leetcodeUsername,
                    rankTier: rivalUser.rankTier || "Novice",
                    readinessScore: Number(rivalUser.readinessScore || 0),
                    theoryScore: Number(rivalUser.theoryScore || 0),
                    practiceScore: Number(rivalUser.practiceScore || 0),
                    activeTheme: rivalUser.activeTheme || "default-dark"
                };
            } else {
                // 2. Also search in curated dummy/demo developers pool (e.g., Alex Rivera, Sophia Chen, etc.)
                const demoRival = findDemoRival(rivalName);
                if (demoRival) {
                    rivalData = {
                        found: true,
                        name: demoRival.name,
                        githubUsername: demoRival.githubUsername,
                        leetcodeUsername: demoRival.leetcodeUsername,
                        rankTier: demoRival.rankTier || "Novice",
                        readinessScore: Number(demoRival.readinessScore || 0),
                        theoryScore: Number(demoRival.theoryScore || 0),
                        practiceScore: Number(demoRival.practiceScore || 0),
                        activeTheme: demoRival.activeTheme || "default-dark"
                    };
                } else {
                    // 3. Saved rival but not yet matched
                    rivalData = {
                        found: false,
                        username: rivalName,
                        isConfigured: true,
                        message: `Rival "${rivalName}" is saved! However, no active account matching this name or handle was found in Rewise yet. Ask them to register or check for typos.`
                    };
                }
            }
        }

        /*
         * Calculate Unified Activity Matrix & Learning Streak (LeetCode + GitHub + Revisions).
         */
        const unifiedActivity = calculateUnifiedActivityAndStreak(
            leetcodeSnapshot,
            githubSnapshot,
            completedItemsRaw
        );

        // Update streak counters on user profile in MongoDB
        if (
            user.currentStreak !== unifiedActivity.currentStreak ||
            user.longestStreak !== unifiedActivity.longestStreak ||
            user.streakActiveToday !== unifiedActivity.streakActiveToday
        ) {
            await User.updateOne(
                { _id: user._id },
                {
                    $set: {
                        currentStreak: unifiedActivity.currentStreak,
                        longestStreak: unifiedActivity.longestStreak,
                        streakActiveToday: unifiedActivity.streakActiveToday
                    }
                }
            );
        }

        const userName = user.name || "Student";

        return res.json({
            success: true,

            data: {
                user: {
                    id: user._id,
                    name: userName,
                    githubUsername: user.githubUsername,
                    leetcodeUsername: user.leetcodeUsername,
                    demoMode: user.demoMode,
                    rivalUsername: updatedUser ? updatedUser.rivalUsername : user.rivalUsername,
                    rankTier: updatedUser ? updatedUser.rankTier : user.rankTier,
                    activeTheme: updatedUser ? updatedUser.activeTheme : user.activeTheme,
                    unlockedThemes: updatedUser ? updatedUser.unlockedThemes : user.unlockedThemes,
                    currentStreak: unifiedActivity.currentStreak,
                    longestStreak: unifiedActivity.longestStreak,
                    streakActiveToday: unifiedActivity.streakActiveToday
                },
                isVipThemeEligible,
                leaderboardRank,
                rankUpNotification: rankUpNotification || { achieved: false, newTier: updatedUser?.rankTier || user.rankTier, unlockedTheme: null },
                streak: {
                    currentStreak: unifiedActivity.currentStreak,
                    longestStreak: unifiedActivity.longestStreak,
                    streakActiveToday: unifiedActivity.streakActiveToday,
                    totalActiveDays: unifiedActivity.totalActiveDays,
                    totalActivityPoints: unifiedActivity.totalActivityPoints
                },
                heatmap: unifiedActivity.heatmapDays,
                sources: {
                    leetcode: {
                        available: Boolean(leetcodeSnapshot),
                        isDemo: Boolean(leetcodeSnapshot?.isDemo),
                        fetchedAt: leetcodeSnapshot?.fetchedAt || null
                    },

                    github: {
                        available: Boolean(githubSnapshot),
                        isDemo: Boolean(githubSnapshot?.isDemo),
                        fetchedAt: githubSnapshot?.fetchedAt || null
                    }
                },

                summary: {
                    theoryScore: summary.theoryScore,
                    practicalScore: summary.practiceScore,
                    retentionScore,
                    readinessScore,
                    percentile,
                    topPercentage
                },

                rival: rivalData,

                leetcode:
                    leetcodeSnapshot
                        ? {
                            totalSolved: leetcodeSnapshot.totalSolved,
                            easySolved: leetcodeSnapshot.easySolved,
                            mediumSolved: leetcodeSnapshot.mediumSolved,
                            hardSolved: leetcodeSnapshot.hardSolved,
                            topics: leetcodeSnapshot.topics || [],
                            submissions: leetcodeSnapshot.submissions || [],
                            lastActivity: leetcodeSnapshot.lastActivity
                        }
                        : null,

                github:
                    githubSnapshot
                        ? {
                            totalRepositories: githubSnapshot.totalRepositories,
                            totalCommits: githubSnapshot.totalCommits,
                            languages: githubSnapshot.languages || [],
                            repositories: githubSnapshot.repositories || [],
                            commitActivity: githubSnapshot.commitActivity || [],
                            lastActivity: githubSnapshot.lastActivity
                        }
                        : null,

                skills: {
                    total: skills.length,
                    items: skills
                },

                revisions: {
                    totalPending: revisions.length,
                    critical: criticalRevisions.length,
                    completed: completedItems.length,
                    items: revisions.slice(0, 10),
                    completedItems: completedItems
                }
            },

            error: null
        });

    } catch (error) {
        next(error);
    }
};


/*
 * Simple consistency score based on
 * recent activity from both sources.
 */
const calculateConsistencyScore = (
    leetcodeSnapshot,
    githubSnapshot
) => {
    let score = 0;

    if (leetcodeSnapshot?.lastActivity) {
        score +=
            activityRecencyScore(
                leetcodeSnapshot.lastActivity
            ) * 0.5;
    }

    if (githubSnapshot?.lastActivity) {
        score +=
            activityRecencyScore(
                githubSnapshot.lastActivity
            ) * 0.5;
    }

    return Math.round(
        Math.max(
            0,
            Math.min(100, score)
        )
    );
};


const activityRecencyScore = (
    date
) => {
    const timestamp =
        new Date(date).getTime();

    if (!Number.isFinite(timestamp)) {
        return 0;
    }

    const days =
        Math.max(
            0,
            (
                Date.now() -
                timestamp
            ) /
            (1000 * 60 * 60 * 24)
        );

    if (days <= 3) return 100;
    if (days <= 7) return 85;
    if (days <= 14) return 70;
    if (days <= 30) return 50;
    if (days <= 60) return 30;

    return 10;
};

async function evaluateUserRank(userId, readinessScore, theoryScore = 0, practiceScore = 0) {
    const user = await User.findById(userId);
    if (!user) {
        return {
            user: null,
            rankUpNotification: { achieved: false, newTier: 'Novice', unlockedTheme: null }
        };
    }

    const rankThresholds = [
        { tier: 'Diamond', minScore: 85, theme: 'theme-diamond', level: 4 },
        { tier: 'Gold', minScore: 70, theme: 'theme-gold', level: 3 },
        { tier: 'Silver', minScore: 50, theme: 'theme-silver', level: 2 },
        { tier: 'Bronze', minScore: 30, theme: 'theme-bronze', level: 1 },
        { tier: 'Novice', minScore: 0, theme: null, level: 0 }
    ];

    const earnedRank = rankThresholds.find(r => readinessScore >= r.minScore) || { tier: 'Novice', theme: null, level: 0 };
    const previousTier = user.rankTier || 'Novice';
    const previousRankObj = rankThresholds.find(r => r.tier === previousTier) || { level: 0 };

    let rankUpNotification = {
        achieved: false,
        newTier: earnedRank.tier,
        unlockedTheme: earnedRank.theme
    };

    let rankChanged = false;

    // Detect if user has ascended to a higher rank tier
    if (user.rankTier !== earnedRank.tier) {
        if (earnedRank.level > previousRankObj.level && earnedRank.tier !== 'Novice') {
            rankUpNotification.achieved = true;
        }
        user.rankTier = earnedRank.tier;
        rankChanged = true;
    }

    // Automatically unlock all themes for earned tier and below
    const eligibleThemes = rankThresholds
        .filter(r => r.level <= earnedRank.level && r.theme)
        .map(r => r.theme);

    if (!Array.isArray(user.unlockedThemes)) {
        user.unlockedThemes = ['default-light', 'default-dark'];
        rankChanged = true;
    }

    for (const themeKey of eligibleThemes) {
        if (!user.unlockedThemes.includes(themeKey)) {
            user.unlockedThemes.push(themeKey);
            rankChanged = true;
        }
    }

    if (user.readinessScore !== readinessScore || user.theoryScore !== theoryScore || user.practiceScore !== practiceScore) {
        user.readinessScore = readinessScore;
        user.theoryScore = theoryScore;
        user.practiceScore = practiceScore;
        rankChanged = true;
    }

    if (rankChanged) {
        await user.save();
    }

    return { user, rankUpNotification };
}

module.exports = {
    getDashboard,
    calculateConsistencyScore,
    activityRecencyScore
};

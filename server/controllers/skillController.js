const mongoose = require("mongoose");
const User = require("../models/User");
const Skill = require("../models/Skill");
const Revision = require("../models/Revision");
const { skillTaxonomy } = require("../taxonomy/skillTaxonomy");

const LeetCodeSnapshot =
    require("../models/LeetCodeSnapshot");

const GitHubSnapshot =
    require("../models/GitHubSnapshot");

const {
    calculateSkillRetention
} = require("../services/retentionService");

const {
    mapAllSkills,
    calculateSummaryScores
} = require("../services/skillMappingService");


/*
 * Return the most recent valid activity date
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
        .filter((date) => Number.isFinite(date.getTime()));

    if (!dates.length) {
        return null;
    }

    return new Date(
        Math.max(
            ...dates.map((date) => date.getTime())
        )
    );
};


/*
 * Get the number of completed revisions
 * for a specific user and concept.
 */
const getRevisionCompletionCount = async (
    userId,
    concept
) => {
    const completedCount =
        await Revision.countDocuments({
            userId,
            concept,
            completed: true
        });

    return completedCount;
};


/*
 * Get Skills
 *
 * This endpoint always recalculates skill analytics
 * from the latest available snapshots.
 */
const getSkills = async (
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

        /*
         * Check user.
         */
        const user =
            await User.findById(userId);

        if (!user) {
            return res.status(404).json({
                success: false,
                data: null,
                error: {
                    code: "USER_NOT_FOUND",
                    message:
                        "Rewise user was not found."
                }
            });
        }


        /*
         * Get latest LeetCode snapshot.
         */
        const leetcodeSnapshot =
            await LeetCodeSnapshot
                .findOne({ userId })
                .sort({ fetchedAt: -1 });


        /*
         * Get latest GitHub snapshot.
         */
        const githubSnapshot =
            await GitHubSnapshot
                .findOne({ userId })
                .sort({ fetchedAt: -1 });


        /*
         * At least one source must exist.
         */
        if (
            !leetcodeSnapshot &&
            !githubSnapshot
        ) {
            return res.status(404).json({
                success: false,
                data: null,
                error: {
                    code: "SNAPSHOTS_NOT_FOUND",
                    message:
                        "Please sync LeetCode or GitHub data first."
                }
            });
        }


        /*
         * Map current external-source data
         * into all taxonomy skills.
         */
        const mappedSkills =
            mapAllSkills(
                leetcodeSnapshot,
                githubSnapshot
            );


        /*
         * Latest activity across BOTH sources.
         */
        const lastActivity =
            getLatestActivity(
                leetcodeSnapshot,
                githubSnapshot
            );


        /*
         * Save/update every skill.
         */
        const savedSkills = [];


        for (const skill of mappedSkills) {

            /*
             * Find solved LeetCode problems
             * associated with this concept.
             *
             * We first try exact concept matching
             * against the normalized topic list.
             */
            const taxonomyEntry = skillTaxonomy.find(
                (entry) => String(entry.concept || "").toLowerCase().trim() === String(skill.concept || "").toLowerCase().trim()
            );
            const supportedTopics = (taxonomyEntry?.leetcodeTopics || [skill.concept])
                .map((name) => String(name || "").toLowerCase().trim())
                .filter(Boolean);

            const topic =
                (leetcodeSnapshot?.topics || [])
                    .find((item) => {
                        const topicName =
                            String(item.name || "")
                                .toLowerCase()
                                .trim();

                        return supportedTopics.includes(topicName);
                    });


            const acceptedProblems =
                Number(
                    topic?.solved || 0
                );


            /*
             * Estimate relevant GitHub commits
             * from the evidence-based practice score.
             *
             * This does not create practice evidence.
             * It only estimates the amount of activity
             * represented by already detected evidence.
             */
            const totalCommits =
                Number(
                    githubSnapshot?.totalCommits || 0
                );

            const relevantCommits =
                Math.round(
                    (
                        Number(
                            skill.practiceScore
                        ) / 100
                    ) *
                    totalCommits
                );


            /*
             * Preserve actual completed revision history.
             */
            const revisionCompletions =
                await getRevisionCompletionCount(
                    userId,
                    skill.concept
                );


            /*
             * Calculate retention using:
             *
             * - latest activity
             * - accepted LeetCode problems
             * - relevant GitHub commits
             * - completed revisions
             */
            const retentionData =
                calculateSkillRetention({
                    lastActivity,
                    acceptedProblems,
                    relevantCommits,
                    revisionCompletions
                });


            /*
             * Save the recalculated skill.
             */
            const savedSkill =
                await Skill.findOneAndUpdate(
                    {
                        userId,
                        concept: skill.concept
                    },
                    {
                        $set: {
                            category:
                                skill.category,

                            theoryScore:
                                skill.theoryScore,

                            practiceScore:
                                skill.practiceScore,

                            practiceGap:
                                skill.practiceGap,

                            overallScore:
                                skill.overallScore,

                            status:
                                skill.status,

                            priorityScore:
                                skill.priorityScore,

                            importance:
                                skill.importance,

                            retention:
                                retentionData.retention,

                            retentionStatus:
                                retentionData.retentionStatus,

                            daysSinceActivity:
                                retentionData.daysSinceActivity,

                            memoryStrength:
                                retentionData.memoryStrength,

                            practicalApplications:
                                skill.practicalApplications
                        }
                    },
                    {
                        new: true,
                        upsert: true,
                        setDefaultsOnInsert: true
                    }
                );


            savedSkills.push(
                savedSkill
            );
        }


        /*
         * Calculate summary from the
         * freshly mapped values.
         */
        const summary =
            calculateSummaryScores(
                mappedSkills
            );


        return res.json({
            success: true,
            data: {
                userId,
                summary,
                skills: savedSkills
            },
            error: null
        });

    } catch (error) {
        next(error);
    }
};


module.exports = {
    getSkills
};
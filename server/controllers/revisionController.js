const mongoose = require("mongoose");
const User = require("../models/User");
const Skill = require("../models/Skill");
const Revision = require("../models/Revision");
const {
    generateRevisionQueue
} = require("../services/recommendationService");
const {
    skillTaxonomy
} = require("../taxonomy/skillTaxonomy");

const getRevisions = async (req, res, next) => {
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

        const skills = await Skill.find({ userId });

        const rawQueue = generateRevisionQueue(
            skills,
            skillTaxonomy
        );

        // Fetch all completed concepts
        const completedDocs = await Revision.find({
            userId,
            completed: true
        }).select("concept").lean();

        const completedSet = new Set(completedDocs.map(c => String(c.concept || "").toLowerCase().trim()));

        // Exclude completed concepts
        const revisionQueue = rawQueue.filter(
            r => !completedSet.has(String(r.concept || "").toLowerCase().trim())
        );

        const revisions = [];

        for (const recommendation of revisionQueue) {
            const revision = await Revision.findOneAndUpdate(
                {
                    userId,
                    concept: recommendation.concept,
                    completed: false
                },
                {
                    $set: {
                        priorityScore: recommendation.priorityScore,
                        priorityLevel: recommendation.priorityLevel,
                        reason: recommendation.reason,
                        recommendedAction:
                            recommendation.recommendedAction,
                        retentionAtCreation:
                            recommendation.retention,
                        practiceGapAtCreation:
                            recommendation.practiceGap
                    }
                },
                {
                    new: true,
                    upsert: true,
                    setDefaultsOnInsert: true
                }
            );

            revisions.push(revision);
        }

        return res.json({
            success: true,
            data: {
                total: revisions.length,
                revisions
            },
            error: null
        });
    } catch (error) {
        next(error);
    }
};

const {
    getNextSpacedReview
} = require("../services/spacedRepetitionService");

const completeRevision = async (req, res, next) => {
    try {
        const { revisionId } = req.params;

        if (!revisionId || !mongoose.Types.ObjectId.isValid(revisionId)) {
            return res.status(400).json({
                success: false,
                data: null,
                error: {
                    code: "INVALID_REVISION_ID",
                    message: "Valid revision ID is required."
                }
            });
        }

        const revision = await Revision.findById(revisionId);

        if (!revision) {
            return res.status(404).json({
                success: false,
                data: null,
                error: {
                    code: "REVISION_NOT_FOUND",
                    message: "Revision was not found."
                }
            });
        }

        const completionDate = new Date();
        const spacedData = getNextSpacedReview(revision.repetitionCount || 0, completionDate);

        revision.completed = true;
        revision.completedAt = completionDate;
        revision.repetitionCount = spacedData.repetitionCount;
        revision.intervalDays = spacedData.intervalDays;
        revision.nextReviewDate = spacedData.nextReviewDate;
        revision.repetitionStage = spacedData.repetitionStage;
        revision.lastReviewedAt = spacedData.lastReviewedAt;
        await revision.save();

        // Delete any other pending duplicate revision docs for the same concept
        await Revision.deleteMany({
            userId: revision.userId,
            concept: revision.concept,
            completed: false
        });

        // Boost the skill memory strength and retention in database
        const boostScore = Math.min(100, Math.max(80, Number(revision.retentionAtCreation || 50) + (spacedData.repetitionCount * 15)));
        await Skill.updateOne(
            { userId: revision.userId, concept: revision.concept },
            {
                $inc: { memoryStrength: 1 },
                $set: {
                    retention: boostScore,
                    retentionStatus: "Strong",
                    status: "Balanced"
                }
            }
        );

        return res.json({
            success: true,
            data: revision,
            error: null
        });
    } catch (error) {
        next(error);
    }
};

const reopenRevision = async (req, res, next) => {
    try {
        const { revisionId } = req.params;

        if (!revisionId || !mongoose.Types.ObjectId.isValid(revisionId)) {
            return res.status(400).json({
                success: false,
                data: null,
                error: {
                    code: "INVALID_REVISION_ID",
                    message: "Valid revision ID is required."
                }
            });
        }

        const revision = await Revision.findById(revisionId);

        if (!revision) {
            return res.status(404).json({
                success: false,
                data: null,
                error: {
                    code: "REVISION_NOT_FOUND",
                    message: "Revision was not found."
                }
            });
        }

        // Prevent unique partial index (E11000) conflict if a pending doc already exists for this concept
        await Revision.deleteMany({
            userId: revision.userId,
            concept: revision.concept,
            completed: false,
            _id: { $ne: revision._id }
        });

        revision.completed = false;
        revision.completedAt = null;
        await revision.save();

        // Adjust the skill retention back so it appropriately reflects needing revision
        await Skill.updateOne(
            { userId: revision.userId, concept: revision.concept },
            {
                $set: {
                    retention: Math.max(25, Number(revision.retentionAtCreation || 40)),
                    retentionStatus: "Developing",
                    status: "Needs Revision"
                }
            }
        );

        return res.json({
            success: true,
            data: revision,
            error: null
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getRevisions,
    completeRevision,
    reopenRevision
};
const clampScore = (value, min = 0, max = 100) => {
    return Math.max(
        min,
        Math.min(max, Number(value) || 0)
    );
};


/*
 * Convert priority score into a readable level.
 */
const getPriorityLevel = (score) => {
    if (score >= 80) return "Critical";
    if (score >= 60) return "High";
    if (score >= 40) return "Medium";

    return "Low";
};


/*
 * Calculate revision priority.
 *
 * Factors:
 * - Low retention
 * - Practice gap
 * - Skill importance
 * - Difficulty
 * - Inactivity
 */
const calculateRevisionPriority = ({
    retention = 0,
    practiceGap = 0,
    importance = 0.5,
    difficultyWeight = 0.5,
    daysSinceActivity = 0
}) => {

    const retentionRisk =
        100 - clampScore(retention);

    const gap =
        clampScore(practiceGap);

    const importanceScore =
        clampScore(Number(importance) * 100);

    const difficultyScore =
        clampScore(Number(difficultyWeight) * 100);

    /*
     * Inactivity reaches maximum influence
     * after 30 days.
     */
    const inactivityScore =
        clampScore(
            (Number(daysSinceActivity) || 0) / 30 * 100
        );

    /*
     * Weighted priority formula.
     */
    const priority =
        retentionRisk * 0.35 +
        gap * 0.30 +
        importanceScore * 0.20 +
        difficultyScore * 0.10 +
        inactivityScore * 0.05;

    return Number(
        clampScore(priority).toFixed(2)
    );
};


/*
 * Generate a human-readable reason
 * for recommending a skill.
 */
const generateReason = ({
    retention,
    practiceGap,
    importance,
    daysSinceActivity
}) => {

    const reasons = [];

    if (retention < 40) {
        reasons.push("retention is low");
    } else if (retention < 60) {
        reasons.push("retention is fading");
    }

    if (practiceGap >= 60) {
        reasons.push("large theory-practice gap");
    } else if (practiceGap >= 30) {
        reasons.push("moderate theory-practice gap");
    }

    if (importance >= 0.9) {
        reasons.push("high-importance skill");
    }

    if ((daysSinceActivity || 0) >= 14) {
        reasons.push("long inactivity period");
    }

    if (!reasons.length) {
        reasons.push("regular reinforcement recommended");
    }

    return reasons.join("; ");
};


/*
 * Decide what action the student should take.
 */
const generateRecommendedAction = ({
    retention,
    practiceGap,
    status
}) => {

    if (retention < 40 && practiceGap >= 60) {
        return "Review the concept and solve 2–3 practical problems.";
    }

    if (retention < 40) {
        return "Review the mental model and solve a practice problem.";
    }

    if (practiceGap >= 60) {
        return "Apply the concept in a small coding task.";
    }

    if (practiceGap >= 30) {
        return "Solve one problem and review the practical use.";
    }

    if (status === "Practice Ahead") {
        return "Strengthen theoretical understanding.";
    }

    return "Complete a short revision session.";
};


/*
 * Generate one revision recommendation.
 */
const createRecommendation = (skill, taxonomySkill = null) => {

    const retention =
        Number(skill.retention) || 0;

    const practiceGap =
        Number(skill.practiceGap) || 0;

    const importance =
        Number(
            skill.importance ??
            taxonomySkill?.importance ??
            0.5
        );

    const difficultyWeight =
        Number(
            taxonomySkill?.difficultyWeight ??
            0.5
        );

    const daysSinceActivity =
        Number(skill.daysSinceActivity) || 0;

    const priorityScore =
        calculateRevisionPriority({
            retention,
            practiceGap,
            importance,
            difficultyWeight,
            daysSinceActivity
        });

    const priorityLevel =
        getPriorityLevel(priorityScore);

    const reason =
        generateReason({
            retention,
            practiceGap,
            importance,
            daysSinceActivity
        });

    const recommendedAction =
        generateRecommendedAction({
            retention,
            practiceGap,
            status: skill.status
        });

    return {
        concept: skill.concept,
        priorityScore,
        priorityLevel,
        retention,
        retentionStatus: skill.retentionStatus,
        practiceGap,
        importance,
        reason,
        recommendedAction
    };
};


/*
 * Generate and rank the complete revision queue.
 */
const generateRevisionQueue = (
    skills,
    taxonomy = []
) => {

    if (!Array.isArray(skills)) {
        return [];
    }

    const seenConcepts = new Set();
    const uniqueSkills = [];

    for (const skill of skills) {
        const key = String(skill.concept || "").toLowerCase().trim();
        if (!key || seenConcepts.has(key)) continue;
        seenConcepts.add(key);
        uniqueSkills.push(skill);
    }

    const recommendations = uniqueSkills
        .filter(skill =>
            skill.retentionStatus !== "No Evidence"
        )
        .map(skill => {

            const taxonomySkill =
                taxonomy.find(item =>
                    String(item.concept || "").toLowerCase().trim() === String(skill.concept || "").toLowerCase().trim()
                );

            return createRecommendation(
                skill,
                taxonomySkill
            );
        });

    return recommendations.sort(
        (a, b) =>
            b.priorityScore - a.priorityScore
    );
};


module.exports = {
    clampScore,
    getPriorityLevel,
    calculateRevisionPriority,
    generateReason,
    generateRecommendedAction,
    createRecommendation,
    generateRevisionQueue
};
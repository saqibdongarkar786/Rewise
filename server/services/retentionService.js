const DEFAULT_COEFFICIENTS = {
    acceptedProblemWeight: 0.15,
    relevantCommitWeight: 0.05,
    revisionCompletionWeight: 0.10
};

const daysSince = (date, now = new Date()) => {
    if (!date) return null;

    const timestamp = new Date(date).getTime();

    if (!Number.isFinite(timestamp)) {
        return null;
    }

    const difference = Math.max(
        0,
        now.getTime() - timestamp
    );

    return difference / (1000 * 60 * 60 * 24);
};

const calculateMemoryStrength = ({
    acceptedProblems = 0,
    relevantCommits = 0,
    revisionCompletions = 0,
    coefficients = DEFAULT_COEFFICIENTS
}) => {
    const problems = Math.max(
        0,
        Number(acceptedProblems) || 0
    );

    const commits = Math.max(
        0,
        Number(relevantCommits) || 0
    );

    const revisions = Math.max(
        0,
        Number(revisionCompletions) || 0
    );

    const strength =
        1 +
        problems * coefficients.acceptedProblemWeight +
        commits * coefficients.relevantCommitWeight +
        revisions * coefficients.revisionCompletionWeight;

    return Number(strength.toFixed(4));
};

const calculateRetention = ({
    daysInactive = 0,
    memoryStrength = 1
}) => {
    const t = Math.max(
        0,
        Number(daysInactive) || 0
    );

    const strength = Math.max(
        0.0001,
        Number(memoryStrength) || 1
    );

    const retention =
        Math.exp(-t / strength) * 100;

    return Number(
        Math.max(0, Math.min(100, retention))
            .toFixed(2)
    );
};

const getRetentionStatus = (retention) => {
    const score = Number(retention) || 0;

    if (score >= 80) return "Strong";
    if (score >= 60) return "Stable";
    if (score >= 40) return "Fading";

    return "Needs Revision";
};

const calculateSkillRetention = ({
    lastActivity,
    acceptedProblems = 0,
    relevantCommits = 0,
    revisionCompletions = 0,
    now = new Date(),
    coefficients = DEFAULT_COEFFICIENTS
}) => {
    const problems = Math.max(
        0,
        Number(acceptedProblems) || 0
    );

    const commits = Math.max(
        0,
        Number(relevantCommits) || 0
    );

    const revisions = Math.max(
        0,
        Number(revisionCompletions) || 0
    );

    // No evidence means "No Evidence", not "Forgotten".
    if (
        problems === 0 &&
        commits === 0 &&
        revisions === 0
    ) {
        return {
            retention: 0,
            retentionStatus: "No Evidence",
            daysSinceActivity: null,
            memoryStrength: 0
        };
    }

    const inactiveDays = daysSince(
        lastActivity,
        now
    );

    const memoryStrength =
        calculateMemoryStrength({
            acceptedProblems: problems,
            relevantCommits: commits,
            revisionCompletions: revisions,
            coefficients
        });

    // Evidence exists but activity date is unavailable.
    if (inactiveDays === null) {
        return {
            retention: 0,
            retentionStatus: "Needs Revision",
            daysSinceActivity: null,
            memoryStrength
        };
    }

    const retention =
        calculateRetention({
            daysInactive: inactiveDays,
            memoryStrength
        });

    return {
        retention,
        retentionStatus: getRetentionStatus(retention),
        daysSinceActivity: Number(
            inactiveDays.toFixed(2)
        ),
        memoryStrength
    };
};

module.exports = {
    DEFAULT_COEFFICIENTS,
    daysSince,
    calculateMemoryStrength,
    calculateRetention,
    getRetentionStatus,
    calculateSkillRetention
};
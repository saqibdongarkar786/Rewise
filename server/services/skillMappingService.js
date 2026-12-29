const { skillTaxonomy } = require("../taxonomy/skillTaxonomy");

/*
 * Clamp a number between 0 and 100.
 */
const clampScore = (value) => {
    return Math.max(0, Math.min(100, Number(value) || 0));
};


/*
 * Normalize text so matching is case-insensitive.
 */
const normalizeText = (value) => {
    return String(value || "")
        .toLowerCase()
        .trim();
};


/*
 * Calculate Theory Score from LeetCode evidence.
 *
 * More solved problems in a concept = stronger theoretical evidence.
 * Diminishing returns prevent raw problem volume from becoming
 * automatic mastery.
 */
const calculateTheoryScore = (skill, leetcodeSnapshot) => {
    if (!leetcodeSnapshot) return 0;

    const supportedTopics = (skill.leetcodeTopics || [])
        .map(normalizeText)
        .filter(Boolean);

    if (!supportedTopics.length) return 0;

    const topic = (leetcodeSnapshot.topics || []).find((item) => {
        const topicName = normalizeText(item.name);

        return supportedTopics.some(
            (supportedTopic) =>
                topicName === supportedTopic
        );
    });

    if (!topic) return 0;

    const solved = Math.max(
        0,
        Number(topic.solved) || 0
    );

    /*
     * Base evidence + diminishing returns.
     *
     * 20+ problems gives strong evidence, but does not
     * automatically mean 100% mastery.
     */
    const score = Math.min(
        100,
        25 + solved * 3.75
    );

    return Math.round(score);
};


/*
 * Calculate practical evidence from GitHub.
 *
 * Evidence comes from:
 * - repository topics
 * - repository names
 * - descriptions
 * - languages
 *
 * A match is evidence of practical exposure,
 * NOT proof of mastery.
 */
const calculatePracticeScore = (
    skill,
    githubSnapshot
) => {
    if (!githubSnapshot) return 0;

    const signals = (skill.githubSignals || [])
        .map(normalizeText)
        .filter(Boolean);

    if (!signals.length) return 0;

    let totalScore = 0;

    for (const repository of githubSnapshot.repositories || []) {

        const searchableFields = [
            repository.name,
            repository.description,
            ...(repository.topics || []),
            ...(repository.languages || [])
        ];

        const searchableText = searchableFields
            .map(normalizeText)
            .join(" ");

        let matchedSignals = 0;

        for (const signal of signals) {
            if (searchableText.includes(signal)) {
                matchedSignals++;
            }
        }

        /*
         * No explicit evidence in this repository.
         */
        if (matchedSignals === 0) {
            continue;
        }

        /*
         * Multiple matching signals provide stronger evidence.
         */
        let repositoryScore = matchedSignals * 15;

        const commits = Math.max(
            0,
            Number(repository.commits) || 0
        );

        /*
         * Activity strengthens existing evidence.
         * It does NOT create evidence by itself.
         */
        if (commits >= 20) {
            repositoryScore += 10;
        }

        if (commits >= 50) {
            repositoryScore += 5;
        }

        totalScore += Math.min(
            repositoryScore,
            35
        );
    }

    return Math.round(
        clampScore(totalScore)
    );
};


/*
 * Determine theory/practice relationship.
 */
const determineStatus = (
    theoryScore,
    practiceScore
) => {
    const gap =
        theoryScore - practiceScore;

    if (
        theoryScore >= 70 &&
        practiceScore < 45
    ) {
        return "Theory Strong / Practice Weak";
    }

    if (
        practiceScore >= 70 &&
        theoryScore < 45
    ) {
        return "Practice Strong / Theory Weak";
    }

    if (
        Math.abs(gap) <= 15 &&
        theoryScore >= 50 &&
        practiceScore >= 50
    ) {
        return "Balanced";
    }

    if (theoryScore > practiceScore) {
        return "Theory Ahead";
    }

    if (practiceScore > theoryScore) {
        return "Practice Ahead";
    }

    return "Developing";
};


/*
 * Calculate overall skill score.
 *
 * Theory and practice are weighted equally.
 */
const calculateOverallScore = (
    theoryScore,
    practiceScore
) => {
    return Math.round(
        clampScore(
            (theoryScore * 0.5) +
            (practiceScore * 0.5)
        )
    );
};


/*
 * Calculate basic skill priority.
 *
 * A larger theory/practice gap and greater
 * concept importance increase priority.
 */
const calculatePriority = (
    skill,
    theoryScore,
    practiceScore
) => {
    const practiceGap = Math.max(
        0,
        theoryScore - practiceScore
    );

    const imbalanceFactor =
        practiceGap / 100;

    const importance =
        Number(skill.importance) || 0.5;

    const priority =
        imbalanceFactor *
        importance *
        100;

    return Math.round(
        clampScore(priority)
    );
};


/*
 * Map one DSA concept.
 */
const mapSkill = (
    skill,
    leetcodeSnapshot,
    githubSnapshot
) => {
    const theoryScore =
        calculateTheoryScore(
            skill,
            leetcodeSnapshot
        );

    const practiceScore =
        calculatePracticeScore(
            skill,
            githubSnapshot
        );

    const practiceGap = Math.max(
        0,
        theoryScore - practiceScore
    );

    const overallScore =
        calculateOverallScore(
            theoryScore,
            practiceScore
        );

    const status =
        determineStatus(
            theoryScore,
            practiceScore
        );

    const priorityScore =
        calculatePriority(
            skill,
            theoryScore,
            practiceScore
        );

    return {
        concept: skill.concept,
        category: skill.category,

        theoryScore,
        practiceScore,
        practiceGap,

        overallScore,

        status,

        priorityScore,
        importance: skill.importance,

        practicalApplications:
            skill.practicalApplications
    };
};


/*
 * Map all taxonomy skills.
 */
const mapAllSkills = (
    leetcodeSnapshot,
    githubSnapshot
) => {
    return skillTaxonomy.map(
        (skill) =>
            mapSkill(
                skill,
                leetcodeSnapshot,
                githubSnapshot
            )
    );
};


/*
 * Calculate high-level DSA,
 * practical and readiness scores.
 */
const calculateSummaryScores = (
    skills
) => {
    if (!skills.length) {
        return {
            theoryScore: 0,
            practiceScore: 0,
            readinessScore: 0
        };
    }

    const theoryScore =
        skills.reduce(
            (sum, skill) =>
                sum +
                Number(skill.theoryScore || 0),
            0
        ) / skills.length;

    const practiceScore =
        skills.reduce(
            (sum, skill) =>
                sum +
                Number(skill.practiceScore || 0),
            0
        ) / skills.length;

    /*
     * Readiness is based on both theoretical
     * and practical evidence.
     */
    const readinessScore =
        theoryScore * 0.35 +
        practiceScore * 0.35;

    return {
        theoryScore:
            Math.round(theoryScore),

        practiceScore:
            Math.round(practiceScore),

        readinessScore:
            Math.round(
                clampScore(readinessScore)
            )
    };
};


module.exports = {
    clampScore,
    normalizeText,
    calculateTheoryScore,
    calculatePracticeScore,
    determineStatus,
    calculateOverallScore,
    calculatePriority,
    mapSkill,
    mapAllSkills,
    calculateSummaryScores
};
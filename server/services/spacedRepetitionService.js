/**
 * Spaced Repetition & Unified Developer Activity Streak Service
 * Implements Leitner / SM-2 spaced repetition intervals and
 * multi-source (LeetCode + GitHub + Rewise) daily activity aggregation.
 */

const INTERVAL_STAGES = [
    { count: 1, intervalDays: 1, label: "Stage 1 (1-Day Interval)" },
    { count: 2, intervalDays: 3, label: "Stage 2 (3-Day Interval)" },
    { count: 3, intervalDays: 7, label: "Stage 3 (7-Day Interval)" },
    { count: 4, intervalDays: 14, label: "Stage 4 (14-Day Interval)" },
    { count: 5, intervalDays: 30, label: "Mastery (30-Day Interval)" }
];

/**
 * Calculates the next spaced review interval and due date
 * @param {number} currentRepetitionCount - Current count of completions
 * @param {Date} completionDate - Date of current completion
 * @returns {Object} Interval metadata
 */
function getNextSpacedReview(currentRepetitionCount = 0, completionDate = new Date()) {
    const nextCount = currentRepetitionCount + 1;
    const stageObj = INTERVAL_STAGES.find(s => s.count === nextCount) || {
        count: nextCount,
        intervalDays: Math.min(60, 30 + (nextCount - 5) * 15),
        label: `Mastery+ (${nextCount}th Review)`
    };

    const nextReviewDate = new Date(completionDate);
    nextReviewDate.setDate(nextReviewDate.getDate() + stageObj.intervalDays);

    return {
        repetitionCount: nextCount,
        intervalDays: stageObj.intervalDays,
        repetitionStage: stageObj.label,
        nextReviewDate,
        lastReviewedAt: completionDate
    };
}

/**
 * Humanizes the remaining time until next spaced review
 * @param {Date} nextReviewDate
 * @returns {Object} { text, statusClass, isOverdue, daysRemaining }
 */
function formatSpacedCountdown(nextReviewDate) {
    if (!nextReviewDate) {
        return { text: "Completed", statusClass: "countdown-neutral", isOverdue: false, daysRemaining: 0 };
    }

    const target = new Date(nextReviewDate);
    const now = new Date();
    // Normalize to date boundary
    const targetMid = new Date(target.getFullYear(), target.getMonth(), target.getDate()).getTime();
    const nowMid = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();

    const diffMs = targetMid - nowMid;
    const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));

    if (diffDays < 0) {
        const overdueDays = Math.abs(diffDays);
        return {
            text: `⚠️ Overdue by ${overdueDays}d`,
            statusClass: "countdown-overdue",
            isOverdue: true,
            daysRemaining: diffDays
        };
    }

    if (diffDays === 0) {
        return {
            text: `🔔 Due Today`,
            statusClass: "countdown-due-today",
            isOverdue: true,
            daysRemaining: 0
        };
    }

    if (diffDays === 1) {
        return {
            text: `⏳ Due Tomorrow`,
            statusClass: "countdown-soon",
            isOverdue: false,
            daysRemaining: 1
        };
    }

    return {
        text: `⏳ Due in ${diffDays} days`,
        statusClass: "countdown-upcoming",
        isOverdue: false,
        daysRemaining: diffDays
    };
}

/**
 * Formats a Date object to YYYY-MM-DD
 */
function toDayKey(dateInput) {
    if (!dateInput) return null;
    const d = new Date(dateInput);
    if (!Number.isFinite(d.getTime())) return null;
    return d.toISOString().split("T")[0];
}

/**
 * Computes unified daily activity matrix (past 120 days) and learning streaks
 * combining LeetCode, GitHub, and Rewise revisions.
 */
function calculateUnifiedActivityAndStreak(leetcodeSnapshot, githubSnapshot, completedRevisions = []) {
    const activityMap = new Map();

    const addActivity = (dateVal, type, count = 1) => {
        const dayKey = toDayKey(dateVal);
        if (!dayKey) return;

        if (!activityMap.has(dayKey)) {
            activityMap.set(dayKey, {
                date: dayKey,
                leetcodeProblems: 0,
                githubCommits: 0,
                revisionsCompleted: 0,
                totalPoints: 0
            });
        }

        const entry = activityMap.get(dayKey);
        if (type === "leetcode") {
            entry.leetcodeProblems += count;
            entry.totalPoints += count * 2;
        } else if (type === "github") {
            entry.githubCommits += count;
            entry.totalPoints += count * 1;
        } else if (type === "revision") {
            entry.revisionsCompleted += count;
            entry.totalPoints += count * 3;
        }
    };

    // 1. Process LeetCode Submissions
    if (Array.isArray(leetcodeSnapshot?.submissions)) {
        for (const sub of leetcodeSnapshot.submissions) {
            addActivity(sub.date, "leetcode", Number(sub.count || 1));
        }
    }

    // 2. Process GitHub Commits
    if (Array.isArray(githubSnapshot?.commitActivity)) {
        for (const act of githubSnapshot.commitActivity) {
            addActivity(act.date, "github", Number(act.count || 1));
        }
    }

    // 3. Process Rewise Revisions
    for (const rev of completedRevisions) {
        const revDate = rev.completedAt || rev.updatedAt;
        if (revDate) {
            addActivity(revDate, "revision", 1);
        }
    }

    // 4. Calculate Current Streak & Longest Streak
    const now = new Date();
    const todayKey = toDayKey(now);
    const yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayKey = toDayKey(yesterday);

    const activeDates = Array.from(activityMap.keys())
        .filter(k => (activityMap.get(k)?.totalPoints || 0) > 0)
        .sort(); // Ascending "YYYY-MM-DD"

    const activeDatesSet = new Set(activeDates);
    const streakActiveToday = activeDatesSet.has(todayKey);

    // Calculate current continuous streak
    let currentStreak = 0;
    let checkDate = streakActiveToday ? new Date(now) : new Date(yesterday);

    while (true) {
        const key = toDayKey(checkDate);
        if (activeDatesSet.has(key)) {
            currentStreak++;
            checkDate.setDate(checkDate.getDate() - 1);
        } else {
            break;
        }
    }

    // Calculate all-time longest streak
    let longestStreak = 0;
    let runningStreak = 0;
    let prevDateTime = null;

    for (const dStr of activeDates) {
        const currentD = new Date(`${dStr}T00:00:00Z`);
        if (prevDateTime !== null) {
            const dayDiff = Math.round((currentD.getTime() - prevDateTime) / (1000 * 60 * 60 * 24));
            if (dayDiff === 1) {
                runningStreak++;
            } else if (dayDiff > 1) {
                runningStreak = 1;
            }
        } else {
            runningStreak = 1;
        }
        prevDateTime = currentD.getTime();
        if (runningStreak > longestStreak) {
            longestStreak = runningStreak;
        }
    }

    if (currentStreak > longestStreak) {
        longestStreak = currentStreak;
    }

    // 5. Build 16-week / 112-day heatmap grid ending on today's week
    const TOTAL_DAYS = 112; // 16 weeks * 7 days
    const heatmapDays = [];
    const startDate = new Date(now);
    startDate.setDate(startDate.getDate() - (TOTAL_DAYS - 1));

    for (let i = 0; i < TOTAL_DAYS; i++) {
        const d = new Date(startDate);
        d.setDate(d.getDate() + i);
        const dayKey = toDayKey(d);
        const data = activityMap.get(dayKey) || {
            date: dayKey,
            leetcodeProblems: 0,
            githubCommits: 0,
            revisionsCompleted: 0,
            totalPoints: 0
        };

        // Assign intensity Level (0 to 4)
        let intensity = 0;
        const pts = data.totalPoints;
        if (pts >= 12) intensity = 4;
        else if (pts >= 7) intensity = 3;
        else if (pts >= 4) intensity = 2;
        else if (pts >= 1) intensity = 1;

        heatmapDays.push({
            date: dayKey,
            dayOfWeek: d.getUTCDay(), // 0=Sun, 6=Sat
            totalPoints: pts,
            intensity,
            leetcodeProblems: data.leetcodeProblems,
            githubCommits: data.githubCommits,
            revisionsCompleted: data.revisionsCompleted
        });
    }

    return {
        currentStreak,
        longestStreak,
        streakActiveToday,
        totalActiveDays: activeDates.length,
        totalActivityPoints: Array.from(activityMap.values()).reduce((sum, v) => sum + v.totalPoints, 0),
        heatmapDays
    };
}

module.exports = {
    INTERVAL_STAGES,
    getNextSpacedReview,
    formatSpacedCountdown,
    calculateUnifiedActivityAndStreak
};

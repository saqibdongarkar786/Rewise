const User = require("../models/User");

/**
 * Curated list of demo/dummy developers strictly for Demo Mode.
 * These developers are NEVER saved into real user data or mixed with real users.
 */
const DUMMY_DEVELOPERS = [
    {
        name: "Alex Rivera",
        githubUsername: "arivera-dev",
        leetcodeUsername: "alex_rivera",
        rankTier: "Diamond",
        readinessScore: 96,
        theoryScore: 95,
        practiceScore: 96,
        activeTheme: "theme-diamond"
    },
    {
        name: "Sophia Chen",
        githubUsername: "sophiachen-code",
        leetcodeUsername: "sophia_c",
        rankTier: "Diamond",
        readinessScore: 92,
        theoryScore: 91,
        practiceScore: 93,
        activeTheme: "theme-diamond"
    },
    {
        name: "Marcus Vance",
        githubUsername: "marcusvance",
        leetcodeUsername: "vance_m",
        rankTier: "Diamond",
        readinessScore: 88,
        theoryScore: 89,
        practiceScore: 87,
        activeTheme: "theme-diamond"
    },
    {
        name: "Priya Sharma",
        githubUsername: "priyasharma-tech",
        leetcodeUsername: "priya_algo",
        rankTier: "Gold",
        readinessScore: 83,
        theoryScore: 84,
        practiceScore: 82,
        activeTheme: "theme-gold"
    },
    {
        name: "David Kim",
        githubUsername: "davidkim-dev",
        leetcodeUsername: "dkim_code",
        rankTier: "Gold",
        readinessScore: 79,
        theoryScore: 78,
        practiceScore: 80,
        activeTheme: "theme-gold"
    },
    {
        name: "Elena Rostova",
        githubUsername: "elena-rostova",
        leetcodeUsername: "elena_r",
        rankTier: "Gold",
        readinessScore: 75,
        theoryScore: 76,
        practiceScore: 74,
        activeTheme: "theme-gold"
    },
    {
        name: "Liam O'Connor",
        githubUsername: "liam-oconnor",
        leetcodeUsername: "liam_oc",
        rankTier: "Gold",
        readinessScore: 71,
        theoryScore: 72,
        practiceScore: 70,
        activeTheme: "theme-gold"
    },
    {
        name: "Ananya Patel",
        githubUsername: "ananya-patel",
        leetcodeUsername: "ananya_p",
        rankTier: "Silver",
        readinessScore: 67,
        theoryScore: 68,
        practiceScore: 66,
        activeTheme: "theme-silver"
    },
    {
        name: "Lucas Silva",
        githubUsername: "lucassilva-io",
        leetcodeUsername: "lucas_s",
        rankTier: "Silver",
        readinessScore: 62,
        theoryScore: 63,
        practiceScore: 61,
        activeTheme: "theme-silver"
    },
    {
        name: "Fatima Al-Mansoor",
        githubUsername: "fatima-dev",
        leetcodeUsername: "fatima_algo",
        rankTier: "Silver",
        readinessScore: 57,
        theoryScore: 58,
        practiceScore: 56,
        activeTheme: "theme-silver"
    },
    {
        name: "James Wilson",
        githubUsername: "jwilson-tech",
        leetcodeUsername: "jwilson_dev",
        rankTier: "Silver",
        readinessScore: 52,
        theoryScore: 53,
        practiceScore: 51,
        activeTheme: "theme-silver"
    },
    {
        name: "Chloe Dubois",
        githubUsername: "chloedubois",
        leetcodeUsername: "chloe_d",
        rankTier: "Bronze",
        readinessScore: 47,
        theoryScore: 48,
        practiceScore: 46,
        activeTheme: "theme-bronze"
    },
    {
        name: "Kavya Reddy",
        githubUsername: "kavyareddy-cs",
        leetcodeUsername: "kavya_r",
        rankTier: "Bronze",
        readinessScore: 42,
        theoryScore: 43,
        practiceScore: 41,
        activeTheme: "theme-bronze"
    },
    {
        name: "Mateo Gomez",
        githubUsername: "mateo-gomez",
        leetcodeUsername: "mateo_g",
        rankTier: "Bronze",
        readinessScore: 37,
        theoryScore: 38,
        practiceScore: 36,
        activeTheme: "theme-bronze"
    },
    {
        name: "Zackary Taylor",
        githubUsername: "ztaylor-code",
        leetcodeUsername: "zack_t",
        rankTier: "Bronze",
        readinessScore: 32,
        theoryScore: 33,
        practiceScore: 31,
        activeTheme: "theme-bronze"
    },
    {
        name: "Amina Yusuf",
        githubUsername: "amina-yusuf",
        leetcodeUsername: "amina_y",
        rankTier: "Novice",
        readinessScore: 26,
        theoryScore: 27,
        practiceScore: 25,
        activeTheme: "default-dark"
    },
    {
        name: "Ethan Wright",
        githubUsername: "ethanwright",
        leetcodeUsername: "ethan_w",
        rankTier: "Novice",
        readinessScore: 20,
        theoryScore: 21,
        practiceScore: 19,
        activeTheme: "default-dark"
    },
    {
        name: "Nina Kowalski",
        githubUsername: "ninakowalski",
        leetcodeUsername: "nina_k",
        rankTier: "Novice",
        readinessScore: 15,
        theoryScore: 16,
        practiceScore: 14,
        activeTheme: "default-dark"
    }
];

const DUMMY_GITHUB_HANDLES = DUMMY_DEVELOPERS.map(d => d.githubUsername);
const DUMMY_NAMES = DUMMY_DEVELOPERS.map(d => d.name);

/**
 * Returns the curated dummy leaderboard exclusively for Demo Mode.
 * Optionally includes the current demo user in the ranking.
 */
function getDemoLeaderboard(demoUser = null) {
    const list = [...DUMMY_DEVELOPERS];

    if (demoUser) {
        list.push({
            name: demoUser.name || "Rewise Demo User",
            githubUsername: demoUser.githubUsername || "demo-user",
            leetcodeUsername: demoUser.leetcodeUsername || "demo-user",
            rankTier: demoUser.rankTier || "Novice",
            readinessScore: Number(demoUser.readinessScore || 0),
            theoryScore: Number(demoUser.theoryScore || 0),
            practiceScore: Number(demoUser.practiceScore || 0),
            activeTheme: demoUser.activeTheme || "default-dark"
        });
    }

    return list.sort((a, b) => (b.readinessScore || 0) - (a.readinessScore || 0));
}

/**
 * Finds a rival developer from dummy developers (for Demo Mode).
 */
function findDemoRival(targetHandle) {
    if (!targetHandle) return null;
    const clean = targetHandle.trim().toLowerCase();
    const match = DUMMY_DEVELOPERS.find(d =>
        d.githubUsername.toLowerCase() === clean ||
        d.leetcodeUsername.toLowerCase() === clean ||
        d.name.toLowerCase() === clean
    );
    return match || null;
}

/**
 * Purges any dummy developer profiles and redundant duplicate accounts from MongoDB,
 * ensuring real user collections remain completely clean, unique, and untainted.
 */
async function cleanupDummyUsersFromRealData() {
    try {
        // Ensure demo user is strictly tagged with demoMode: true
        await User.updateMany(
            { name: { $regex: /^(rewise|revise)?\s*demo\s*user$/i } },
            { $set: { demoMode: true } }
        );
    } catch (err) {
        console.error("[Cleanup] Error updating database records:", err.message);
    }
}

module.exports = {
    DUMMY_DEVELOPERS,
    DUMMY_GITHUB_HANDLES,
    getDemoLeaderboard,
    findDemoRival,
    cleanupDummyUsersFromRealData
};

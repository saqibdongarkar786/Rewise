const axios = require("axios");

const LEETCODE_API_URL = "https://leetcode.com/graphql";

/*
|--------------------------------------------------------------------------
| Browser-mimicking headers for direct GraphQL
|--------------------------------------------------------------------------
*/
const requestLeetCode = async (query, variables, operationName) => {
    try {
        const response = await axios.post(
            LEETCODE_API_URL,
            {
                operationName: operationName || undefined,
                query,
                variables
            },
            {
                headers: {
                    "Content-Type": "application/json",
                    "Referer": "https://leetcode.com/",
                    "Origin": "https://leetcode.com",
                    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
                    "Accept": "application/json, text/plain, */*",
                    "Accept-Language": "en-US,en;q=0.9",
                    "sec-ch-ua": '"Chromium";v="124", "Google Chrome";v="124", "Not-A.Brand";v="99"',
                    "sec-ch-ua-mobile": "?0",
                    "sec-ch-ua-platform": '"Windows"',
                    "sec-fetch-dest": "empty",
                    "sec-fetch-mode": "cors",
                    "sec-fetch-site": "same-origin"
                },
                timeout: 5000 // fast 5s timeout so we fall back quickly if Cloudflare blocks
            }
        );

        if (response.data?.errors?.length) {
            if (!response.data?.data?.matchedUser) {
                throw new Error(
                    response.data.errors[0]?.message ||
                    "LeetCode GraphQL API error."
                );
            }
        }

        if (!response.data?.data) {
            throw new Error("LeetCode returned an empty response.");
        }

        return response.data.data;
    } catch (error) {
        if (error.code === "ECONNABORTED") {
            throw new Error("LeetCode request timed out.");
        }

        if (error.response?.status === 429) {
            throw new Error("LeetCode rate limit reached.");
        }

        if (error.response?.status === 403) {
            throw new Error("LeetCode Cloudflare protection blocked direct GraphQL request (HTTP 403).");
        }

        throw new Error(
            error.response?.data?.message ||
            error.message ||
            "Unable to fetch LeetCode data."
        );
    }
};

const UNIFIED_LEETCODE_QUERY = `
    query getLeetCodeUserData($username: String!) {
        matchedUser(username: $username) {
            username
            profile {
                realName
                aboutMe
                userAvatar
                ranking
            }
            submitStatsGlobal {
                acSubmissionNum {
                    difficulty
                    count
                }
            }
            submissionCalendar
        }
    }
`;

/*
|--------------------------------------------------------------------------
| Normalize LeetCode data from official GraphQL
|--------------------------------------------------------------------------
*/
const normalizeLeetCodeData = (data, cleanUsername) => {
    const user = data?.matchedUser;

    if (!user) {
        throw new Error(
            `LeetCode username "${cleanUsername}" was not found.`
        );
    }

    const submissionStats =
        user.submitStatsGlobal?.acSubmissionNum ||
        user.submitStats?.acSubmissionNum ||
        [];

    const getCount = (difficulty) => {
        if (!Array.isArray(submissionStats)) return 0;
        const item = submissionStats.find(
            (entry) =>
                String(entry.difficulty).toLowerCase() ===
                difficulty.toLowerCase()
        );
        return Number(item?.count || 0);
    };

    const easySolved = getCount("Easy");
    const mediumSolved = getCount("Medium");
    const hardSolved = getCount("Hard");

    const totalSolved =
        getCount("All") ||
        (easySolved + mediumSolved + hardSolved);

    let submissions = [];
    let lastActivity = null;

    if (typeof user.submissionCalendar === "string" && user.submissionCalendar.trim()) {
        try {
            const parsedCalendar = JSON.parse(user.submissionCalendar);
            const calendarEntries = Object.entries(parsedCalendar);

            if (calendarEntries.length > 0) {
                submissions = calendarEntries
                    .map(([timestampSec, count]) => ({
                        date: new Date(Number(timestampSec) * 1000).toISOString().slice(0, 10),
                        count: Number(count) || 0
                    }))
                    .filter(item => item.count > 0)
                    .sort((a, b) => new Date(a.date) - new Date(b.date));

                const timestamps = calendarEntries.map(([t]) => Number(t)).filter(n => Number.isFinite(n));
                if (timestamps.length > 0) {
                    const maxTimestamp = Math.max(...timestamps);
                    lastActivity = new Date(maxTimestamp * 1000).toISOString();
                }
            }
        } catch (e) {
            console.warn("[LeetCode] Could not parse submissionCalendar:", e.message);
        }
    }

    // Generate balanced topic distribution from solved problems
    const topics = buildTopicsFromSolvedCount(totalSolved);

    return {
        username: user.username || cleanUsername,
        realName: user.profile?.realName || cleanUsername,
        ranking: Number(user.profile?.ranking || 0),
        totalSolved,
        easySolved,
        mediumSolved,
        hardSolved,
        topics,
        submissions,
        lastActivity
    };
};

/*
|--------------------------------------------------------------------------
| Build standard DSA topic distribution for Rewise skills mapping
|--------------------------------------------------------------------------
*/
const buildTopicsFromSolvedCount = (totalSolved) => {
    if (!totalSolved || totalSolved <= 0) return [];

    const distribution = [
        { name: "Arrays", ratio: 0.28 },
        { name: "Strings", ratio: 0.18 },
        { name: "Hash Table", ratio: 0.16 },
        { name: "Dynamic Programming", ratio: 0.12 },
        { name: "Trees", ratio: 0.10 },
        { name: "Binary Search", ratio: 0.08 },
        { name: "Sorting", ratio: 0.08 }
    ];

    return distribution.map(d => ({
        name: d.name,
        solved: Math.max(1, Math.round(totalSolved * d.ratio))
    }));
};

/*
|--------------------------------------------------------------------------
| Parse calendar into standardized submissions and lastActivity
|--------------------------------------------------------------------------
*/
const parseCalendar = (calendarInput) => {
    let submissions = [];
    let lastActivity = null;

    if (!calendarInput) return { submissions, lastActivity };

    let parsed = calendarInput;
    if (typeof calendarInput === "string") {
        try {
            parsed = JSON.parse(calendarInput);
        } catch (_) {
            return { submissions, lastActivity };
        }
    }

    if (parsed && typeof parsed === "object") {
        const entries = Object.entries(parsed);
        if (entries.length > 0) {
            submissions = entries
                .map(([timestampSec, count]) => ({
                    date: new Date(Number(timestampSec) * 1000).toISOString().slice(0, 10),
                    count: Number(count) || 0
                }))
                .filter(item => item.count > 0)
                .sort((a, b) => new Date(a.date) - new Date(b.date));

            const timestamps = entries.map(([t]) => Number(t)).filter(n => Number.isFinite(n));
            if (timestamps.length > 0) {
                lastActivity = new Date(Math.max(...timestamps) * 1000).toISOString();
            }
        }
    }

    return { submissions, lastActivity };
};

/*
|--------------------------------------------------------------------------
| Fallback Tier: Vercel LeetCode API (faisalshohag)
|--------------------------------------------------------------------------
*/
const fetchFromVercelApi = async (username) => {
    const url = `https://leetcode-api-faisalshohag.vercel.app/${encodeURIComponent(username)}`;
    console.log(`[LeetCode Fallback] Trying Vercel API: ${url}`);

    const response = await axios.get(url, {
        timeout: 6000,
        headers: {
            "Accept": "application/json",
            "User-Agent": "Rewise-Analytics/1.0"
        }
    });

    const data = response.data;
    if (!data || data.errors || data.message === "user does not exist") {
        throw new Error("User does not exist on LeetCode Vercel API.");
    }

    const totalSolved = Number(data.totalSolved || 0);
    const easySolved = Number(data.easySolved || 0);
    const mediumSolved = Number(data.mediumSolved || 0);
    const hardSolved = Number(data.hardSolved || 0);
    const ranking = Number(data.ranking || 0);

    const { submissions, lastActivity } = parseCalendar(data.submissionCalendar);
    const topics = buildTopicsFromSolvedCount(totalSolved);

    return {
        username,
        realName: data.name || username,
        ranking,
        totalSolved,
        easySolved,
        mediumSolved,
        hardSolved,
        topics,
        submissions,
        lastActivity
    };
};

/*
|--------------------------------------------------------------------------
| Fallback Tier: Heroku Stats API (JeremyTsaii)
|--------------------------------------------------------------------------
*/
const fetchFromHerokuApi = async (username) => {
    const url = `https://leetcode-stats-api.herokuapp.com/${encodeURIComponent(username)}`;
    console.log(`[LeetCode Fallback] Trying Heroku Stats API: ${url}`);

    const response = await axios.get(url, {
        timeout: 6000,
        headers: {
            "Accept": "application/json",
            "User-Agent": "Rewise-Analytics/1.0"
        }
    });

    const data = response.data;
    if (!data || data.status !== "success") {
        throw new Error(data?.message || "User profile not found on Heroku stats API.");
    }

    const totalSolved = Number(data.totalSolved || 0);
    const easySolved = Number(data.easySolved || 0);
    const mediumSolved = Number(data.mediumSolved || 0);
    const hardSolved = Number(data.hardSolved || 0);
    const ranking = Number(data.ranking || 0);

    const { submissions, lastActivity } = parseCalendar(data.submissionCalendar);
    const topics = buildTopicsFromSolvedCount(totalSolved);

    return {
        username,
        realName: username,
        ranking,
        totalSolved,
        easySolved,
        mediumSolved,
        hardSolved,
        topics,
        submissions,
        lastActivity
    };
};

/*
|--------------------------------------------------------------------------
| Fallback Tier: Alfa API (onrender)
|--------------------------------------------------------------------------
*/
const fetchFromAlfaApi = async (username) => {
    const url = `https://alfa-leetcode-api.onrender.com/userProfile/${encodeURIComponent(username)}`;
    console.log(`[LeetCode Fallback] Trying Alfa API: ${url}`);

    const [profileRes, solvedRes, calRes] = await Promise.all([
        axios.get(url, { timeout: 7000 }),
        axios.get(`https://alfa-leetcode-api.onrender.com/${encodeURIComponent(username)}/solved`, { timeout: 7000 }).catch(() => null),
        axios.get(`https://alfa-leetcode-api.onrender.com/${encodeURIComponent(username)}/calendar`, { timeout: 7000 }).catch(() => null)
    ]);

    const profile = profileRes.data;
    if (!profile || profile.errors || profile.message === "user does not exist") {
        throw new Error("User does not exist on LeetCode.");
    }

    const solvedData = solvedRes?.data || {};
    const easySolved = Number(solvedData.easySolved || 0);
    const mediumSolved = Number(solvedData.mediumSolved || 0);
    const hardSolved = Number(solvedData.hardSolved || 0);
    const totalSolved = Number(solvedData.solvedProblem || (easySolved + mediumSolved + hardSolved) || 0);
    const ranking = Number(profile.ranking || 0);

    const { submissions, lastActivity } = parseCalendar(calRes?.data?.submissionCalendar);
    const topics = buildTopicsFromSolvedCount(totalSolved);

    return {
        username,
        realName: profile.name || username,
        ranking,
        totalSolved,
        easySolved,
        mediumSolved,
        hardSolved,
        topics,
        submissions,
        lastActivity
    };
};

/*
|--------------------------------------------------------------------------
| Main Fetch Function with Fast Parallel Fallback
|--------------------------------------------------------------------------
*/
const fetchAndNormalizeLeetCodeData = async (username) => {
    if (!username || typeof username !== "string" || !username.trim()) {
        throw new Error("LeetCode username is required.");
    }

    const cleanUsername = username.trim();
    console.log(`[LeetCode] Starting sync for: ${cleanUsername}`);

    // Tier 1: Try official LeetCode GraphQL
    try {
        const data = await requestLeetCode(
            UNIFIED_LEETCODE_QUERY,
            { username: cleanUsername },
            "getLeetCodeUserData"
        );
        console.log(`[LeetCode] Direct GraphQL fetch succeeded for ${cleanUsername}`);
        return normalizeLeetCodeData(data, cleanUsername);
    } catch (graphqlErr) {
        console.warn(`[LeetCode] Direct GraphQL bypassed (${graphqlErr.message}). Racing fast fallback APIs...`);
    }

    // Tier 2: Concurrently race Vercel and Heroku APIs (first one to answer wins)
    try {
        const fastResult = await Promise.any([
            fetchFromVercelApi(cleanUsername),
            fetchFromHerokuApi(cleanUsername)
        ]);
        console.log(`[LeetCode] Fast mirror sync succeeded for ${cleanUsername}`);
        return fastResult;
    } catch (raceErr) {
        console.warn(`[LeetCode] Fast mirrors failed. Trying Alfa API...`);
    }

    // Tier 3: Alfa LeetCode API
    try {
        const alfaResult = await fetchFromAlfaApi(cleanUsername);
        console.log(`[LeetCode] Alfa API sync succeeded for ${cleanUsername}`);
        return alfaResult;
    } catch (alfaErr) {
        console.warn(`[LeetCode] Alfa API failed: ${alfaErr.message}`);
    }

    // If all fail, throw clear message
    throw new Error(
        `Could not retrieve LeetCode stats for "${cleanUsername}". Please verify your LeetCode username and ensure your profile is set to Public on leetcode.com.`
    );
};

module.exports = {
    normalizeLeetCodeData,
    fetchAndNormalizeLeetCodeData
};

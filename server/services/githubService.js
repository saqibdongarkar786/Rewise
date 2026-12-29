const axios = require("axios");

const GITHUB_API_URL = "https://api.github.com";

const githubClient = axios.create({
    baseURL: GITHUB_API_URL,
    timeout: 8000,
    headers: {
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        "User-Agent": "Rewise-Student-Analytics/1.0"
    }
});

/**
 * Build GitHub request headers.
 * A GitHub token is optional but recommended for higher API limits (5000/hr vs 60/hr).
 */
const getHeaders = () => {
    const headers = {};

    if (process.env.GITHUB_TOKEN?.trim()) {
        headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN.trim()}`;
    }

    return headers;
};

/**
 * Generic GitHub API request helper with fast timeout.
 */
const githubRequest = async (url, params = {}) => {
    try {
        const response = await githubClient.get(url, {
            params,
            headers: getHeaders()
        });
        return response.data;
    } catch (error) {
        const status = error.response?.status;

        if (error.code === "ECONNABORTED") {
            throw new Error("GitHub request timed out.");
        }

        if (status === 404) {
            throw new Error("GitHub username or repository not found.");
        }

        if (status === 401) {
            throw new Error("GitHub authentication failed. Please check your GITHUB_TOKEN in .env.");
        }

        if (status === 403 || status === 429) {
            throw new Error(
                "GitHub API rate limit reached (60 requests/hr for unauthenticated IP). Please add a free GITHUB_TOKEN in your .env file or try again later."
            );
        }

        throw new Error(
            error.response?.data?.message ||
            error.message ||
            "Unable to fetch GitHub data."
        );
    }
};

/**
 * Fetch repositories owned by a GitHub user.
 */
const fetchRepositories = async (username) => {
    if (!username || typeof username !== "string") {
        throw new Error("GitHub username is required.");
    }

    const cleanUsername = username.trim();

    const repositories = await githubRequest(
        `/users/${encodeURIComponent(cleanUsername)}/repos`,
        {
            per_page: 50,
            page: 1,
            type: "owner",
            sort: "pushed",
            direction: "desc"
        }
    );

    if (!Array.isArray(repositories)) {
        throw new Error("GitHub returned an invalid repository response.");
    }

    return repositories;
};

/**
 * Fetch complete repository information.
 */
const fetchRepositoryDetails = async (username, repository) => {
    if (!username || !repository) {
        throw new Error("GitHub username and repository are required.");
    }

    return githubRequest(
        `/repos/${encodeURIComponent(username)}/${encodeURIComponent(repository)}`
    );
};

/**
 * Fetch language byte statistics for a repository.
 */
const fetchLanguages = async (username, repository) => {
    try {
        const data = await githubRequest(
            `/repos/${encodeURIComponent(username)}/${encodeURIComponent(repository)}/languages`
        );
        return data && typeof data === "object" ? data : {};
    } catch (err) {
        return {};
    }
};

/**
 * Fetch repository topics.
 */
const fetchTopics = async (username, repository) => {
    try {
        const data = await githubRequest(
            `/repos/${encodeURIComponent(username)}/${encodeURIComponent(repository)}/topics`
        );
        return Array.isArray(data?.names) ? data.names : [];
    } catch (err) {
        return [];
    }
};

/**
 * Fetch GitHub's weekly commit activity.
 */
const fetchCommitActivity = async (username, repository) => {
    try {
        const data = await githubRequest(
            `/repos/${encodeURIComponent(username)}/${encodeURIComponent(repository)}/stats/commit_activity`
        );

        if (!Array.isArray(data)) {
            return [];
        }

        return data;
    } catch (error) {
        return [];
    }
};

/**
 * Convert GitHub weekly commit activity into daily activity.
 */
const normalizeCommitActivity = (weeklyActivity) => {
    if (!Array.isArray(weeklyActivity)) {
        return [];
    }

    const activity = [];

    for (const week of weeklyActivity) {
        const weekTimestamp = Number(week?.week);
        const days = Array.isArray(week?.days) ? week.days : [];

        if (!Number.isFinite(weekTimestamp) || days.length === 0) {
            continue;
        }

        days.forEach((count, dayIndex) => {
            const commitCount = Math.max(0, Number(count) || 0);

            if (commitCount > 0) {
                const dayDate = new Date((weekTimestamp + dayIndex * 86400) * 1000);
                activity.push({
                    date: dayDate.toISOString(),
                    count: commitCount
                });
            }
        });
    }

    return activity;
};

const normalizeGitHubData = (
    username,
    repositories,
    repositoryActivities = []
) => {
    const languageTotals = {};
    let totalCommits = 0;

    const normalizedRepositories = repositories.map((repo) => {
        const languages = Object.keys(repo.languageMap || {});

        languages.forEach((language) => {
            languageTotals[language] =
                (languageTotals[language] || 0) +
                Number(repo.languageMap[language] || 0);
        });

        const repositoryCommits = Math.max(0, Number(repo.commits) || 0);
        totalCommits += repositoryCommits;

        return {
            name: repo.name,
            description: repo.description || "",
            stars: Math.max(0, Number(repo.stars) || 0),
            forks: Math.max(0, Number(repo.forks) || 0),
            languages,
            topics: Array.isArray(repo.topics) ? repo.topics : [],
            commits: repositoryCommits,
            lastActivity: repo.lastActivity || null
        };
    });

    const totalLanguageBytes = Object.values(languageTotals).reduce(
        (sum, value) => sum + Number(value || 0),
        0
    );

    const languages = Object.entries(languageTotals)
        .map(([name, bytes]) => ({
            name,
            bytes: Number(bytes) || 0,
            percentage:
                totalLanguageBytes > 0
                    ? Number(((bytes / totalLanguageBytes) * 100).toFixed(2))
                    : 0
        }))
        .sort((a, b) => b.bytes - a.bytes);

    const commitActivity = Array.isArray(repositoryActivities)
        ? repositoryActivities
            .filter((item) => item && item.date && Number(item.count) > 0)
            .map((item) => ({
                date: new Date(item.date).toISOString(),
                count: Math.max(0, Number(item.count) || 0)
            }))
            .sort((a, b) => new Date(a.date) - new Date(b.date))
        : [];

    const lastActivity =
        normalizedRepositories
            .filter((repo) => repo.lastActivity)
            .sort((a, b) => new Date(b.lastActivity) - new Date(a.lastActivity))[0]
            ?.lastActivity || null;

    return {
        username,
        totalRepositories: normalizedRepositories.length,
        totalCommits,
        languages,
        repositories: normalizedRepositories,
        commitActivity,
        lastActivity
    };
};

/**
 * Fetch all GitHub data with fast parallel enrichment.
 */
const fetchAndNormalizeGitHubData = async (username) => {
    if (!username || typeof username !== "string" || !username.trim()) {
        throw new Error("GitHub username is required.");
    }

    const cleanUsername = username.trim();
    console.log(`[GitHub] Sync started for: ${cleanUsername}`);

    // Step 1: Fetch user repositories
    const repositories = await fetchRepositories(cleanUsername);

    // Step 2: Fetch user public activity events for real-time daily activity
    const userEventsPromise = (async () => {
        try {
            const events = await githubRequest(`/users/${encodeURIComponent(cleanUsername)}/events/public`, { per_page: 50 });
            if (!Array.isArray(events)) return [];
            const actList = [];
            events.forEach(ev => {
                if (ev.created_at) {
                    const count = ev.type === "PushEvent" && Array.isArray(ev.payload?.commits)
                        ? Math.max(1, ev.payload.commits.length)
                        : 1;
                    actList.push({
                        date: new Date(ev.created_at).toISOString().slice(0, 10),
                        count
                    });
                }
            });
            return actList;
        } catch (e) {
            return [];
        }
    })();

    // Step 3: Adaptive enrichment: only do deep multi-request inspection if GITHUB_TOKEN is present
    const hasToken = Boolean(process.env.GITHUB_TOKEN?.trim());
    const maxDeepRepos = hasToken ? 5 : 0; // If no token, 0 deep calls to preserve 60 req/hr IP limit

    const nonForks = repositories.filter((r) => !r.fork);
    const reposToInspect = maxDeepRepos > 0 ? (nonForks.length > 0 ? nonForks : repositories).slice(0, maxDeepRepos) : [];
    const inspectedNames = new Set(reposToInspect.map((r) => r.name));

    const allCommitActivity = [];

    // Parallel enrichment for top repos
    const deepEnrichmentPromises = reposToInspect.map(async (repository) => {
        const repoName = repository.name;

        // Use topics on the repository object if already provided by GitHub API
        const topics =
            Array.isArray(repository.topics) && repository.topics.length > 0
                ? repository.topics
                : await fetchTopics(cleanUsername, repoName);

        // Concurrently fetch languages and commit statistics
        const [languageMap, commitActivity] = await Promise.all([
            fetchLanguages(cleanUsername, repoName),
            fetchCommitActivity(cleanUsername, repoName)
        ]);

        let commits = 0;
        if (Array.isArray(commitActivity) && commitActivity.length > 0) {
            commits = commitActivity.reduce(
                (sum, week) => sum + Math.max(0, Number(week?.total) || 0),
                0
            );
            const normalized = normalizeCommitActivity(commitActivity);
            normalized.forEach((act) =>
                allCommitActivity.push({
                    date: act.date,
                    count: act.count,
                    repository: repoName
                })
            );
        }

        return {
            name: repoName,
            description: repository.description || "",
            stars: Number(repository.stargazers_count || 0),
            forks: Number(repository.forks_count || 0),
            languageMap:
                languageMap && Object.keys(languageMap).length > 0
                    ? languageMap
                    : repository.language
                    ? {
                          [repository.language]: Math.max(
                              1000,
                              Number(repository.size || 1) * 1024
                          )
                      }
                    : {},
            topics,
            commits,
            lastActivity:
                repository.pushed_at || repository.updated_at || null
        };
    });

    const [enrichedTopRepos, liveUserEvents] = await Promise.all([
        Promise.all(deepEnrichmentPromises),
        userEventsPromise
    ]);

    // Merge live user events into activity
    liveUserEvents.forEach(act => allCommitActivity.push(act));

    // Light enrichment for remaining repositories (zero extra API calls)
    const remainingRepos = repositories
        .filter((r) => !inspectedNames.has(r.name))
        .map((repository) => ({
            name: repository.name,
            description: repository.description || "",
            stars: Number(repository.stargazers_count || 0),
            forks: Number(repository.forks_count || 0),
            languageMap: repository.language
                ? {
                      [repository.language]: Math.max(
                          1000,
                          Number(repository.size || 1) * 1024
                      )
                  }
                : {},
            topics: Array.isArray(repository.topics) ? repository.topics : [],
            commits: 0,
            lastActivity:
                repository.pushed_at || repository.updated_at || null
        }));

    const enrichedRepositories = [...enrichedTopRepos, ...remainingRepos];

    // Combine duplicate daily commit activity
    const activityByDate = {};
    for (const activity of allCommitActivity) {
        if (!activity?.date) continue;
        const date = new Date(activity.date);
        if (Number.isNaN(date.getTime())) continue;

        const dateKey = date.toISOString().slice(0, 10);
        activityByDate[dateKey] =
            (activityByDate[dateKey] || 0) + Math.max(0, Number(activity.count) || 0);
    }

    const normalizedCommitActivity = Object.entries(activityByDate)
        .map(([date, count]) => ({ date: `${date}T00:00:00.000Z`, count }))
        .sort((a, b) => new Date(a.date) - new Date(b.date));

    const normalized = normalizeGitHubData(
        cleanUsername,
        enrichedRepositories,
        normalizedCommitActivity
    );

    console.log(
        `[GitHub] Sync complete: ${normalized.totalRepositories} repos, ${normalized.totalCommits} commits, ${normalized.commitActivity.length} activity points.`
    );
    return normalized;
};

module.exports = {
    fetchRepositories,
    fetchRepositoryDetails,
    fetchCommitActivity,
    fetchLanguages,
    fetchTopics,
    normalizeCommitActivity,
    normalizeGitHubData,
    fetchAndNormalizeGitHubData
};

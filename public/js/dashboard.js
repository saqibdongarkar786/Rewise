/* =========================================
   REWISE DASHBOARD CONTROLLER
========================================= */
const params = new URLSearchParams(window.location.search);
let USER_ID = params.get("userId");

if (!USER_ID || USER_ID === "null" || USER_ID === "undefined") {
    USER_ID = localStorage.getItem("rewise_user_id");
}

if (USER_ID && USER_ID !== "null" && USER_ID !== "undefined") {
    localStorage.setItem("rewise_user_id", USER_ID);
    if (!params.get("userId")) {
        const newUrl = `${window.location.pathname}?userId=${encodeURIComponent(USER_ID)}`;
        window.history.replaceState(null, "", newUrl);
    }
} else {
    window.location.href = "/";
}

let dashboardData = null;
let selectedRevision = null;

/* =========================================
   DOM HELPERS
========================================= */

const $ = (id) => document.getElementById(id);

const show = (element) => {
    if (element) {
        element.classList.remove("hidden");
    }
};

const hide = (element) => {
    if (element) {
        element.classList.add("hidden");
    }
};


/* =========================================
   INITIALIZE DASHBOARD
========================================= */

document.addEventListener("DOMContentLoaded", () => {

    setupEventListeners();

    // Dynamically wire the leaderboard button with the current userId
    const leaderboardBtn = $("leaderboardBtn");
    if (leaderboardBtn) {
        const currentId = USER_ID || localStorage.getItem("rewise_user_id");
        if (currentId && currentId !== "null" && currentId !== "undefined") {
            leaderboardBtn.href = `/leaderboard.html?userId=${encodeURIComponent(currentId)}`;
        }
        leaderboardBtn.addEventListener("click", () => {
            const uid = USER_ID || localStorage.getItem("rewise_user_id");
            if (uid && uid !== "null" && uid !== "undefined") {
                leaderboardBtn.href = `/leaderboard.html?userId=${encodeURIComponent(uid)}`;
            }
        });
    }

    loadDashboard();

});

// Listen for back/forward navigation or BFCache restoration
window.addEventListener("pageshow", (event) => {
    if (event.persisted) {
        loadDashboard();
    }
});


/* =========================================
   LOAD DASHBOARD
========================================= */

async function loadDashboard() {
    if (!USER_ID || USER_ID === "null" || USER_ID === "undefined") {
        const currentParams = new URLSearchParams(window.location.search);
        USER_ID = currentParams.get("userId") || localStorage.getItem("rewise_user_id");
    }

    if (!USER_ID || USER_ID === "null" || USER_ID === "undefined") {
        window.location.href = "/";
        return;
    }

    show($("loadingState"));
    hide($("errorState"));
    hide($("dashboardContent"));

    try {
        dashboardData = await getDashboard(USER_ID);

        // Apply the active theme BEFORE rendering charts so canvases match the active palette
        const initialUser = dashboardData.user || dashboardData.data?.user;
        if (initialUser?.activeTheme) {
            document.body.className = initialUser.activeTheme;
            localStorage.setItem("rewise_active_theme", initialUser.activeTheme);
        }

        renderDashboard(dashboardData);

        // --- NEW RANK & THEME LOGIC STARTS HERE ---
        // Extract the user data (handles both response structures)
        const user = dashboardData.user || dashboardData.data?.user;

        if (user) {
            // 1. Instantly apply the active theme to the whole page
            if (user.activeTheme) {
                document.body.className = user.activeTheme;
                localStorage.setItem("rewise_active_theme", user.activeTheme);
            }

            // 2. Display the correct Rank Tier on the badge
            const badgeElement = document.getElementById("rankBadge");
            if (badgeElement && user.rankTier) {
                // Dictionary of geometric SVG shapes for each rank
                const rankShapes = {
                    'Novice': '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"></circle></svg>', 
                    'Bronze': '<svg viewBox="0 0 24 24"><path d="M12 2L22 20H2L12 2Z"></path></svg>', 
                    'Silver': '<svg viewBox="0 0 24 24"><path d="M21 16V8L14.928 2H9.072L3 8V16L9.072 22H14.928L21 16Z"></path></svg>', 
                    'Gold': '<svg viewBox="0 0 24 24"><path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z"></path></svg>', 
                    // Inserted class="diamond-shape" into the tag below
                    'Diamond': '<svg class="diamond-shape" viewBox="0 0 24 24"><path d="M12 2L22 12L12 22L2 12L12 2Z"></path></svg>' 
                };

                // Get the correct shape (fallback to Novice if not found)
                const shapeSvg = rankShapes[user.rankTier] || rankShapes['Novice'];

                // Make the badge visible and inject the SVG + text
                badgeElement.style.display = "inline-flex"; 
                badgeElement.innerHTML = `${shapeSvg} <span>${user.rankTier}</span>`;
            }
            // 3. VIP Theme Selector Eligibility & Button Setup
            const isVipEligible = Boolean(dashboardData.isVipThemeEligible ?? dashboardData.data?.isVipThemeEligible);
            const leaderboardRank = dashboardData.leaderboardRank ?? dashboardData.data?.leaderboardRank ?? 1;
            const vipBtn = document.getElementById("vipThemeBtn");

            if (vipBtn) {
                if (isVipEligible) {
                    vipBtn.classList.remove("hidden");
                    vipBtn.style.display = "inline-flex";
                    vipBtn.onclick = () => {
                        openVipThemeModal(user, leaderboardRank);
                    };
                } else {
                    vipBtn.classList.add("hidden");
                    vipBtn.style.display = "none";
                }
            }
        }
        // --- NEW RANK & THEME LOGIC ENDS HERE ---

        // Check for Rank-Up Reward Notification
        const rankUpNotification = dashboardData.data?.rankUpNotification || dashboardData.rankUpNotification;
        if (rankUpNotification && rankUpNotification.achieved) {
            triggerRankUpRewardModal(rankUpNotification, user);
        }

        hide($("loadingState"));
        show($("dashboardContent"));

    } catch (error) {
        console.error("Dashboard error:", error);

        hide($("loadingState"));

        $("errorMessage").textContent =
            error.message || "Unable to load dashboard.";

        show($("errorState"));
    }
}


/* =========================================
   RENDER EVERYTHING
========================================= */

function renderDashboard(data) {

    renderUser(data.user, data.streak);

    renderSourceStatus(data.sources);

    renderSummary(data.summary);

    renderRival(data.user, data.summary, data.rival);

    renderLeetCode(data.leetcode);

    renderGitHub(data.github, data.user);

    renderUnifiedHeatmap(data.heatmap);

    renderRevisions(data.revisions);

    renderSkills(data.skills);

    try {
        renderCharts(data);
    } catch (chartErr) {
        console.error("Non-fatal chart render error:", chartErr);
    }

}


/* =========================================
   USER
========================================= */

function renderUser(user, streak) {

    $("studentName").textContent =
        user?.name || "Student";

    $("githubUsername").textContent =
        `GitHub: ${user?.githubUsername || "Not connected"}`;

    $("leetcodeUsername").textContent =
        `LeetCode: ${user?.leetcodeUsername || "Not connected"}`;

    const streakCount = streak?.currentStreak ?? user?.currentStreak ?? 0;
    const longestStreak = streak?.longestStreak ?? user?.longestStreak ?? 0;
    const streakActiveToday = Boolean(streak?.streakActiveToday ?? user?.streakActiveToday);

    const streakCountEl = $("streakCount");
    if (streakCountEl) {
        streakCountEl.textContent = streakCount;
    }

    const streakBadgeEl = $("streakBadge");
    if (streakBadgeEl) {
        streakBadgeEl.title = `Current Streak: ${streakCount} day${streakCount === 1 ? "" : "s"} | Longest: ${longestStreak} day${longestStreak === 1 ? "" : "s"}${streakActiveToday ? " (Active today!)" : " (Complete any activity today to continue your streak!)"}`;
        if (streakActiveToday) {
            streakBadgeEl.style.borderColor = "#f97316";
            streakBadgeEl.style.boxShadow = "0 0 14px rgba(249, 115, 22, 0.4)";
        } else {
            streakBadgeEl.style.borderColor = "rgba(249, 115, 22, 0.35)";
            streakBadgeEl.style.boxShadow = "0 0 10px rgba(249, 115, 22, 0.2)";
        }
    }
}


/* =========================================
   DATA SOURCE STATUS
========================================= */

function renderSourceStatus(sources) {

    const leetcodeDemo =
        Boolean(sources?.leetcode?.isDemo);

    const githubDemo =
        Boolean(sources?.github?.isDemo);

    if (leetcodeDemo || githubDemo) {

        $("dataSourceBadge").textContent =
            "Demo Data";

    } else {

        $("dataSourceBadge").textContent =
            (sources?.leetcode?.available || sources?.github?.available) ? "Live Data" : "No Data";
    }

    updateStatusDot(
        $("leetcodeStatus"),
        sources?.leetcode?.available
    );

    updateStatusDot(
        $("githubStatus"),
        sources?.github?.available
    );
}


function updateStatusDot(element, available) {

    if (!element) return;

    element.title =
        available
            ? "Data available"
            : "Data unavailable";
}


/* =========================================
   SUMMARY & PERCENTILE
========================================= */

function renderSummary(summary) {

    $("theoryScore").textContent =
        formatScore(summary?.theoryScore);

    $("practicalScore").textContent =
        formatScore(summary?.practicalScore);

    $("retentionScore").textContent =
        formatScore(summary?.retentionScore);

    $("readinessScore").textContent =
        formatScore(summary?.readinessScore);

    // Feature 3: Dynamic Percentile Badge
    const percentileBadge = $("percentileBadge");
    const percentileRank = $("percentileRank");
    if (percentileBadge && percentileRank && summary?.topPercentage !== undefined) {
        percentileRank.textContent = `${summary.topPercentage}%`;
        percentileBadge.classList.remove("hidden");
    }
}


/* =========================================
   FEATURE 2: RIVAL CHALLENGE (1v1)
========================================= */

function renderRival(user, summary, rival) {
    const rivalCard = $("rivalCard");
    if (!rivalCard) return;

    if (!rival) {
        rivalCard.innerHTML = `
            <div style="text-align: center; padding: 2.25rem 1rem;">
                <div style="font-size: 2.25rem; margin-bottom: 8px;">⚔️</div>
                <h3 style="font-size: 1.15rem; font-weight: 800; margin-bottom: 6px;">No Rival Connected</h3>
                <p style="opacity: 0.75; font-size: 0.92rem; max-width: 440px; margin: 0 auto 1.5rem auto;">
                    Select a colleague, friend, or rival from the leaderboard to track who is ahead in theory and practical mastery.
                </p>
                <button id="cardSetRivalBtn" data-action="open-rival-modal" class="btn btn-primary" type="button">
                    ⚔️ Set Rival Username
                </button>
            </div>
        `;
        return;
    }

    if (!rival.found) {
        const configuredName = escapeHtml(rival.username || user?.rivalUsername || "Rival");
        const messageText = escapeHtml(rival.message || `Rival "${configuredName}" is saved, but not yet registered.`);

        rivalCard.innerHTML = `
            <div style="padding: 1.75rem 1.25rem; text-align: center;">
                <div style="display: inline-flex; align-items: center; gap: 8px; padding: 4px 14px; border-radius: 9999px; background: rgba(245, 158, 11, 0.12); border: 1px solid rgba(245, 158, 11, 0.3); color: #f59e0b; font-weight: 800; font-size: 0.8rem; margin-bottom: 12px;">
                    <span>⚔️ RIVAL SET: <strong>${configuredName}</strong></span>
                </div>
                <h3 style="font-size: 1.15rem; font-weight: 800; margin-bottom: 6px;">
                    Rival Pending Sync / Registration
                </h3>
                <p style="opacity: 0.8; font-size: 0.9rem; max-width: 480px; margin: 0 auto 1.25rem auto; line-height: 1.5;">
                    ${messageText}
                </p>
                <div style="display: flex; gap: 10px; justify-content: center; flex-wrap: wrap;">
                    <button class="btn btn-secondary change-rival-btn" data-action="open-rival-modal" style="font-size: 0.85rem;" type="button">
                        ✏️ Change Rival
                    </button>
                    <button class="btn btn-primary" data-action="reload-dashboard" style="font-size: 0.85rem;" type="button">
                        ↻ Re-check Status
                    </button>
                </div>
            </div>
        `;
        return;
    }

    const userReadiness = Number(summary?.readinessScore || 0);
    const rivalReadiness = Number(rival.readinessScore || 0);
    const userTheory = Number(summary?.theoryScore || 0);
    const rivalTheory = Number(rival.theoryScore || 0);
    const userPractice = Number(summary?.practicalScore || 0);
    const rivalPractice = Number(rival.practiceScore || 0);

    const userName = escapeHtml(user?.name || "You");
    const rivalName = escapeHtml(rival?.name || rival?.username || "Rival");
    const userTier = escapeHtml(user?.rankTier || "Novice");
    const rivalTier = escapeHtml(rival?.rankTier || "Novice");

    // Calculate comparative percentages for bar fills
    const calcWidth = (val1, val2) => {
        const total = val1 + val2;
        if (total === 0) return { u: 50, r: 50 };
        const u = Math.round((val1 / total) * 100);
        return { u, r: 100 - u };
    };

    const readinessBars = calcWidth(userReadiness, rivalReadiness);
    const theoryBars = calcWidth(userTheory, rivalTheory);
    const practiceBars = calcWidth(userPractice, rivalPractice);

    let matchVerdict = "";
    if (userReadiness > rivalReadiness) {
        matchVerdict = `<span style="color: var(--success, #16a34a); font-weight: 800;">🔥 You are leading by ${userReadiness - rivalReadiness} pts!</span>`;
    } else if (userReadiness < rivalReadiness) {
        matchVerdict = `<span style="color: var(--danger, #dc2626); font-weight: 800;">⚡ ${rivalName} is leading by ${rivalReadiness - userReadiness} pts!</span>`;
    } else {
        matchVerdict = `<span style="color: var(--accent-color); font-weight: 800;">🤝 Dead Heat! Scores are tied!</span>`;
    }

    rivalCard.innerHTML = `
        <div class="rival-grid">
            
            <!-- User Side -->
            <div class="rival-user-card" style="border-left: 4px solid var(--accent-color);">
                <span class="tier-pill tier-${userTier.toLowerCase()}">${userTier}</span>
                <h3 style="font-size: 1.15rem; font-weight: 800; margin: 8px 0 4px 0;">${userName} (You)</h3>
                <div style="font-size: 2rem; font-weight: 900; color: var(--accent-color);">${userReadiness}</div>
                <div style="font-size: 0.8rem; opacity: 0.7;">Overall Readiness</div>
            </div>

            <!-- VS Badge -->
            <div style="display: flex; flex-direction: column; align-items: center; gap: 6px;">
                <div class="rival-vs-badge">VS</div>
                <div style="font-size: 0.82rem; text-align: center;">${matchVerdict}</div>
            </div>

            <!-- Rival Side -->
            <div class="rival-user-card" style="border-right: 4px solid #ef4444;">
                <span class="tier-pill tier-${rivalTier.toLowerCase()}">${rivalTier}</span>
                <h3 style="font-size: 1.15rem; font-weight: 800; margin: 8px 0 4px 0;">${rivalName}</h3>
                <div style="font-size: 2rem; font-weight: 900; color: #ef4444;">${rivalReadiness}</div>
                <div style="font-size: 0.8rem; opacity: 0.7;">Overall Readiness</div>
            </div>

        </div>

        <!-- Comparative Progress Breakdown -->
        <div class="rival-stat-row">
            
            <!-- Readiness Comparison -->
            <div class="rival-bar-wrapper">
                <div class="rival-bar-labels">
                    <span>${userName}: <strong>${userReadiness}</strong></span>
                    <span>Readiness Indicator</span>
                    <span><strong>${rivalReadiness}</strong> :${rivalName}</span>
                </div>
                <div class="rival-progress-track">
                    <div class="rival-progress-fill-user" style="width: ${readinessBars.u}%;"></div>
                    <div class="rival-progress-fill-rival" style="width: ${readinessBars.r}%;"></div>
                </div>
            </div>

            <!-- Theory (DSA) Comparison -->
            <div class="rival-bar-wrapper">
                <div class="rival-bar-labels">
                    <span>${userName}: <strong>${userTheory}</strong></span>
                    <span>DSA Theory</span>
                    <span><strong>${rivalTheory}</strong> :${rivalName}</span>
                </div>
                <div class="rival-progress-track">
                    <div class="rival-progress-fill-user" style="width: ${theoryBars.u}%;"></div>
                    <div class="rival-progress-fill-rival" style="width: ${theoryBars.r}%;"></div>
                </div>
            </div>

            <!-- Practice (GitHub) Comparison -->
            <div class="rival-bar-wrapper">
                <div class="rival-bar-labels">
                    <span>${userName}: <strong>${userPractice}</strong></span>
                    <span>GitHub Practice</span>
                    <span><strong>${rivalPractice}</strong> :${rivalName}</span>
                </div>
                <div class="rival-progress-track">
                    <div class="rival-progress-fill-user" style="width: ${practiceBars.u}%;"></div>
                    <div class="rival-progress-fill-rival" style="width: ${practiceBars.r}%;"></div>
                </div>
            </div>

        </div>
    `;
}

function formatScore(score) {

    const value = Number(score);

    return Number.isFinite(value)
        ? Math.round(value)
        : 0;
}


/* =========================================
   LEETCODE
========================================= */

function renderLeetCode(leetcode) {

    if (!leetcode) {

        $("totalSolved").textContent = "—";
        $("easySolved").textContent = "—";
        $("mediumSolved").textContent = "—";
        $("hardSolved").textContent = "—";

        return;
    }

    $("totalSolved").textContent =
        Number(leetcode.totalSolved || 0);

    $("easySolved").textContent =
        Number(leetcode.easySolved || 0);

    $("mediumSolved").textContent =
        Number(leetcode.mediumSolved || 0);

    $("hardSolved").textContent =
        Number(leetcode.hardSolved || 0);
}


/* =========================================
   GITHUB & REPOSITORIES
========================================= */

function renderGitHub(github, user) {

    const repos = Array.isArray(github?.repositories) ? github.repositories : [];
    const githubUsername = user?.githubUsername || github?.username;

    if (!github) {

        $("totalRepositories").textContent = "—";
        $("totalCommits").textContent = "—";

        renderGitHubRepos([], githubUsername);
        return;
    }

    $("totalRepositories").textContent =
        Number(github.totalRepositories || repos.length || 0);

    $("totalCommits").textContent =
        Number(github.totalCommits || 0);

    renderGitHubRepos(repos, githubUsername);
}

function renderGitHubRepos(repositories, githubUsername) {
    const container = $("githubReposList");
    const toggleBtnText = $("toggleGithubReposBtnText");
    const reposSection = $("githubReposSection");

    if (!container) return;

    const repos = Array.isArray(repositories) ? repositories : [];

    if (toggleBtnText) {
        const isSectionOpen = reposSection && !reposSection.classList.contains("hidden");
        toggleBtnText.textContent = isSectionOpen
            ? `Hide GitHub Repos (${repos.length})`
            : `View GitHub Repos (${repos.length})`;
    }

    if (!repos.length) {
        container.innerHTML = `
            <div class="empty-state" style="padding: 24px; text-align: center; grid-column: 1 / -1;">
                <strong>No GitHub repositories found</strong>
                <p style="margin-top: 6px; font-size: 0.88rem;">
                    Sync your GitHub profile or check your username to view your repositories and contributions.
                </p>
            </div>
        `;
        return;
    }

    container.innerHTML = repos.map((repo) => {
        const repoName = escapeHtml(repo.name || "Untitled Repository");
        const description = escapeHtml(repo.description || "No description provided for this repository.");
        const stars = Number(repo.stars || 0);
        const forks = Number(repo.forks || 0);
        const commits = Number(repo.commits || 0);

        const cleanUsername = githubUsername ? encodeURIComponent(githubUsername) : "";
        const repoUrl = cleanUsername
            ? `https://github.com/${cleanUsername}/${encodeURIComponent(repo.name)}`
            : `https://github.com/search?q=${encodeURIComponent(repo.name)}`;

        // Language badges
        let langBadges = "";
        if (Array.isArray(repo.languages) && repo.languages.length) {
            langBadges = repo.languages.slice(0, 3).map(lang => `<span class="github-repo-lang-tag">${escapeHtml(lang)}</span>`).join("");
        } else if (repo.language) {
            langBadges = `<span class="github-repo-lang-tag">${escapeHtml(repo.language)}</span>`;
        }

        // Topics
        const topicTags = Array.isArray(repo.topics) && repo.topics.length
            ? repo.topics.slice(0, 3).map(t => `<span class="github-repo-stat-chip">#${escapeHtml(t)}</span>`).join("")
            : "";

        let activityText = "Active repository";
        if (repo.lastActivity) {
            try {
                const actDate = new Date(repo.lastActivity);
                if (Number.isFinite(actDate.getTime())) {
                    activityText = `Updated ${actDate.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}`;
                }
            } catch (_) {}
        }

        return `
            <div class="github-repo-card">
                <div class="github-repo-top">
                    <div class="github-repo-name">
                        <span style="color: var(--accent-color);">📦</span>
                        <span>${repoName}</span>
                    </div>
                    <div style="display: flex; gap: 6px; align-items: center;">
                        <span class="github-repo-stat-chip" title="${stars} Stars">⭐ ${stars}</span>
                        <span class="github-repo-stat-chip" title="${forks} Forks">🍴 ${forks}</span>
                    </div>
                </div>

                <div class="github-repo-desc">
                    ${description}
                </div>

                <div class="github-repo-meta-row">
                    ${langBadges}
                    ${topicTags}
                    ${commits > 0 ? `<span class="github-repo-stat-chip" style="color: #10b981; border-color: rgba(16, 185, 129, 0.3); font-weight: 800;">✓ ${commits} commit${commits === 1 ? "" : "s"}</span>` : ""}
                </div>

                <div class="github-repo-footer">
                    <span>${escapeHtml(activityText)}</span>
                    <a
                        href="${escapeHtml(repoUrl)}"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="completed-action-link"
                        title="Open ${repoName} on GitHub"
                    >
                        <span>Open on GitHub ↗</span>
                    </a>
                </div>
            </div>
        `;
    }).join("");
}


/* =========================================
   UNIFIED DEVELOPER ACTIVITY HEATMAP
========================================= */

function renderUnifiedHeatmap(heatmapDays) {
    const container = $("heatmapContainer");
    const tooltip = $("heatmapTooltip");
    if (!container) return;

    if (!Array.isArray(heatmapDays) || !heatmapDays.length) {
        container.innerHTML = `
            <div class="empty-state" style="padding: 16px; text-align: center;">
                <p>No activity matrix data available.</p>
            </div>
        `;
        return;
    }

    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

    // Group into 16 weekly columns (7 days per column)
    const weeks = [];
    for (let i = 0; i < heatmapDays.length; i += 7) {
        weeks.push(heatmapDays.slice(i, i + 7));
    }

    let lastRenderedMonth = null;

    const gridHtml = `
        <div class="heatmap-grid">
            ${weeks.map((week, weekIndex) => {
                let columnMonthLabel = "";
                for (const day of week) {
                    const d = new Date(/^\d{4}-\d{2}-\d{2}$/.test(day.date) ? `${day.date}T00:00:00` : day.date);
                    if (Number.isFinite(d.getTime())) {
                        const m = monthNames[d.getMonth()];
                        if (m !== lastRenderedMonth && (weekIndex === 0 || d.getDate() <= 7)) {
                            columnMonthLabel = m;
                            lastRenderedMonth = m;
                            break;
                        }
                    }
                }

                const cellsHtml = week.map((day) => {
                    const intensity = Math.max(0, Math.min(4, Number(day.intensity || 0)));
                    return `
                        <div
                            class="hm-cell hm-lvl-${intensity}"
                            data-date="${escapeHtml(day.date)}"
                            data-points="${Number(day.totalPoints || 0)}"
                            data-leetcode="${Number(day.leetcodeProblems || 0)}"
                            data-github="${Number(day.githubCommits || 0)}"
                            data-revisions="${Number(day.revisionsCompleted || 0)}"
                            tabindex="0"
                        ></div>
                    `;
                }).join("");

                return `
                    <div class="heatmap-col">
                        <div class="heatmap-month-label">${columnMonthLabel}</div>
                        ${cellsHtml}
                    </div>
                `;
            }).join("")}
        </div>
    `;

    container.innerHTML = gridHtml;

    // Attach interactive hover tooltips
    if (tooltip) {
        const cells = container.querySelectorAll(".hm-cell");
        cells.forEach((cell) => {
            cell.addEventListener("mouseenter", (e) => {
                const dateStr = cell.getAttribute("data-date");
                const pts = Number(cell.getAttribute("data-points") || 0);
                const lc = Number(cell.getAttribute("data-leetcode") || 0);
                const gh = Number(cell.getAttribute("data-github") || 0);
                const rev = Number(cell.getAttribute("data-revisions") || 0);

                let formattedDate = dateStr;
                try {
                    const d = new Date(/^\d{4}-\d{2}-\d{2}$/.test(dateStr) ? `${dateStr}T00:00:00` : dateStr);
                    formattedDate = d.toLocaleDateString(undefined, {
                        weekday: "short",
                        year: "numeric",
                        month: "short",
                        day: "numeric"
                    });

                } catch (_) {}

                tooltip.innerHTML = `
                    <div style="font-weight: 700; color: #f8fafc; margin-bottom: 3px;">${escapeHtml(formattedDate)}</div>
                    <div style="color: #6366f1; font-weight: 800; font-size: 0.82rem; margin-bottom: 4px;">
                        ⚡ Total Activity: ${pts} pt${pts === 1 ? "" : "s"}
                    </div>
                    <div style="font-size: 0.74rem; opacity: 0.85; line-height: 1.4;">
                        • LeetCode: <strong>${lc}</strong> solved<br/>
                        • GitHub: <strong>${gh}</strong> commit${gh === 1 ? "" : "s"}<br/>
                        • Revisions: <strong>${rev}</strong> completed
                    </div>
                `;

                tooltip.classList.remove("hidden");
                positionTooltip(e, tooltip);
            });

            cell.addEventListener("mousemove", (e) => {
                positionTooltip(e, tooltip);
            });

            cell.addEventListener("mouseleave", () => {
                tooltip.classList.add("hidden");
            });
        });
    }
}

function positionTooltip(event, tooltip) {
    const offset = 12;
    let left = event.clientX + offset;
    let top = event.clientY + offset;

    const tooltipRect = tooltip.getBoundingClientRect();
    if (left + tooltipRect.width > window.innerWidth - 10) {
        left = event.clientX - tooltipRect.width - offset;
    }
    if (top + tooltipRect.height > window.innerHeight - 10) {
        top = event.clientY - tooltipRect.height - offset;
    }

    tooltip.style.left = `${Math.max(10, left)}px`;
    tooltip.style.top = `${Math.max(10, top)}px`;
}


/* =========================================
   REVISION QUEUE
========================================= */

function renderRevisions(revisions) {

    const list = $("revisionList");

    list.innerHTML = "";

    const pending =
        Number(revisions?.totalPending || 0);

    const critical =
        Number(revisions?.critical || 0);

    const completed =
        Number(revisions?.completed || 0);

    $("pendingRevisions").textContent =
        pending;

    $("criticalRevisions").textContent =
        critical;

    const completedCountEl = $("completedRevisionsCount");
    if (completedCountEl) {
        completedCountEl.textContent = completed;
    }

    const pendingBtnText = $("togglePendingBtnText");
    const pendingSection = $("revisionRecommendationsSection");
    if (pendingBtnText) {
        const isOpen = pendingSection && !pendingSection.classList.contains("hidden");
        pendingBtnText.textContent = isOpen
            ? `Hide Revision Recommendations (${pending})`
            : `View Revision Recommendations (${pending})`;
    }

    // Render Completed Revisions Section
    renderCompletedRevisions(revisions?.completedItems || []);

    const items =
        Array.isArray(revisions?.items)
            ? revisions.items
            : [];

    if (!items.length) {

        list.innerHTML = `
            <div class="empty-state">
                <strong>Revision queue is clear</strong>
                <p>
                    You currently have no pending
                    revision recommendations.
                </p>
            </div>
        `;

        return;
    }

    items.forEach((revision) => {

        const card =
            document.createElement("article");

        card.className = "revision-card";

        const priorityClass =
            getPriorityClass(
                revision.priorityLevel
            );

        card.innerHTML = `
            <div class="revision-card-header">

                <h3>
                    ${escapeHtml(revision.concept)}
                </h3>

                <span class="
                    priority-badge
                    ${priorityClass}
                ">
                    ${escapeHtml(revision.priorityLevel)}
                </span>

            </div>

            <p>
                Priority score:
                <strong>
                    ${Number(revision.priorityScore || 0).toFixed(1)}
                </strong>
            </p>

            <p>
                ${escapeHtml(revision.reason || "")}
            </p>

            <div class="revision-quick-action">
                <span>💡 Click to view logic guide & practice links</span>
                <span>➔</span>
            </div>
        `;

        card.addEventListener("click", () => {

            openRevisionModal(revision);

        });

        list.appendChild(card);

    });
}

function renderCompletedRevisions(completedItems) {
    const container = $("completedRevisionsList");
    const toggleBtnText = $("toggleCompletedBtnText");
    const completedSection = $("completedRevisionsSection");

    if (!container) return;

    const items = Array.isArray(completedItems) ? completedItems : [];

    if (toggleBtnText) {
        const isSectionOpen = completedSection && !completedSection.classList.contains("hidden");
        toggleBtnText.textContent = isSectionOpen
            ? `Hide Completed Revisions (${items.length})`
            : `View Completed Revisions (${items.length})`;
    }

    if (!items.length) {
        container.innerHTML = `
            <div class="empty-state" style="padding: 24px; text-align: center;">
                <strong>No revisions completed yet</strong>
                <p style="margin-top: 6px; font-size: 0.88rem;">
                    When you finish reviewing queued topics, click "Mark Revision Complete" to build your daily revision history!
                </p>
            </div>
        `;
        return;
    }

    // Group completed items by day (YYYY-MM-DD)
    const groups = {};
    items.forEach((item) => {
        const dateVal = item.completedAt || item.updatedAt || item.createdAt;
        const dateObj = dateVal ? new Date(dateVal) : new Date();
        const dayKey = dateObj.toLocaleDateString("en-CA"); // Stable YYYY-MM-DD

        if (!groups[dayKey]) {
            groups[dayKey] = {
                dateObj,
                items: []
            };
        }
        groups[dayKey].items.push(item);
    });

    // Sort day groups in reverse chronological order (newest first)
    const sortedDayKeys = Object.keys(groups).sort((a, b) => new Date(`${b}T00:00:00`) - new Date(`${a}T00:00:00`));

    container.innerHTML = sortedDayKeys.map((dayKey) => {
        const group = groups[dayKey];
        const headingText = formatCompletedDateHeading(group.dateObj);

        const cardsHtml = group.items.map((item) => {
            const resources = getConceptResources(item.concept);
            const timeText = formatCompletedTime(item.completedAt || item.updatedAt);

            const logicLink = resources?.logicUrl
                ? `<a href="${escapeHtml(resources.logicUrl)}" target="_blank" rel="noopener noreferrer" class="completed-action-link">📖 Logic Guide ↗</a>`
                : "";
            const practiceLink = resources?.practiceUrl
                ? `<a href="${escapeHtml(resources.practiceUrl)}" target="_blank" rel="noopener noreferrer" class="completed-action-link">⚡ Practice ↗</a>`
                : "";

            const stageTag = `<span class="spaced-stage-tag">🌟 ${escapeHtml(item.repetitionStage || "Stage 1")} (${item.intervalDays || 1}d)</span>`;
            const countdownClass = item.countdown?.statusClass || item.countdownClass || "countdown-upcoming";
            const countdownText = item.countdown?.text || item.countdownText || "⏳ Scheduled";
            const countdownPill = `<span class="countdown-pill ${escapeHtml(countdownClass)}">${escapeHtml(countdownText)}</span>`;

            return `
                <div class="completed-revision-card">
                    <div class="completed-card-top">
                        <div class="completed-concept-title">
                            <span style="color: #10b981; font-weight: 900;">✓</span>
                            <span>${escapeHtml(item.concept)}</span>
                        </div>
                        <span class="completed-time-tag">${timeText}</span>
                    </div>

                    <div class="spaced-meta-row">
                        ${stageTag}
                        ${countdownPill}
                    </div>

                    <div class="completed-card-meta">
                        <span>Status: <strong style="color: #10b981;">Revised & Memory Strengthened</strong></span>
                        <div style="margin-top: 4px; opacity: 0.85;">${escapeHtml(item.reason || "Concept revised")}</div>
                    </div>

                    <div class="completed-card-actions">
                        ${logicLink}
                        ${practiceLink}
                        <button
                            type="button"
                            class="completed-reopen-btn"
                            data-revision-id="${escapeHtml(item._id)}"
                            title="Move this topic back into the Revision Queue"
                        >
                            ↺ Re-Revise
                        </button>
                    </div>
                </div>
            `;
        }).join("");

        return `
            <div class="completed-day-group">
                <div class="completed-day-heading">
                    <span>${escapeHtml(headingText)}</span>
                    <span style="font-size: 0.75rem; opacity: 0.7; font-weight: 600;">(${group.items.length} completed)</span>
                </div>
                <div class="completed-cards-row">
                    ${cardsHtml}
                </div>
            </div>
        `;
    }).join("");

    // Attach Re-Revise action listeners
    container.querySelectorAll(".completed-reopen-btn").forEach((btn) => {
        btn.addEventListener("click", async (e) => {
            e.stopPropagation();
            const revisionId = btn.getAttribute("data-revision-id");
            if (revisionId) {
                await handleReopenRevision(revisionId, btn);
            }
        });
    });
}

function formatCompletedDateHeading(dateObj) {
    if (!dateObj) return "Recent History";
    const date = new Date(dateObj);
    if (!Number.isFinite(date.getTime())) return "Recent History";

    const today = new Date();
    const isToday = date.toDateString() === today.toDateString();

    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const isYesterday = date.toDateString() === yesterday.toDateString();

    const formattedDate = date.toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric"
    });

    if (isToday) return `Today — ${formattedDate}`;
    if (isYesterday) return `Yesterday — ${formattedDate}`;
    return `${formattedDate}`;
}

function formatCompletedTime(dateStr) {
    if (!dateStr) return "Completed";
    const date = new Date(dateStr);
    if (!Number.isFinite(date.getTime())) return "Completed";
    return date.toLocaleTimeString(undefined, {
        hour: "numeric",
        minute: "2-digit"
    });
}


function getPriorityClass(level) {

    switch (String(level || "").toLowerCase()) {

        case "critical":
            return "priority-critical";

        case "high":
            return "priority-high";

        case "medium":
            return "priority-medium";

        default:
            return "priority-low";
    }
}


/* =========================================
   REVISION TOPIC RESOURCES MAP
========================================= */

const CONCEPT_RESOURCES = {
    "Arrays": {
        logicUrl: "https://www.geeksforgeeks.org/array-data-structure-guide/",
        logicTitle: "Array Logic & Fundamentals Guide",
        practiceUrl: "https://leetcode.com/tag/array/",
        visualUrl: "https://visualgo.net/en/array"
    },
    "Strings": {
        logicUrl: "https://www.geeksforgeeks.org/string-data-structure/",
        logicTitle: "String Manipulation & Patterns",
        practiceUrl: "https://leetcode.com/tag/string/",
        visualUrl: "https://visualgo.net/en/suffixarray"
    },
    "Hash Tables": {
        logicUrl: "https://www.geeksforgeeks.org/hash-table-data-structure/",
        logicTitle: "Hashing & Key-Value Lookup Logic",
        practiceUrl: "https://leetcode.com/tag/hash-table/",
        visualUrl: "https://visualgo.net/en/hashtable"
    },
    "Linked Lists": {
        logicUrl: "https://www.geeksforgeeks.org/data-structures/linked-list/",
        logicTitle: "Pointers & Node Traversal Logic",
        practiceUrl: "https://leetcode.com/tag/linked-list/",
        visualUrl: "https://visualgo.net/en/list"
    },
    "Stacks": {
        logicUrl: "https://www.geeksforgeeks.org/stack-data-structure/",
        logicTitle: "LIFO Operations & Call Stacks",
        practiceUrl: "https://leetcode.com/tag/stack/",
        visualUrl: "https://visualgo.net/en/list"
    },
    "Queues": {
        logicUrl: "https://www.geeksforgeeks.org/queue-data-structure/",
        logicTitle: "FIFO & Task Buffer Mechanics",
        practiceUrl: "https://leetcode.com/tag/queue/",
        visualUrl: "https://visualgo.net/en/list"
    },
    "Trees": {
        logicUrl: "https://www.geeksforgeeks.org/tree-data-structure/",
        logicTitle: "Hierarchical Traversal & ASTs",
        practiceUrl: "https://leetcode.com/tag/tree/",
        visualUrl: "https://visualgo.net/en/bst"
    },
    "Binary Search Trees": {
        logicUrl: "https://www.geeksforgeeks.org/binary-search-tree-data-structure/",
        logicTitle: "BST Invariant & Ordered Search",
        practiceUrl: "https://leetcode.com/tag/binary-search-tree/",
        visualUrl: "https://visualgo.net/en/bst"
    },
    "Heaps": {
        logicUrl: "https://www.geeksforgeeks.org/heap-data-structure/",
        logicTitle: "Priority Queues & Binary Heap Logic",
        practiceUrl: "https://leetcode.com/tag/heap-priority-queue/",
        visualUrl: "https://visualgo.net/en/heap"
    },
    "Graphs": {
        logicUrl: "https://www.geeksforgeeks.org/graph-data-structure-and-algorithms/",
        logicTitle: "Vertices, Edges & Graph Modeling",
        practiceUrl: "https://leetcode.com/tag/graph/",
        visualUrl: "https://visualgo.net/en/graphds"
    },
    "BFS": {
        logicUrl: "https://www.geeksforgeeks.org/breadth-first-search-or-bfs-for-a-graph/",
        logicTitle: "Level-Order & Shortest Path Logic",
        practiceUrl: "https://leetcode.com/tag/breadth-first-search/",
        visualUrl: "https://visualgo.net/en/bfsdfs"
    },
    "DFS": {
        logicUrl: "https://www.geeksforgeeks.org/depth-first-search-or-dfs-for-a-graph/",
        logicTitle: "Depth Traversal & Backtracking Paths",
        practiceUrl: "https://leetcode.com/tag/depth-first-search/",
        visualUrl: "https://visualgo.net/en/bfsdfs"
    },
    "Shortest Path": {
        logicUrl: "https://www.geeksforgeeks.org/dijkstras-shortest-path-algorithm-greedy-algo-7/",
        logicTitle: "Dijkstra & Weighted Pathfinding",
        practiceUrl: "https://leetcode.com/tag/shortest-path/",
        visualUrl: "https://visualgo.net/en/sssp"
    },
    "Topological Sort": {
        logicUrl: "https://www.geeksforgeeks.org/topological-sorting/",
        logicTitle: "DAG Task Ordering & Dependency Logic",
        practiceUrl: "https://leetcode.com/tag/topological-sort/",
        visualUrl: "https://visualgo.net/en/dag"
    },
    "Recursion": {
        logicUrl: "https://www.geeksforgeeks.org/introduction-to-recursion-data-structure-and-algorithm-tutorials/",
        logicTitle: "Base Cases & Call-Stack Unwinding",
        practiceUrl: "https://leetcode.com/tag/recursion/",
        visualUrl: "https://visualgo.net/en/recursion"
    },
    "Backtracking": {
        logicUrl: "https://www.geeksforgeeks.org/backtracking-algorithms/",
        logicTitle: "Decision Trees & Pruning Search State",
        practiceUrl: "https://leetcode.com/tag/backtracking/",
        visualUrl: "https://visualgo.net/en/recursion"
    },
    "Sorting": {
        logicUrl: "https://www.geeksforgeeks.org/sorting-algorithms/",
        logicTitle: "Divide & Conquer, Quick & Merge Sort",
        practiceUrl: "https://leetcode.com/tag/sorting/",
        visualUrl: "https://visualgo.net/en/sorting"
    },
    "Binary Search": {
        logicUrl: "https://www.geeksforgeeks.org/binary-search/",
        logicTitle: "Divide-and-Conquer Search Boundary Logic",
        practiceUrl: "https://leetcode.com/tag/binary-search/",
        visualUrl: "https://visualgo.net/en/bst"
    },
    "Dynamic Programming": {
        logicUrl: "https://www.geeksforgeeks.org/dynamic-programming/",
        logicTitle: "Memoization, Tabulation & Substructure",
        practiceUrl: "https://leetcode.com/tag/dynamic-programming/",
        visualUrl: "https://visualgo.net/en/recursion"
    },
    "Greedy": {
        logicUrl: "https://www.geeksforgeeks.org/greedy-algorithms/",
        logicTitle: "Locally Optimal Choice Strategy",
        practiceUrl: "https://leetcode.com/tag/greedy/",
        visualUrl: "https://visualgo.net/en/mst"
    },
    "Sliding Window": {
        logicUrl: "https://www.geeksforgeeks.org/window-sliding-technique/",
        logicTitle: "Dynamic Window Boundary Logic",
        practiceUrl: "https://leetcode.com/tag/sliding-window/",
        visualUrl: "https://visualgo.net/en/array"
    },
    "Two Pointers": {
        logicUrl: "https://www.geeksforgeeks.org/two-pointers-technique/",
        logicTitle: "Converging & Fast-Slow Pointer Logic",
        practiceUrl: "https://leetcode.com/tag/two-pointers/",
        visualUrl: "https://visualgo.net/en/array"
    },
    "Tries": {
        logicUrl: "https://www.geeksforgeeks.org/trie-insert-and-search/",
        logicTitle: "Prefix Tree Dictionary Mechanics",
        practiceUrl: "https://leetcode.com/tag/trie/",
        visualUrl: "https://visualgo.net/en/trie"
    },
    "Union Find": {
        logicUrl: "https://www.geeksforgeeks.org/disjoint-set-data-structures/",
        logicTitle: "Disjoint Set Union & Path Compression",
        practiceUrl: "https://leetcode.com/tag/union-find/",
        visualUrl: "https://visualgo.net/en/ufds"
    }
};

function getConceptResources(conceptName) {
    if (!conceptName) return null;
    const key = Object.keys(CONCEPT_RESOURCES).find(k => k.toLowerCase() === String(conceptName).toLowerCase().trim());
    if (key && CONCEPT_RESOURCES[key]) {
        return {
            concept: key,
            ...CONCEPT_RESOURCES[key]
        };
    }
    const clean = encodeURIComponent(String(conceptName).trim());
    return {
        concept: conceptName,
        logicUrl: `https://www.google.com/search?q=${clean}+DSA+explanation+logic+tutorial`,
        logicTitle: `${conceptName} Logic & Tutorial Guide`,
        practiceUrl: `https://leetcode.com/problemset/all/?search=${clean}`,
        visualUrl: "https://visualgo.net"
    };
}


/* =========================================
   REVISION MODAL & ACTIONS
========================================= */

function openRevisionModal(revision) {

    selectedRevision = revision;

    $("modalConcept").textContent =
        revision.concept;

    $("modalReason").textContent =
        revision.reason || "Review this concept.";

    $("modalAction").textContent =
        revision.recommendedAction ||
        "Review the concept and solve a practice problem.";

    // Reset confirmation prompt state
    const completeBtn = $("completeRevisionButton");
    const confirmPrompt = $("modalConfirmPrompt");
    if (completeBtn) {
        completeBtn.style.display = "block";
        completeBtn.disabled = false;
        completeBtn.textContent = "✓ Mark Revision Complete";
    }
    if (confirmPrompt) {
        confirmPrompt.classList.add("hidden");
    }

    // Render topic educational links
    const resources = getConceptResources(revision.concept);
    const linksContainer = $("modalResourceLinks");

    if (linksContainer && resources) {
        linksContainer.innerHTML = `
            <a href="${escapeHtml(resources.logicUrl)}" target="_blank" rel="noopener noreferrer" class="resource-link-card" title="Read Logic & Concept Guide">
                <div class="resource-left">
                    <span class="resource-tag">📖 Logic</span>
                    <span>${escapeHtml(resources.logicTitle)}</span>
                </div>
                <span class="resource-arrow">↗ Open Guide</span>
            </a>

            <a href="${escapeHtml(resources.practiceUrl)}" target="_blank" rel="noopener noreferrer" class="resource-link-card" title="Solve Practice Problems on LeetCode">
                <div class="resource-left">
                    <span class="resource-tag" style="background: rgba(245, 158, 11, 0.15); color: #f59e0b; border-color: #f59e0b;">⚡ Practice</span>
                    <span>Solve ${escapeHtml(revision.concept)} on LeetCode</span>
                </div>
                <span class="resource-arrow">↗ Open Problems</span>
            </a>

            <a href="${escapeHtml(resources.visualUrl)}" target="_blank" rel="noopener noreferrer" class="resource-link-card" title="Interactive Step-by-Step Visualization">
                <div class="resource-left">
                    <span class="resource-tag" style="background: rgba(16, 185, 129, 0.15); color: #10b981; border-color: #10b981;">🎬 Visual</span>
                    <span>Interactive ${escapeHtml(revision.concept)} Visualizer</span>
                </div>
                <span class="resource-arrow">↗ Launch Visualgo</span>
            </a>
        `;
    }

    show($("revisionModal"));
}


function closeRevisionModal() {

    selectedRevision = null;

    const completeBtn = $("completeRevisionButton");
    const confirmPrompt = $("modalConfirmPrompt");
    if (completeBtn) completeBtn.style.display = "block";
    if (confirmPrompt) confirmPrompt.classList.add("hidden");

    hide($("revisionModal"));
}


async function handleCompleteRevision() {

    if (!selectedRevision) return;

    const proceedBtn = $("proceedCompleteBtn");
    if (proceedBtn) {
        proceedBtn.disabled = true;
        proceedBtn.textContent = "Completing...";
    }

    try {

        await completeRevision(
            selectedRevision._id
        );

        closeRevisionModal();

        await loadDashboard();

    } catch (error) {

        console.error(
            "Revision completion error:",
            error
        );

        alert(
            error.message ||
            "Unable to complete revision."
        );

    } finally {
        if (proceedBtn) {
            proceedBtn.disabled = false;
            proceedBtn.textContent = "Yes, Mark Complete";
        }
    }
}

async function handleReopenRevision(revisionId, btn) {
    if (!revisionId) return;

    if (btn) {
        btn.disabled = true;
        btn.textContent = "Moving...";
    }

    try {
        await reopenRevision(revisionId);
        await loadDashboard();
    } catch (error) {
        console.error("Reopen revision error:", error);
        alert(error.message || "Unable to reopen revision.");
        if (btn) {
            btn.disabled = false;
            btn.textContent = "↺ Re-Revise";
        }
    }
}


/* =========================================
   SKILLS TABLE
========================================= */

function renderSkills(skillData) {

    const tbody =
        $("skillsTableBody");

    tbody.innerHTML = "";

    const skills =
        Array.isArray(skillData?.items)
            ? skillData.items
            : [];

    if (!skills.length) {

        tbody.innerHTML = `
            <tr>
                <td colspan="6">
                    No skill data available.
                </td>
            </tr>
        `;

        return;
    }

    skills.forEach((skill) => {

        const row =
            document.createElement("tr");

        const statusClass =
            getSkillStatusClass(
                skill.status
            );

        row.innerHTML = `
            <td>
                ${escapeHtml(skill.concept)}
            </td>

            <td class="skill-score">
                ${formatScore(skill.theoryScore)}
            </td>

            <td class="skill-score">
                ${formatScore(skill.practiceScore)}
            </td>

            <td class="skill-score">
                ${formatScore(skill.practiceGap)}
            </td>

            <td class="skill-score">
                ${formatScore(skill.retention)}
            </td>

            <td class="
                skill-status
                ${statusClass}
            ">
                ${escapeHtml(skill.status || "Developing")}
            </td>
        `;

        tbody.appendChild(row);

    });
}


function getSkillStatusClass(status) {

    const normalized =
        String(status || "")
            .toLowerCase();

    if (normalized.includes("theory")) {
        return "status-theory-strong";
    }

    if (normalized.includes("practice ahead")) {
        return "status-practice-ahead";
    }

    if (normalized.includes("balanced")) {
        return "status-balanced";
    }

    if (normalized.includes("revision")) {
        return "status-needs-revision";
    }

    return "status-developing";
}


/* =========================================
   EVENT LISTENERS
========================================= */

function setupEventListeners() {

    $("refreshButton")
        .addEventListener(
            "click",
            handleRefresh
        );

    $("retryButton")
        .addEventListener(
            "click",
            loadDashboard
        );

    $("closeRevisionModal")
        .addEventListener(
            "click",
            closeRevisionModal
        );

    $("completeRevisionButton")
        .addEventListener(
            "click",
            () => {
                const completeBtn = $("completeRevisionButton");
                const confirmPrompt = $("modalConfirmPrompt");
                if (completeBtn) completeBtn.style.display = "none";
                if (confirmPrompt) confirmPrompt.classList.remove("hidden");
            }
        );

    const cancelCompleteBtn = $("cancelCompleteBtn");
    if (cancelCompleteBtn) {
        cancelCompleteBtn.addEventListener("click", () => {
            const completeBtn = $("completeRevisionButton");
            const confirmPrompt = $("modalConfirmPrompt");
            if (confirmPrompt) confirmPrompt.classList.add("hidden");
            if (completeBtn) completeBtn.style.display = "block";
        });
    }

    const proceedCompleteBtn = $("proceedCompleteBtn");
    if (proceedCompleteBtn) {
        proceedCompleteBtn.addEventListener("click", handleCompleteRevision);
    }

    $("revisionModal")
        .addEventListener(
            "click",
            (event) => {

                if (
                    event.target ===
                    $("revisionModal")
                ) {
                    closeRevisionModal();
                }

            }
        );

    $("generateReportButton")
        .addEventListener(
            "click",
            () => {

                window.location.href =
                    `/api/reports/${encodeURIComponent(USER_ID)}/pdf`;

            }
        );

    // Pending Recommendations Toggle
    const togglePendingBtn = $("togglePendingRevisionsBtn");
    const pendingSection = $("revisionRecommendationsSection");
    if (togglePendingBtn && pendingSection) {
        togglePendingBtn.addEventListener("click", () => {
            const isHidden = pendingSection.classList.contains("hidden");
            if (isHidden) {
                pendingSection.classList.remove("hidden");
                togglePendingBtn.classList.add("active");
                const count = dashboardData?.revisions?.totalPending ?? dashboardData?.data?.revisions?.totalPending ?? dashboardData?.revisions?.items?.length ?? 0;
                $("togglePendingBtnText").textContent = `Hide Revision Recommendations (${count})`;
            } else {
                pendingSection.classList.add("hidden");
                togglePendingBtn.classList.remove("active");
                const count = dashboardData?.revisions?.totalPending ?? dashboardData?.data?.revisions?.totalPending ?? dashboardData?.revisions?.items?.length ?? 0;
                $("togglePendingBtnText").textContent = `View Revision Recommendations (${count})`;
            }
        });
    }

    // Completed Revisions Toggle
    const toggleCompletedBtn = $("toggleCompletedRevisionsBtn");
    const completedSection = $("completedRevisionsSection");
    if (toggleCompletedBtn && completedSection) {
        toggleCompletedBtn.addEventListener("click", () => {
            const isHidden = completedSection.classList.contains("hidden");
            if (isHidden) {
                completedSection.classList.remove("hidden");
                toggleCompletedBtn.classList.add("active");
                const count = dashboardData?.revisions?.completedItems?.length ?? dashboardData?.data?.revisions?.completedItems?.length ?? 0;
                $("toggleCompletedBtnText").textContent = `Hide Completed Revisions (${count})`;
            } else {
                completedSection.classList.add("hidden");
                toggleCompletedBtn.classList.remove("active");
                const count = dashboardData?.revisions?.completedItems?.length ?? dashboardData?.data?.revisions?.completedItems?.length ?? 0;
                $("toggleCompletedBtnText").textContent = `View Completed Revisions (${count})`;
            }
        });
    }

    // GitHub Repos Toggle
    const toggleGithubBtn = $("toggleGithubReposBtn");
    const githubReposSection = $("githubReposSection");
    if (toggleGithubBtn && githubReposSection) {
        toggleGithubBtn.addEventListener("click", () => {
            const isHidden = githubReposSection.classList.contains("hidden");
            if (isHidden) {
                githubReposSection.classList.remove("hidden");
                toggleGithubBtn.classList.add("active");
                const repos = dashboardData?.github?.repositories ?? dashboardData?.data?.github?.repositories ?? [];
                $("toggleGithubReposBtnText").textContent = `Hide GitHub Repos (${repos.length})`;
            } else {
                githubReposSection.classList.add("hidden");
                toggleGithubBtn.classList.remove("active");
                const repos = dashboardData?.github?.repositories ?? dashboardData?.data?.github?.repositories ?? [];
                $("toggleGithubReposBtnText").textContent = `View GitHub Repos (${repos.length})`;
            }
        });
    }

    // Rival Modal Event Listeners
    const openRivalBtn = $("openRivalModalBtn");
    if (openRivalBtn) {
        openRivalBtn.addEventListener("click", (e) => {
            e.preventDefault();
            openRivalModal();
        });
    }

    const rivalCardEl = $("rivalCard");
    if (rivalCardEl) {
        rivalCardEl.addEventListener("click", (e) => {
            const reloadBtn = e.target.closest("[data-action='reload-dashboard']");
            if (reloadBtn) {
                e.preventDefault();
                loadDashboard();
                return;
            }
            const btn = e.target.closest("#cardSetRivalBtn, .change-rival-btn, [data-action='open-rival-modal']");
            if (btn) {
                e.preventDefault();
                openRivalModal();
            }
        });
    }

    const closeRivalBtn = $("closeRivalModal");
    if (closeRivalBtn) {
        closeRivalBtn.addEventListener("click", closeRivalModal);
    }

    const rivalModal = $("rivalModal");
    if (rivalModal) {
        rivalModal.addEventListener("click", (event) => {
            if (event.target === rivalModal) {
                closeRivalModal();
            }
        });
    }

    const rivalForm = $("rivalForm");
    if (rivalForm) {
        rivalForm.addEventListener("submit", handleSaveRival);
    }

    const clearRivalBtn = $("clearRivalBtn");
    if (clearRivalBtn) {
        clearRivalBtn.addEventListener("click", handleClearRival);
    }

    // Rank-Up Modal Event Listeners
    const closeRankUpBtn = $("closeRankUpModal");
    if (closeRankUpBtn) {
        closeRankUpBtn.addEventListener("click", closeRankUpModal);
    }

    const dismissRankUpBtn = $("dismissRankUpBtn");
    if (dismissRankUpBtn) {
        dismissRankUpBtn.addEventListener("click", closeRankUpModal);
    }

    const rankUpModal = $("rankUpModal");
    if (rankUpModal) {
        rankUpModal.addEventListener("click", (event) => {
            if (event.target === rankUpModal) {
                closeRankUpModal();
            }
        });
    }

    // VIP Theme Modal Event Listeners
    // Edit Accounts Modal Event Listeners
    const editAccountsBtn = $("editAccountsBtn");
    if (editAccountsBtn) {
        editAccountsBtn.addEventListener("click", openEditAccountsModal);
    }

    const closeEditAccountsBtn = $("closeEditAccountsModal");
    if (closeEditAccountsBtn) {
        closeEditAccountsBtn.addEventListener("click", closeEditAccountsModal);
    }

    const cancelEditAccountsBtn = $("cancelEditAccountsBtn");
    if (cancelEditAccountsBtn) {
        cancelEditAccountsBtn.addEventListener("click", closeEditAccountsModal);
    }

    const editAccountsModal = $("editAccountsModal");
    if (editAccountsModal) {
        editAccountsModal.addEventListener("click", (event) => {
            if (event.target === editAccountsModal) {
                closeEditAccountsModal();
            }
        });
    }

    const editAccountsForm = $("editAccountsForm");
    if (editAccountsForm) {
        editAccountsForm.addEventListener("submit", handleSaveAccounts);
    }

    const closeVipBtn = $("closeVipThemeModal");
    if (closeVipBtn) {
        closeVipBtn.addEventListener("click", closeVipThemeModal);
    }

    const dismissVipBtn = $("dismissVipThemeModal");
    if (dismissVipBtn) {
        dismissVipBtn.addEventListener("click", closeVipThemeModal);
    }

    const vipThemeModal = $("vipThemeModal");
    if (vipThemeModal) {
        vipThemeModal.addEventListener("click", (event) => {
            if (event.target === vipThemeModal) {
                closeVipThemeModal();
            }
        });
    }
}


/* =========================================
   RIVAL MODAL ACTIONS
========================================= */

function openRivalModal() {
    const rivalModal = $("rivalModal");
    const rivalInput = $("rivalInput");
    if (rivalModal) {
        const currentRival = dashboardData?.user?.rivalUsername ?? dashboardData?.data?.user?.rivalUsername ?? "";
        if (rivalInput) {
            rivalInput.value = currentRival;
            setTimeout(() => {
                try { rivalInput.focus(); } catch (_) {}
            }, 60);
        }
        show(rivalModal);
    }
}
window.openRivalModal = openRivalModal;

function closeRivalModal() {
    const rivalModal = $("rivalModal");
    if (rivalModal) {
        hide(rivalModal);
    }
}
window.closeRivalModal = closeRivalModal;

async function handleSaveRival(event) {
    event.preventDefault();
    const rivalInput = $("rivalInput");
    const saveBtn = $("saveRivalBtn");
    const rivalUsername = rivalInput?.value.trim();

    if (!rivalUsername) return;

    saveBtn.disabled = true;
    saveBtn.textContent = "Saving...";

    try {
        const response = await fetch(`/api/users/${encodeURIComponent(USER_ID)}/rival`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ rivalUsername })
        });

        const result = await response.json();
        if (!response.ok || !result.success) {
            throw new Error(result.error?.message || "Failed to set rival.");
        }

        closeRivalModal();
        await loadDashboard();
    } catch (err) {
        console.error("Save rival error:", err);
        alert(err.message || "Failed to save rival.");
    } finally {
        saveBtn.disabled = false;
        saveBtn.textContent = "Save Rival";
    }
}

async function handleClearRival() {
    if (!confirm("Are you sure you want to remove your current rival?")) return;

    try {
        const response = await fetch(`/api/users/${encodeURIComponent(USER_ID)}/rival`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ rivalUsername: "" })
        });

        const result = await response.json();
        if (!response.ok || !result.success) {
            throw new Error(result.error?.message || "Failed to remove rival.");
        }

        if ($("rivalInput")) $("rivalInput").value = "";
        closeRivalModal();
        await loadDashboard();
    } catch (err) {
        console.error("Clear rival error:", err);
        alert(err.message || "Failed to remove rival.");
    }
}


/* =========================================
   RANK-UP REWARD MODAL ACTIONS
========================================= */

const MODAL_RANK_SHAPES = {
    'Novice': '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"></circle></svg>',
    'Bronze': '<svg viewBox="0 0 24 24"><path d="M12 2L22 20H2L12 2Z"></path></svg>',
    'Silver': '<svg viewBox="0 0 24 24"><path d="M21 16V8L14.928 2H9.072L3 8V16L9.072 22H14.928L21 16Z"></path></svg>',
    'Gold': '<svg viewBox="0 0 24 24"><path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z"></path></svg>',
    'Diamond': '<svg class="diamond-shape" viewBox="0 0 24 24"><path d="M12 2L22 12L12 22L2 12L12 2Z"></path></svg>'
};

function triggerRankUpRewardModal(notification, user) {
    const modal = $("rankUpModal");
    const card = $("rankUpCard");
    const tierNameEl = $("rankUpTierName");
    const iconContainer = $("rankUpIconContainer");
    const themeDesc = $("rankUpThemeText");
    const equipBtn = $("equipRankThemeBtn");

    if (!modal || !card) return;

    const tier = notification.newTier || "Novice";
    const theme = notification.unlockedTheme;

    // Reset old tier styling classes
    card.classList.remove("tier-modal-diamond", "tier-modal-gold", "tier-modal-silver", "tier-modal-bronze", "tier-modal-novice");

    // Add new tier class for specific radiant glow and animations
    const tierLower = tier.toLowerCase();
    card.classList.add(`tier-modal-${tierLower}`);

    if (tierNameEl) {
        tierNameEl.textContent = tier.toUpperCase();
    }

    if (iconContainer) {
        iconContainer.innerHTML = MODAL_RANK_SHAPES[tier] || MODAL_RANK_SHAPES['Novice'];
    }

    if (themeDesc) {
        if (theme) {
            const formattedThemeName = theme.replace("theme-", "").toUpperCase();
            themeDesc.innerHTML = `Your developer readiness score advanced to <strong>${escapeHtml(tier)} Tier</strong>! You've unlocked the <strong>${escapeHtml(formattedThemeName)}</strong> theme palette.<br><span style="display:block; margin-top: 6px; font-size: 0.88rem; opacity: 0.8;">Would you like to equip this new theme now or keep your current workspace theme?</span>`;
        } else {
            themeDesc.textContent = `Your developer readiness score advanced to ${tier} Tier! Keep solving problems and building repositories to unlock higher ranks and themes.`;
        }
    }

    if (equipBtn) {
        if (theme) {
            equipBtn.style.display = "inline-flex";
            equipBtn.onclick = async () => {
                equipBtn.disabled = true;
                equipBtn.textContent = "Equipping...";

                const previousTheme = document.body.className;
                const previousStoredTheme = localStorage.getItem("rewise_active_theme");
                document.body.className = theme;
                localStorage.setItem("rewise_active_theme", theme);

                const themeSelect = $("themeSwitcher");
                if (themeSelect) {
                    themeSelect.value = theme;
                }

                // Redraw all charts with new theme colors and lines
                if (typeof renderCharts === "function" && dashboardData) {
                    renderCharts(dashboardData);
                }

                try {
                    const activeThemeToSave = typeof theme === "string" ? theme : theme.id;
                    const response = await fetch(`/api/users/${encodeURIComponent(USER_ID)}/theme`, {
                        method: "PUT",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ activeTheme: activeThemeToSave })
                    });
                    const result = await response.json();
                    if (!response.ok || !result.success) {
                        throw new Error(result.error?.message || "Failed to save theme.");
                    }




                } catch (err) {
                    console.error("Failed to save unlocked theme:", err);
                    document.body.className = previousTheme;
                    if (previousStoredTheme) {
                        localStorage.setItem("rewise_active_theme", previousStoredTheme);
                    }
                    if (typeof renderCharts === "function" && dashboardData) {
                        renderCharts(dashboardData);
                    }
                    alert(err.message || "Failed to equip theme.");
                } finally {
                    equipBtn.disabled = false;
                    equipBtn.textContent = "✨ Equip New Theme";
                    closeRankUpModal();
                }
            };
        } else {
            equipBtn.style.display = "none";
        }
    }

    modal.classList.remove("hidden");
}

function closeRankUpModal() {
    const modal = $("rankUpModal");
    if (modal) {
        modal.classList.add("hidden");
    }
}


/* =========================================
   VIP THEME VAULT (EXCLUSIVE MODAL ACTIONS)
========================================= */

const VIP_THEME_CATALOG = [
    {
        id: "theme-diamond",
        name: "Diamond Neon",
        tier: "Diamond",
        badge: "💎 Tier 1",
        desc: "High-contrast neon purple and radiant fuchsia workspace palette.",
        swatches: ["#0f0a1c", "#1a102e", "#8b5cf6", "#f43f5e"]
    },
    {
        id: "theme-gold",
        name: "Imperial Gold",
        tier: "Gold",
        badge: "👑 Tier 2",
        desc: "Warm radiating amber gold and solar orange prestigious aura.",
        swatches: ["#1a1814", "#29241b", "#f59e0b", "#fbbf24"]
    },
    {
        id: "theme-silver",
        name: "Cyber Silver",
        tier: "Silver",
        badge: "🛡️ Tier 3",
        desc: "Metallic platinum and cybernetic icy cyan sleek contrast.",
        swatches: ["#0f172a", "#1e293b", "#94a3b8", "#38bdf8"]
    },
    {
        id: "theme-bronze",
        name: "Bronze Vanguard",
        tier: "Bronze",
        badge: "🥉 Tier 4",
        desc: "Fiery copper and warm sienna industrial ember aesthetic.",
        swatches: ["#1c140d", "#2b1f14", "#d97706", "#ea580c"]
    },
    {
        id: "default-dark",
        name: "Obsidian Indigo",
        tier: "Base",
        badge: "🌑 Dark",
        desc: "Deep midnight obsidian with crisp royal indigo accents.",
        swatches: ["#0b0f19", "#111827", "#6366f1", "#3b82f6"]
    }
];

function openVipThemeModal(user, leaderboardRank) {
    const modal = $("vipThemeModal");
    const grid = $("vipThemeGrid");
    const rankDisplay = $("vipRankDisplay");

    if (!modal || !grid) return;

    if (rankDisplay) {
        rankDisplay.textContent = `#${leaderboardRank || 1}`;
    }

    const currentActiveTheme = user?.activeTheme || localStorage.getItem("rewise_active_theme") || "default-dark";
    const unlockedThemes = Array.isArray(user?.unlockedThemes) ? user.unlockedThemes : ["default-dark", "default-light"];

    grid.innerHTML = "";

    const isTopThree = Number(leaderboardRank) <= 3;

    VIP_THEME_CATALOG.forEach((theme) => {
        const isUnlocked = isTopThree || unlockedThemes.includes(theme.id) || theme.id === "default-dark";
        const isActive = currentActiveTheme === theme.id;

        const card = document.createElement("div");
        card.className = `vip-theme-card ${isActive ? "active" : ""} ${!isUnlocked ? "locked" : ""}`;
        card.setAttribute("data-theme", theme.id);

        const swatchHtml = theme.swatches
            .map(c => `<span class="vip-swatch" style="background-color: ${c};"></span>`)
            .join("");

        card.innerHTML = `
            <div class="vip-card-top">
                <span class="vip-card-badge">${theme.badge}</span>
                ${isActive ? '<span class="vip-active-tag">✓ ACTIVE</span>' : (!isUnlocked ? '<span class="vip-locked-tag">🔒 LOCKED</span>' : '<span class="vip-equip-tag">EQUIP</span>')}
            </div>
            <h3 class="vip-card-title">${escapeHtml(theme.name)}</h3>
            <p class="vip-card-desc">${escapeHtml(theme.desc)}</p>
            <div class="vip-swatches-row">${swatchHtml}</div>
        `;

        if (isUnlocked) {
            card.onclick = async () => {
                // Instantly equip theme
                const previousTheme = document.body.className;
                const previousStoredTheme = localStorage.getItem("rewise_active_theme");
                const previousUserTheme = user?.activeTheme;
                document.body.className = theme.id;
                localStorage.setItem("rewise_active_theme", theme.id);
                if (user) user.activeTheme = theme.id;

                // Update charts immediately with theme palette
                if (typeof renderCharts === "function" && dashboardData) {
                    renderCharts(dashboardData);
                }

                closeVipThemeModal();

                try {
                    const activeThemeToSave = typeof theme === "string" ? theme : theme.id;
                    const response = await fetch(`/api/users/${encodeURIComponent(USER_ID)}/theme`, {
                        method: "PUT",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ activeTheme: activeThemeToSave })
                    });
                    const result = await response.json();
                    if (!response.ok || !result.success) {
                        throw new Error(result.error?.message || "Failed to save theme.");
                    }




                } catch (err) {
                    console.error("Failed to persist VIP theme:", err);
                    document.body.className = previousTheme;
                    if (previousStoredTheme) {
                        localStorage.setItem("rewise_active_theme", previousStoredTheme);
                    }
                    if (user && previousUserTheme !== undefined) {
                        user.activeTheme = previousUserTheme;
                    }
                    if (typeof renderCharts === "function" && dashboardData) {
                        renderCharts(dashboardData);
                    }
                    alert(err.message || "Failed to switch theme.");
                }
            };
        }

        grid.appendChild(card);
    });

    modal.classList.remove("hidden");
}

function openEditAccountsModal() {
    const modal = $("editAccountsModal");
    const nameInput = $("editNameInput");
    const githubInput = $("editGithubInput");
    const leetcodeInput = $("editLeetcodeInput");

    if (modal) {
        const user = dashboardData?.user || dashboardData?.data?.user;
        if (nameInput) nameInput.value = user?.name || "";
        if (githubInput) githubInput.value = user?.githubUsername || "";
        if (leetcodeInput) leetcodeInput.value = user?.leetcodeUsername || "";
        show(modal);
    }
}
window.openEditAccountsModal = openEditAccountsModal;

function closeEditAccountsModal() {
    const modal = $("editAccountsModal");
    if (modal) {
        hide(modal);
    }
}
window.closeEditAccountsModal = closeEditAccountsModal;

async function handleSaveAccounts(event) {
    event.preventDefault();
    const saveBtn = $("saveAccountsBtn");
    const name = $("editNameInput")?.value.trim();
    const githubUsername = $("editGithubInput")?.value.trim() || "";
    const leetcodeUsername = $("editLeetcodeInput")?.value.trim() || "";

    if (!name) return;

    if (saveBtn) {
        saveBtn.disabled = true;
        saveBtn.textContent = "Saving & Syncing...";
    }

    try {
        const updateRes = await fetch(`/api/users/${encodeURIComponent(USER_ID)}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name, githubUsername, leetcodeUsername })
        });

        const updateData = await updateRes.json();
        if (!updateRes.ok || !updateData.success) {
            throw new Error(updateData.error?.message || "Failed to update profile.");
        }

        const syncTasks = [];
        if (githubUsername) {
            syncTasks.push(fetch(`/api/github/${encodeURIComponent(USER_ID)}/sync?force=true`, { method: "POST" }));
        }
        if (leetcodeUsername) {
            syncTasks.push(fetch(`/api/leetcode/${encodeURIComponent(USER_ID)}/sync?force=true`, { method: "POST" }));
        }

        if (syncTasks.length > 0) {
            await Promise.allSettled(syncTasks);
        }

        closeEditAccountsModal();
        await loadDashboard();
    } catch (err) {
        console.error("Save accounts error:", err);
        alert(err.message || "Failed to save account handles.");
    } finally {
        if (saveBtn) {
            saveBtn.disabled = false;
            saveBtn.textContent = "Save & Sync Accounts";
        }
    }
}

function closeVipThemeModal() {
    const modal = $("vipThemeModal");
    if (modal) {
        modal.classList.add("hidden");
    }
}


/* =========================================
   REFRESH
========================================= */

async function handleRefresh() {

    const button =
        $("refreshButton");

    button.disabled = true;

    button.textContent =
        "Syncing...";

    try {

        const user = dashboardData?.user || dashboardData?.data?.user;
        const currentGithub = user?.githubUsername;
        const currentLeetcode = user?.leetcodeUsername;
        const syncPromises = [];
        const syncLabels = [];

        if (currentLeetcode) {
            syncPromises.push(syncLeetCode(USER_ID));
            syncLabels.push("LeetCode");
        }
        if (currentGithub) {
            syncPromises.push(syncGitHub(USER_ID));
            syncLabels.push("GitHub");
        }

        if (syncPromises.length === 0) {
            openEditAccountsModal();
            return;
        }

        const results = await Promise.allSettled(syncPromises);
        const errors = [];
        results.forEach((res, idx) => {
            if (res.status === "rejected") {
                errors.push(`${syncLabels[idx]}: ${res.reason?.message || "Sync failed"}`);
            }
        });


        if (errors.length > 0) {
            alert(`Sync notice:\n${errors.join("\n")}`);
        }

        await loadDashboard();

    } catch (error) {

        console.error(
            "Refresh error:",
            error
        );

        alert(
            error.message ||
            "Unable to refresh data."
        );

    } finally {

        button.disabled = false;

        button.textContent =
            "Refresh";
    }
}


/* =========================================
   HTML SAFETY
========================================= */

function escapeHtml(value) {

    return String(value ?? "")
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");
}
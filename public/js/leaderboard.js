/* =========================================
   REWISE LEADERBOARD CONTROLLER
========================================= */

document.addEventListener("DOMContentLoaded", () => {
    // 1. Setup reliable Back to Dashboard navigation
    const params = new URLSearchParams(window.location.search);
    let userId = params.get("userId") || localStorage.getItem("rewise_user_id");
    if (userId === "null" || userId === "undefined") {
        userId = null;
    }
    if (userId) {
        localStorage.setItem("rewise_user_id", userId);
    }

    const savedTheme = localStorage.getItem("rewise_active_theme");
    if (savedTheme) {
        document.body.className = savedTheme;
    }

    const backBtn = document.getElementById("backToDashboardBtn");
    if (backBtn) {
        const targetUrl = userId ? `/dashboard.html?userId=${encodeURIComponent(userId)}` : "/dashboard.html";
        backBtn.href = targetUrl;

        backBtn.addEventListener("click", (e) => {
            e.preventDefault();
            window.location.href = targetUrl;
        });
    }

    const retryBtn = document.getElementById("leaderboardRetryBtn");
    if (retryBtn) {
        retryBtn.addEventListener("click", loadLeaderboard);
    }

    // 2. Fetch and render leaderboard
    loadLeaderboard();
});

async function loadLeaderboard() {
    const loadingEl = document.getElementById("leaderboardLoading");
    const errorEl = document.getElementById("leaderboardError");
    const contentEl = document.getElementById("leaderboardContent");
    const tbody = document.getElementById("leaderboardRows");

    loadingEl.classList.remove("hidden");
    errorEl.classList.add("hidden");
    contentEl.classList.add("hidden");

    try {
        const params = new URLSearchParams(window.location.search);
        const userId = params.get("userId") || localStorage.getItem("rewise_user_id");
        const queryUrl = userId ? `/api/users/leaderboard?userId=${encodeURIComponent(userId)}` : "/api/users/leaderboard";

        const response = await fetch(queryUrl);
        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.error?.message || "Failed to load leaderboard");
        }

        const leaderboard = result.data?.leaderboard || [];

        if (leaderboard.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="5" style="text-align: center; padding: 2.5rem; color: var(--muted, #888);">
                        No developers ranked yet. Be the first to join the leaderboard!
                    </td>
                </tr>
            `;
        } else {
            tbody.innerHTML = leaderboard.map((user, index) => {
                const rank = index + 1;
                let rankBadge = "";

                if (rank === 1) {
                    rankBadge = `<span class="medal-badge medal-gold" title="Rank 1">🥇 1</span>`;
                } else if (rank === 2) {
                    rankBadge = `<span class="medal-badge medal-silver" title="Rank 2">🥈 2</span>`;
                } else if (rank === 3) {
                    rankBadge = `<span class="medal-badge medal-bronze" title="Rank 3">🥉 3</span>`;
                } else {
                    rankBadge = `<span class="rank-number">#${rank}</span>`;
                }

                const tier = user.rankTier || "Novice";
                const score = Number(user.readinessScore || 0);

                const ghLink = user.githubUsername
                    ? `<a href="https://github.com/${encodeURIComponent(user.githubUsername)}" target="_blank" rel="noopener noreferrer" class="profile-chip" title="GitHub">🐙 ${escapeHtml(user.githubUsername)}</a>`
                    : `<span class="profile-chip empty">—</span>`;

                const lcLink = user.leetcodeUsername
                    ? `<a href="https://leetcode.com/${encodeURIComponent(user.leetcodeUsername)}" target="_blank" rel="noopener noreferrer" class="profile-chip" title="LeetCode">⚡ ${escapeHtml(user.leetcodeUsername)}</a>`
                    : `<span class="profile-chip empty">—</span>`;

                return `
                    <tr class="leaderboard-row ${rank <= 3 ? 'top-rank-row' : ''}">
                        <td style="padding: 1.1rem 1.25rem; vertical-align: middle;">
                            ${rankBadge}
                        </td>
                        <td style="padding: 1.1rem 1.25rem; vertical-align: middle;">
                            <div style="font-weight: 700; font-size: 1rem;">${escapeHtml(user.name)}</div>
                        </td>
                        <td style="padding: 1.1rem 1.25rem; vertical-align: middle;">
                            <div style="display: flex; gap: 8px; flex-wrap: wrap;">
                                ${ghLink}
                                ${lcLink}
                            </div>
                        </td>
                        <td style="padding: 1.1rem 1.25rem; text-align: center; vertical-align: middle;">
                            <span class="tier-pill tier-${escapeHtml(tier.toLowerCase())}">${escapeHtml(tier)}</span>
                        </td>
                        <td style="padding: 1.1rem 1.25rem; text-align: right; vertical-align: middle;">
                            <span class="readiness-pill">${score}</span>
                        </td>
                    </tr>
                `;
            }).join("");
        }

        loadingEl.classList.add("hidden");
        contentEl.classList.remove("hidden");

    } catch (err) {
        console.error("Leaderboard fetch error:", err);
        loadingEl.classList.add("hidden");
        document.getElementById("leaderboardErrorMessage").textContent = err.message || "Failed to load leaderboard.";
        errorEl.classList.remove("hidden");
    }
}

function escapeHtml(value) {
    return String(value ?? "")
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");
}

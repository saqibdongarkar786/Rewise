/* =========================================
   REWISE CHARTS - DYNAMIC THEME ENGINE
========================================= */

let difficultyChart = null;
let languageChart = null;
let activityChart = null;
let skillGapChart = null;
let cachedChartData = null;

/* =========================================
   THEME STYLE EXTRACTOR
========================================= */

function getChartThemeStyles(themeOverride) {
    const activeClass = themeOverride || document.body.className || localStorage.getItem("rewise_active_theme") || "default-dark";
    
    const isDiamond = activeClass.includes("theme-diamond");
    const isGold = activeClass.includes("theme-gold");
    const isSilver = activeClass.includes("theme-silver");
    const isBronze = activeClass.includes("theme-bronze");
    const isLight = activeClass.includes("default-light");
    const isDark = isDiamond || isGold || isSilver || isBronze || !isLight;

    let textColor = isDark ? "#f8fafc" : "#1e293b";
    let textMuted = isDark ? "#94a3b8" : "#64748b";
    let cardBg = isDark ? "#1e293b" : "#ffffff";
    let borderColor = isDark ? "#334155" : "#e2e8f0";
    let gridColor = isDark ? "rgba(255, 255, 255, 0.08)" : "rgba(0, 0, 0, 0.06)";
    let tooltipBg = isDark ? "rgba(15, 23, 42, 0.95)" : "rgba(30, 41, 59, 0.95)";
    const fontFamily = "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";

    // Dynamic Activity Chart Palette per Theme
    let leetcodeLineColor = "#f59e0b";
    let leetcodeFillColor = "rgba(245, 158, 11, 0.15)";
    let githubLineColor = "#3b82f6";
    let githubFillColor = "rgba(59, 130, 246, 0.15)";

    // Dynamic Skill Gap Palette per Theme
    let theoryBarColor = "#6366f1";
    let practiceBarColor = "#10b981";

    // Dynamic Languages Palette per Theme
    let langPalette = ["#3b82f6", "#10b981", "#f59e0b", "#8b5cf6", "#ec4899", "#06b6d4", "#f97316", "#6366f1"];

    if (isDiamond) {
        textColor = "#f5f3ff";
        textMuted = "#c4b5fd";
        cardBg = "#1a102e";
        borderColor = "#a78bfa";
        gridColor = "rgba(167, 139, 250, 0.12)";
        tooltipBg = "rgba(26, 16, 46, 0.95)";

        // Diamond Neon Activity Lines
        githubLineColor = "#c084fc"; // Radiant Purple
        githubFillColor = "rgba(192, 132, 252, 0.25)";
        leetcodeLineColor = "#f43f5e"; // Glowing Neon Rose/Pink
        leetcodeFillColor = "rgba(244, 63, 94, 0.25)";

        theoryBarColor = "#a855f7";
        practiceBarColor = "#38bdf8";
        langPalette = ["#c084fc", "#f43f5e", "#38bdf8", "#a855f7", "#fb7185", "#818cf8", "#e879f9", "#67e8f9"];
    } else if (isGold) {
        textColor = "#fcf8f2";
        textMuted = "#fde68a";
        cardBg = "#29241b";
        borderColor = "#fbbf24";
        gridColor = "rgba(251, 191, 36, 0.12)";
        tooltipBg = "rgba(41, 36, 27, 0.95)";

        // Gold Radiant Activity Lines
        githubLineColor = "#fbbf24"; // Radiant Gold
        githubFillColor = "rgba(251, 191, 36, 0.25)";
        leetcodeLineColor = "#f97316"; // Bright Solar Amber/Orange
        leetcodeFillColor = "rgba(249, 115, 22, 0.25)";

        theoryBarColor = "#f59e0b";
        practiceBarColor = "#fb923c";
        langPalette = ["#fbbf24", "#f97316", "#eab308", "#d97706", "#fde047", "#ea580c", "#ca8a04", "#fb923c"];
    } else if (isSilver) {
        textColor = "#f8fafc";
        textMuted = "#cbd5e1";
        cardBg = "#1e293b";
        borderColor = "#94a3b8";
        gridColor = "rgba(148, 163, 184, 0.12)";
        tooltipBg = "rgba(30, 41, 59, 0.95)";

        // Silver Metallic Activity Lines
        githubLineColor = "#38bdf8"; // Ice Cyan Blue
        githubFillColor = "rgba(56, 189, 248, 0.22)";
        leetcodeLineColor = "#cbd5e1"; // Metallic Platinum
        leetcodeFillColor = "rgba(203, 213, 225, 0.22)";

        theoryBarColor = "#94a3b8";
        practiceBarColor = "#2dd4bf";
        langPalette = ["#38bdf8", "#cbd5e1", "#2dd4bf", "#94a3b8", "#67e8f9", "#e2e8f0", "#5eead4", "#64748b"];
    } else if (isBronze) {
        textColor = "#fef3c7";
        textMuted = "#fed7aa";
        cardBg = "#2b1f14";
        borderColor = "#b45309";
        gridColor = "rgba(217, 119, 6, 0.12)";
        tooltipBg = "rgba(43, 31, 20, 0.95)";

        // Bronze Warm Activity Lines
        githubLineColor = "#f59e0b"; // Golden Bronze
        githubFillColor = "rgba(245, 158, 11, 0.22)";
        leetcodeLineColor = "#ea580c"; // Warm Rust
        leetcodeFillColor = "rgba(234, 88, 12, 0.22)";

        theoryBarColor = "#d97706";
        practiceBarColor = "#b45309";
        langPalette = ["#f59e0b", "#ea580c", "#d97706", "#c2410c", "#b45309", "#9a3412", "#f97316", "#7c2d12"];
    }

    return {
        textColor,
        textMuted,
        cardBg,
        borderColor,
        gridColor,
        tooltipBg,
        fontFamily,
        isDark,
        leetcodeLineColor,
        leetcodeFillColor,
        githubLineColor,
        githubFillColor,
        theoryBarColor,
        practiceBarColor,
        langPalette
    };
}


/* =========================================
   MAIN CHART RENDERER
========================================= */

function renderCharts(data) {
    if (!data) return;
    cachedChartData = data;

    if (typeof Chart === "undefined") {
        console.warn("Chart.js is not loaded yet.");
        return;
    }

    const theme = getChartThemeStyles();

    try { renderDifficultyChart(data.leetcode, theme); } catch (e) { console.error("Difficulty chart error:", e); }
    try { renderLanguageChart(data.github, theme); } catch (e) { console.error("Language chart error:", e); }
    try { renderActivityChart(data.leetcode, data.github, theme); } catch (e) { console.error("Activity chart error:", e); }
    try { renderSkillGapChart(data.skills, theme); } catch (e) { console.error("Skill gap chart error:", e); }
}


/* =========================================
   LEETCODE DIFFICULTY DOUGHNUT
========================================= */

function renderDifficultyChart(leetcode, themeStyles) {
    const canvas = document.getElementById("difficultyChart");
    if (!canvas || !leetcode || typeof Chart === "undefined") return;

    if (typeof Chart.getChart === "function") {
        const existing = Chart.getChart(canvas);
        if (existing) {
            existing.destroy();
        }
    }

    if (difficultyChart) {
        try { difficultyChart.destroy(); } catch (_) {}
        difficultyChart = null;
    }

    const theme = themeStyles || getChartThemeStyles();
    const easy = Number(leetcode.easySolved || 0);
    const medium = Number(leetcode.mediumSolved || 0);
    const hard = Number(leetcode.hardSolved || 0);
    const totalSolved = easy + medium + hard;
    const isZero = totalSolved === 0;

    difficultyChart = new Chart(canvas, {
        type: "doughnut",

        data: {
            labels: isZero ? ["No problems solved yet"] : ["Easy", "Medium", "Hard"],

            datasets: [{
                data: isZero ? [1] : [easy, medium, hard],
                backgroundColor: isZero ? [theme.gridColor || "rgba(148, 163, 184, 0.25)"] : [
                    "#10b981", // Emerald Green
                    "#f59e0b", // Amber Orange
                    "#ef4444"  // Rose Red
                ],
                borderColor: theme.cardBg,
                borderWidth: 3,
                hoverOffset: 6
            }]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: "68%",

            plugins: {
                legend: {
                    position: "bottom",
                    labels: {
                        color: theme.textColor,
                        font: {
                            family: theme.fontFamily,
                            size: 12,
                            weight: "600"
                        },
                        padding: 16,
                        usePointStyle: true,
                        pointStyle: "circle"
                    }
                },
                tooltip: {
                    backgroundColor: theme.tooltipBg,
                    titleColor: "#ffffff",
                    bodyColor: "#f1f5f9",
                    titleFont: { family: theme.fontFamily, size: 12, weight: "700" },
                    bodyFont: { family: theme.fontFamily, size: 12, weight: "500" },
                    padding: 10,
                    cornerRadius: 8,
                    borderColor: theme.borderColor,
                    borderWidth: 1
                }
            }
        }
    });
}


/* =========================================
   GITHUB LANGUAGES BAR
========================================= */

function renderLanguageChart(github, themeStyles) {
    const canvas = document.getElementById("languageChart");
    if (!canvas || !github || typeof Chart === "undefined") return;

    if (typeof Chart.getChart === "function") {
        const existing = Chart.getChart(canvas);
        if (existing) {
            existing.destroy();
        }
    }

    if (languageChart) {
        try { languageChart.destroy(); } catch (_) {}
        languageChart = null;
    }

    const languages = Array.isArray(github.languages) ? github.languages : [];
    const theme = themeStyles || getChartThemeStyles();

    languageChart = new Chart(canvas, {
        type: "bar",

        data: {
            labels: languages.map(lang => lang.name),

            datasets: [{
                label: "Usage %",
                data: languages.map(lang => Number(lang.percentage || 0)),
                backgroundColor: languages.map((_, i) => theme.langPalette[i % theme.langPalette.length]),
                borderRadius: 6,
                borderSkipped: false
            }]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false,

            scales: {
                x: {
                    ticks: {
                        color: theme.textColor,
                        font: {
                            family: theme.fontFamily,
                            size: 11,
                            weight: "600"
                        }
                    },
                    grid: {
                        display: false
                    }
                },
                y: {
                    beginAtZero: true,
                    suggestedMax: 100,
                    ticks: {
                        color: theme.textMuted,
                        font: {
                            family: theme.fontFamily,
                            size: 11
                        },
                        callback: (value) => `${value}%`
                    },
                    grid: {
                        color: theme.gridColor
                    }
                }
            },

            plugins: {
                legend: {
                    display: false
                },
                tooltip: {
                    backgroundColor: theme.tooltipBg,
                    titleColor: "#ffffff",
                    bodyColor: "#f1f5f9",
                    titleFont: { family: theme.fontFamily, size: 12, weight: "700" },
                    bodyFont: { family: theme.fontFamily, size: 12, weight: "500" },
                    padding: 10,
                    cornerRadius: 8,
                    borderColor: theme.borderColor,
                    borderWidth: 1,
                    callbacks: {
                        label: (context) => ` ${context.parsed.y}% of code`
                    }
                }
            }
        }
    });
}


/* =========================================
   CODING ACTIVITY TREND (LINE)
========================================= */

function renderActivityChart(leetcode, github, themeStyles) {
    const canvas = document.getElementById("activityChart");

    if (!canvas || typeof Chart === "undefined") {
        return;
    }

    if (typeof Chart.getChart === "function") {
        const existing = Chart.getChart(canvas);
        if (existing) {
            existing.destroy();
        }
    }

    if (activityChart) {
        try { activityChart.destroy(); } catch (_) {}
        activityChart = null;
    }

    const leetcodeActivity = Array.isArray(leetcode?.submissions) ? leetcode.submissions : [];
    const githubActivity = Array.isArray(github?.commitActivity) ? github.commitActivity : [];

    const normalizeDate = (value) => {
        if (!value) return null;
        const date = new Date(value);
        if (Number.isNaN(date.getTime())) return null;
        return date.toISOString().slice(0, 10);
    };

    const leetcodeByDate = {};
    leetcodeActivity.forEach((item) => {
        const date = normalizeDate(item.date);
        if (!date) return;
        leetcodeByDate[date] = (leetcodeByDate[date] || 0) + Number(item.count || 0);
    });

    const githubByDate = {};
    githubActivity.forEach((item) => {
        const date = normalizeDate(item.date);
        if (!date) return;
        githubByDate[date] = (githubByDate[date] || 0) + Number(item.count || 0);
    });

    const dates = [
        ...new Set([
            ...Object.keys(leetcodeByDate),
            ...Object.keys(githubByDate)
        ])
    ].sort();

    if (!dates.length) {
        const context = canvas.getContext("2d");
        if (context) {
            context.clearRect(0, 0, canvas.width, canvas.height);
        }
        return;
    }

    const leetcodeCounts = dates.map(date => leetcodeByDate[date] || 0);
    const githubCounts = dates.map(date => githubByDate[date] || 0);

    const labels = dates.map((date) => {
        const parsed = new Date(`${date}T00:00:00`);
        return parsed.toLocaleDateString(undefined, {
            day: "2-digit",
            month: "short"
        });
    });

    const theme = themeStyles || getChartThemeStyles();

    activityChart = new Chart(canvas, {
        type: "line",

        data: {
            labels,
            datasets: [
                {
                    label: "LeetCode Submissions",
                    data: leetcodeCounts,
                    borderColor: theme.leetcodeLineColor,
                    backgroundColor: theme.leetcodeFillColor,
                    fill: true,
                    tension: 0.35,
                    pointRadius: 4,
                    pointHoverRadius: 7,
                    pointBackgroundColor: theme.leetcodeLineColor,
                    pointBorderColor: theme.cardBg,
                    pointBorderWidth: 2
                },
                {
                    label: "GitHub Commits",
                    data: githubCounts,
                    borderColor: theme.githubLineColor,
                    backgroundColor: theme.githubFillColor,
                    fill: true,
                    tension: 0.35,
                    pointRadius: 4,
                    pointHoverRadius: 7,
                    pointBackgroundColor: theme.githubLineColor,
                    pointBorderColor: theme.cardBg,
                    pointBorderWidth: 2
                }
            ]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false,

            scales: {
                x: {
                    ticks: {
                        color: theme.textMuted,
                        font: {
                            family: theme.fontFamily,
                            size: 11,
                            weight: "500"
                        },
                        maxRotation: 0
                    },
                    grid: {
                        color: theme.gridColor
                    }
                },
                y: {
                    beginAtZero: true,
                    ticks: {
                        color: theme.textMuted,
                        font: {
                            family: theme.fontFamily,
                            size: 11,
                            weight: "500"
                        },
                        precision: 0
                    },
                    grid: {
                        color: theme.gridColor
                    }
                }
            },

            interaction: {
                intersect: false,
                mode: "index"
            },

            plugins: {
                legend: {
                    position: "top",
                    labels: {
                        color: theme.textColor,
                        font: {
                            family: theme.fontFamily,
                            size: 12,
                            weight: "700"
                        },
                        usePointStyle: true,
                        pointStyle: "circle",
                        padding: 16
                    }
                },
                tooltip: {
                    backgroundColor: theme.tooltipBg,
                    titleColor: "#ffffff",
                    bodyColor: "#f1f5f9",
                    titleFont: { family: theme.fontFamily, size: 12, weight: "700" },
                    bodyFont: { family: theme.fontFamily, size: 12, weight: "500" },
                    padding: 10,
                    cornerRadius: 8,
                    borderColor: theme.borderColor,
                    borderWidth: 1,
                    callbacks: {
                        title: function(context) {
                            const index = context[0]?.dataIndex;
                            return dates[index] || "";
                        }
                    }
                }
            }
        }
    });
}


/* =========================================
   THEORY VS PRACTICE GAP (HORIZONTAL BAR)
========================================= */

function renderSkillGapChart(skillData, themeStyles) {
    const canvas = document.getElementById("skillGapChart");
    if (!canvas || typeof Chart === "undefined") return;

    if (typeof Chart.getChart === "function") {
        const existing = Chart.getChart(canvas);
        if (existing) {
            existing.destroy();
        }
    }

    if (skillGapChart) {
        try { skillGapChart.destroy(); } catch (_) {}
        skillGapChart = null;
    }

    const skills = Array.isArray(skillData?.items) ? skillData.items : [];

    const selectedSkills = [...skills]
        .sort((a, b) => Number(b.practiceGap || 0) - Number(a.practiceGap || 0))
        .slice(0, 10);

    const theme = themeStyles || getChartThemeStyles();

    skillGapChart = new Chart(canvas, {
        type: "bar",

        data: {
            labels: selectedSkills.map(skill => skill.concept),

            datasets: [
                {
                    label: "Theory Score",
                    data: selectedSkills.map(skill => Number(skill.theoryScore || 0)),
                    backgroundColor: theme.theoryBarColor,
                    borderRadius: 4,
                    barPercentage: 0.7
                },
                {
                    label: "Practice Score",
                    data: selectedSkills.map(skill => Number(skill.practiceScore || 0)),
                    backgroundColor: theme.practiceBarColor,
                    borderRadius: 4,
                    barPercentage: 0.7
                }
            ]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false,
            indexAxis: "y",

            scales: {
                x: {
                    beginAtZero: true,
                    max: 100,
                    ticks: {
                        color: theme.textMuted,
                        font: {
                            family: theme.fontFamily,
                            size: 11
                        }
                    },
                    grid: {
                        color: theme.gridColor
                    }
                },
                y: {
                    ticks: {
                        color: theme.textColor,
                        font: {
                            family: theme.fontFamily,
                            size: 12,
                            weight: "600"
                        }
                    },
                    grid: {
                        display: false
                    }
                }
            },

            plugins: {
                legend: {
                    position: "bottom",
                    labels: {
                        color: theme.textColor,
                        font: {
                            family: theme.fontFamily,
                            size: 12,
                            weight: "600"
                        },
                        usePointStyle: true,
                        pointStyle: "rectRounded",
                        padding: 16
                    }
                },
                tooltip: {
                    backgroundColor: theme.tooltipBg,
                    titleColor: "#ffffff",
                    bodyColor: "#f1f5f9",
                    titleFont: { family: theme.fontFamily, size: 12, weight: "700" },
                    bodyFont: { family: theme.fontFamily, size: 12, weight: "500" },
                    padding: 10,
                    cornerRadius: 8,
                    borderColor: theme.borderColor,
                    borderWidth: 1
                }
            }
        }
    });
}
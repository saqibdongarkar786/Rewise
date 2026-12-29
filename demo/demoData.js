const demoLeetCodeData = {
    username: "demo_student",
    realName: "Demo Student",
    ranking: 125430,

    totalSolved: 170,
    easySolved: 84,
    mediumSolved: 67,
    hardSolved: 19,

    topics: [
        { name: "Arrays", solved: 38 },
        { name: "Strings", solved: 24 },
        { name: "Hash Table", solved: 22 },
        { name: "Binary Search", solved: 16 },
        { name: "Trees", solved: 14 },
        { name: "Graphs", solved: 12 },
        { name: "Dynamic Programming", solved: 18 },
        { name: "Sorting", solved: 15 },
        { name: "Stack", solved: 11 }
    ],

    submissions: [
        { date: "2026-08-20", count: 8 },
        { date: "2026-08-21", count: 12 },
        { date: "2026-08-22", count: 5 },
        { date: "2026-08-24", count: 15 },
        { date: "2026-08-26", count: 9 },
        { date: "2026-08-28", count: 18 },
        { date: "2026-08-30", count: 7 },
        { date: "2026-09-02", count: 13 },
        { date: "2026-09-04", count: 10 },
        { date: "2026-09-06", count: 16 },
        { date: "2026-09-08", count: 11 },
        { date: "2026-09-10", count: 14 }
    ],

    lastActivity: "2026-09-10T10:30:00.000Z"
};

const demoGitHubData = {
    username: "demo_student",

    totalRepositories: 12,
    totalCommits: 486,

    languages: [
        { name: "JavaScript", bytes: 420000, percentage: 42.0 },
        { name: "Python", bytes: 280000, percentage: 28.0 },
        { name: "HTML", bytes: 120000, percentage: 12.0 },
        { name: "CSS", bytes: 90000, percentage: 9.0 },
        { name: "Java", bytes: 60000, percentage: 6.0 },
        { name: "C++", bytes: 30000, percentage: 3.0 }
    ],

    repositories: [
        {
            name: "Rewise",
            description: "Developer skill analytics dashboard",
            stars: 4,
            forks: 1,
            languages: ["JavaScript", "HTML", "CSS"],
            topics: ["nodejs", "mongodb", "analytics"],
            commits: 96,
            lastActivity: "2026-09-09T15:30:00.000Z"
        },
        {
            name: "student-management-system",
            description: "Student management web application",
            stars: 3,
            forks: 0,
            languages: ["JavaScript", "HTML", "CSS"],
            topics: ["express", "mongodb"],
            commits: 72,
            lastActivity: "2026-09-05T12:00:00.000Z"
        },
        {
            name: "algorithm-practice",
            description: "DSA solutions and practice problems",
            stars: 2,
            forks: 0,
            languages: ["C++"],
            topics: ["dsa", "algorithms"],
            commits: 58,
            lastActivity: "2026-08-28T09:00:00.000Z"
        },
        {
            name: "expense-tracker",
            description: "Personal expense tracking application",
            stars: 2,
            forks: 1,
            languages: ["Python", "HTML", "CSS"],
            topics: ["python", "flask"],
            commits: 45,
            lastActivity: "2026-08-24T16:00:00.000Z"
        },
        {
            name: "weather-dashboard",
            description: "Weather information dashboard",
            stars: 1,
            forks: 0,
            languages: ["JavaScript", "HTML", "CSS"],
            topics: ["api", "javascript"],
            commits: 39,
            lastActivity: "2026-08-20T11:30:00.000Z"
        },
        {
            name: "chat-application",
            description: "Real-time chat application",
            stars: 3,
            forks: 1,
            languages: ["JavaScript", "Python"],
            topics: ["websocket", "nodejs"],
            commits: 51,
            lastActivity: "2026-08-18T14:00:00.000Z"
        }
    ],

    commitActivity: [
        { date: "2026-08-20", count: 18 },
        { date: "2026-08-22", count: 25 },
        { date: "2026-08-24", count: 14 },
        { date: "2026-08-26", count: 31 },
        { date: "2026-08-28", count: 22 },
        { date: "2026-08-30", count: 36 },
        { date: "2026-09-01", count: 19 },
        { date: "2026-09-03", count: 28 },
        { date: "2026-09-05", count: 34 },
        { date: "2026-09-07", count: 21 },
        { date: "2026-09-09", count: 27 }
    ],

    lastActivity: "2026-09-09T15:30:00.000Z"
};

module.exports = {
    demoLeetCodeData,
    demoGitHubData
};
const skillTaxonomy = [
    {
        concept: "Arrays",
        category: "Data Structures",

        leetcodeTopics: [
            "Array",
            "Arrays"
        ],

        githubSignals: [
            "data-processing",
            "collections",
            "arrays"
        ],

        practicalApplications: [
            "Data processing",
            "Batch operations",
            "In-memory collections",
            "Tabular data"
        ],

        importance: 0.90,
        difficultyWeight: 1.00
    },

    {
        concept: "Strings",
        category: "Data Structures",

        leetcodeTopics: [
            "String",
            "Strings"
        ],

        githubSignals: [
            "text-processing",
            "parsing",
            "validation"
        ],

        practicalApplications: [
            "Text processing",
            "Input validation",
            "Parsing",
            "Search"
        ],

        importance: 0.85,
        difficultyWeight: 1.00
    },

    {
        concept: "Hash Tables",
        category: "Data Structures",

        leetcodeTopics: [
            "Hash Table",
            "Hash Tables"
        ],

        githubSignals: [
            "cache",
            "lookup",
            "key-value",
            "redis",
            "memoization"
        ],

        practicalApplications: [
            "Caching",
            "Fast lookups",
            "Database indexing",
            "Memoization",
            "Key-value stores"
        ],

        importance: 0.95,
        difficultyWeight: 1.05
    },

    {
        concept: "Linked Lists",
        category: "Data Structures",

        leetcodeTopics: [
            "Linked List",
            "Linked Lists"
        ],

        githubSignals: [
            "linked-list",
            "pointer",
            "list"
        ],

        practicalApplications: [
            "Memory structures",
            "Queues",
            "LRU caches",
            "Sequential data"
        ],

        importance: 0.75,
        difficultyWeight: 1.00
    },

    {
        concept: "Stacks",
        category: "Data Structures",

        leetcodeTopics: [
            "Stack",
            "Stacks"
        ],

        githubSignals: [
            "stack",
            "parser",
            "undo",
            "expression"
        ],

        practicalApplications: [
            "Parsers",
            "Call stacks",
            "Undo/redo",
            "Expression evaluation"
        ],

        importance: 0.85,
        difficultyWeight: 1.00
    },

    {
        concept: "Queues",
        category: "Data Structures",

        leetcodeTopics: [
            "Queue",
            "Queues"
        ],

        githubSignals: [
            "queue",
            "worker",
            "job",
            "bullmq",
            "redis",
            "message-broker"
        ],

        practicalApplications: [
            "Background jobs",
            "Message brokers",
            "Workers",
            "Task processing",
            "Request queues"
        ],

        importance: 0.90,
        difficultyWeight: 1.05
    },

    {
        concept: "Trees",
        category: "Data Structures",

        leetcodeTopics: [
            "Tree",
            "Trees"
        ],

        githubSignals: [
            "tree",
            "ast",
            "dom",
            "filesystem",
            "hierarchy"
        ],

        practicalApplications: [
            "DOM structures",
            "ASTs",
            "File systems",
            "Hierarchical data",
            "Database indexes"
        ],

        importance: 0.90,
        difficultyWeight: 1.10
    },

    {
        concept: "Binary Search Trees",
        category: "Data Structures",

        leetcodeTopics: [
            "Binary Search Tree",
            "BST"
        ],

        githubSignals: [
            "bst",
            "ordered-tree",
            "index"
        ],

        practicalApplications: [
            "Ordered data",
            "Searching",
            "Indexes",
            "Range queries"
        ],

        importance: 0.85,
        difficultyWeight: 1.10
    },

    {
        concept: "Heaps",
        category: "Data Structures",

        leetcodeTopics: [
            "Heap",
            "Priority Queue"
        ],

        githubSignals: [
            "priority-queue",
            "heap",
            "scheduler"
        ],

        practicalApplications: [
            "Task scheduling",
            "Priority queues",
            "Top-K systems",
            "Resource allocation"
        ],

        importance: 0.85,
        difficultyWeight: 1.10
    },

    {
        concept: "Graphs",
        category: "Algorithms",

        leetcodeTopics: [
            "Graph",
            "Graphs"
        ],

        githubSignals: [
            "graph",
            "network",
            "dependency",
            "workflow",
            "recommendation"
        ],

        practicalApplications: [
            "Network topology",
            "Dependency resolution",
            "Workflow systems",
            "Recommendations",
            "Social networks"
        ],

        importance: 1.00,
        difficultyWeight: 1.20
    },

    {
        concept: "BFS",
        category: "Algorithms",

        leetcodeTopics: [
            "Breadth-First Search",
            "BFS"
        ],

        githubSignals: [
            "bfs",
            "graph-traversal",
            "level-order"
        ],

        practicalApplications: [
            "Network traversal",
            "Shortest unweighted paths",
            "Level-order processing",
            "Dependency traversal"
        ],

        importance: 0.95,
        difficultyWeight: 1.10
    },

    {
        concept: "DFS",
        category: "Algorithms",

        leetcodeTopics: [
            "Depth-First Search",
            "DFS"
        ],

        githubSignals: [
            "dfs",
            "graph-traversal",
            "recursive-traversal"
        ],

        practicalApplications: [
            "Dependency traversal",
            "File-system traversal",
            "Cycle detection",
            "Graph exploration"
        ],

        importance: 0.95,
        difficultyWeight: 1.10
    },

    {
        concept: "Shortest Path",
        category: "Algorithms",

        leetcodeTopics: [
            "Shortest Path",
            "Dijkstra"
        ],

        githubSignals: [
            "routing",
            "pathfinding",
            "navigation",
            "network"
        ],

        practicalApplications: [
            "Routing",
            "Navigation",
            "Network optimization",
            "Pathfinding"
        ],

        importance: 0.90,
        difficultyWeight: 1.20
    },

    {
        concept: "Topological Sort",
        category: "Algorithms",

        leetcodeTopics: [
            "Topological Sort",
            "Graph"
        ],

        githubSignals: [
            "dependency",
            "build-system",
            "package-manager",
            "workflow"
        ],

        practicalApplications: [
            "Dependency resolution",
            "Build systems",
            "Package managers",
            "Task ordering"
        ],

        importance: 0.90,
        difficultyWeight: 1.20
    },

    {
        concept: "Recursion",
        category: "Algorithms",

        leetcodeTopics: [
            "Recursion"
        ],

        githubSignals: [
            "recursive",
            "tree-traversal",
            "parser"
        ],

        practicalApplications: [
            "Tree traversal",
            "Parsers",
            "Divide-and-conquer",
            "Nested structures"
        ],

        importance: 0.85,
        difficultyWeight: 1.05
    },

    {
        concept: "Backtracking",
        category: "Algorithms",

        leetcodeTopics: [
            "Backtracking"
        ],

        githubSignals: [
            "search",
            "constraint",
            "solver"
        ],

        practicalApplications: [
            "Constraint solving",
            "Configuration search",
            "Combinatorial problems"
        ],

        importance: 0.80,
        difficultyWeight: 1.15
    },

    {
        concept: "Sorting",
        category: "Algorithms",

        leetcodeTopics: [
            "Sorting"
        ],

        githubSignals: [
            "sorting",
            "ranking",
            "ordering",
            "pipeline"
        ],

        practicalApplications: [
            "Ranking",
            "Search ordering",
            "Data processing",
            "Analytics pipelines"
        ],

        importance: 0.85,
        difficultyWeight: 1.00
    },

    {
        concept: "Binary Search",
        category: "Algorithms",

        leetcodeTopics: [
            "Binary Search"
        ],

        githubSignals: [
            "binary-search",
            "threshold",
            "ordered-search"
        ],

        practicalApplications: [
            "Ordered retrieval",
            "Threshold search",
            "Capacity planning",
            "Optimization"
        ],

        importance: 0.90,
        difficultyWeight: 1.05
    },

    {
        concept: "Dynamic Programming",
        category: "Algorithms",

        leetcodeTopics: [
            "Dynamic Programming",
            "DP"
        ],

        githubSignals: [
            "optimization",
            "memoization",
            "scheduling",
            "resource-allocation"
        ],

        practicalApplications: [
            "Optimization",
            "Resource allocation",
            "Scheduling",
            "Caching",
            "Decision systems"
        ],

        importance: 1.00,
        difficultyWeight: 1.25
    },

    {
        concept: "Greedy",
        category: "Algorithms",

        leetcodeTopics: [
            "Greedy"
        ],

        githubSignals: [
            "optimization",
            "scheduling",
            "allocation"
        ],

        practicalApplications: [
            "Scheduling",
            "Resource allocation",
            "Optimization"
        ],

        importance: 0.85,
        difficultyWeight: 1.10
    },

    {
        concept: "Sliding Window",
        category: "Algorithms",

        leetcodeTopics: [
            "Sliding Window"
        ],

        githubSignals: [
            "stream",
            "window",
            "time-series",
            "analytics"
        ],

        practicalApplications: [
            "Stream processing",
            "Time-series analytics",
            "Rate monitoring",
            "Event processing"
        ],

        importance: 0.80,
        difficultyWeight: 1.05
    },

    {
        concept: "Two Pointers",
        category: "Algorithms",

        leetcodeTopics: [
            "Two Pointers"
        ],

        githubSignals: [
            "two-pointer",
            "sequence-processing"
        ],

        practicalApplications: [
            "Sequence processing",
            "Sorted data analysis",
            "Efficient searching"
        ],

        importance: 0.75,
        difficultyWeight: 1.00
    },

    {
        concept: "Tries",
        category: "Data Structures",

        leetcodeTopics: [
            "Trie",
            "Tries"
        ],

        githubSignals: [
            "autocomplete",
            "prefix-search",
            "dictionary"
        ],

        practicalApplications: [
            "Autocomplete",
            "Prefix search",
            "Dictionary systems",
            "Search suggestions"
        ],

        importance: 0.75,
        difficultyWeight: 1.15
    },

    {
        concept: "Union Find",
        category: "Data Structures",

        leetcodeTopics: [
            "Union Find",
            "Disjoint Set"
        ],

        githubSignals: [
            "connectivity",
            "clustering",
            "network"
        ],

        practicalApplications: [
            "Connectivity",
            "Clustering",
            "Network components",
            "Dynamic grouping"
        ],

        importance: 0.75,
        difficultyWeight: 1.15
    }
];


const findSkillByConcept = (concept) => {
    return skillTaxonomy.find(
        (skill) =>
            skill.concept.toLowerCase() === concept.toLowerCase()
    );
};


module.exports = {
    skillTaxonomy,
    findSkillByConcept
};
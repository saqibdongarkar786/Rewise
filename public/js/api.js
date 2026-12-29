const API_BASE_URL = "/api";

const getDashboard = async (userId) => {
    const response = await fetch(
        `${API_BASE_URL}/dashboard/${encodeURIComponent(userId)}`
    );

    const result = await response.json();

    if (!response.ok || !result.success) {
        throw new Error(
            result.error?.message ||
            "Unable to load dashboard data."
        );
    }

    return result.data;
};

const completeRevision = async (revisionId) => {
    const response = await fetch(
        `${API_BASE_URL}/revisions/${encodeURIComponent(revisionId)}/complete`,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            }
        }
    );

    const result = await response.json();

    if (!response.ok || !result.success) {
        throw new Error(
            result.error?.message ||
            "Unable to complete revision."
        );
    }

    return result.data;
};

const reopenRevision = async (revisionId) => {
    const response = await fetch(
        `${API_BASE_URL}/revisions/${encodeURIComponent(revisionId)}/reopen`,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            }
        }
    );

    const result = await response.json();

    if (!response.ok || !result.success) {
        throw new Error(
            result.error?.message ||
            "Unable to reopen revision."
        );
    }

    return result.data;
};

const syncLeetCode = async (userId) => {
    const response = await fetch(
        `${API_BASE_URL}/leetcode/${encodeURIComponent(userId)}/sync?force=true`,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            }
        }
    );

    const result = await response.json();

    if (!response.ok || !result.success) {
        throw new Error(
            result.error?.message ||
            "Unable to sync LeetCode."
        );
    }

    return result.data;
};

const syncGitHub = async (userId) => {
    const response = await fetch(
        `${API_BASE_URL}/github/${encodeURIComponent(userId)}/sync?force=true`,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            }
        }
    );

    const result = await response.json();

    if (!response.ok || !result.success) {
        throw new Error(
            result.error?.message ||
            "Unable to sync GitHub."
        );
    }

    return result.data;
};
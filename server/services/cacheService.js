const getCacheTTL = () => {
    const ttl = Number(process.env.CACHE_TTL);

    if (!Number.isFinite(ttl) || ttl <= 0) {
        return 86400;
    }

    return ttl;
};

const createCacheDates = () => {
    const fetchedAt = new Date();

    const expiresAt = new Date(
        fetchedAt.getTime() + getCacheTTL() * 1000
    );

    return {
        fetchedAt,
        expiresAt
    };
};

const isCacheFresh = (expiresAt) => {
    if (!expiresAt) {
        return false;
    }

    return new Date(expiresAt).getTime() > Date.now();
};

const getCacheStatus = (snapshot) => {
    if (!snapshot) {
        return "missing";
    }

    if (isCacheFresh(snapshot.expiresAt)) {
        return "fresh";
    }

    return "expired";
};

module.exports = {
    getCacheTTL,
    createCacheDates,
    isCacheFresh,
    getCacheStatus
};
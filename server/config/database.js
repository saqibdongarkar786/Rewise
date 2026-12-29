const mongoose = require("mongoose");
const dns = require("dns");
const { cleanupDummyUsersFromRealData } = require("../services/leaderboardSeedService");

// Fix querySrv ECONNREFUSED by using Google DNS for SRV resolution
try {
    dns.setServers(["8.8.8.8", "8.8.4.4"]);
} catch (e) {
    // Fallback if environment restricts setting custom DNS
}

const connectDatabase = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log("MongoDB connected successfully");
        await cleanupDummyUsersFromRealData();
    } catch (error) {
        console.error("MongoDB connection failed:", error.message);
        process.exit(1);
    }
};

module.exports = connectDatabase;
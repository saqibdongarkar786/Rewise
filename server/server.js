const express = require("express");
const path = require("path");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
require("dotenv").config();
const dashboardRoutes = require("./routes/dashboard");
const revisionRoutes = require("./routes/revisions");
const skillRoutes = require("./routes/skills");
const userRoutes = require("./routes/users");
const githubRoutes = require("./routes/github");
const leetcodeRoutes = require("./routes/leetcode");
const reportRoutes = require("./routes/reports");
const connectDatabase = require("./config/database");

const app = express();

const PORT = process.env.PORT || 5000;

app.use(
    helmet({
        contentSecurityPolicy: {
            directives: {
                defaultSrc: ["'self'"],

                scriptSrc: [
                    "'self'",
                    "https://cdn.jsdelivr.net"
                ],

                styleSrc: [
                    "'self'",
                    "'unsafe-inline'",
                    "https://fonts.googleapis.com"
                ],

                fontSrc: [
                    "'self'",
                    "https://fonts.gstatic.com"
                ],

                imgSrc: [
                    "'self'",
                    "data:"
                ],

                connectSrc: [
                    "'self'",
                    "https://cdn.jsdelivr.net"
                ]
            }
        }
    })
);
app.use(cors());
app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "../public")));
app.get("/", (req, res) => {
    res.sendFile(
        path.join(__dirname, "../public/index.html")
    );
});

const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100,
    message: {
        success: false,
        data: null,
        error: {
            code: "RATE_LIMITED",
            message: "Too many requests. Please try again later."
        }
    }
});

app.use("/api", limiter);

app.get("/api/health", (req, res) => {
    res.json({
        success: true,
        data: {
            application: "Rewise",
            status: "running",
            timestamp: new Date().toISOString()
        },
        error: null
    });
});
app.use("/api/users", userRoutes);
app.use("/api/leetcode", leetcodeRoutes);
app.use("/api/github", githubRoutes);
app.use("/api/skills", skillRoutes);
app.use("/api/revisions", revisionRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/reports", reportRoutes);

app.use((err, req, res, next) => {
    console.error("Global API Error:", err);
    res.status(err.status || 500).json({
        success: false,
        data: null,
        error: {
            code: err.code || "INTERNAL_SERVER_ERROR",
            message: err.message || "An unexpected error occurred."
        }
    });
});

const startServer = async () => {
    await connectDatabase();
    app.listen(PORT, () => {
        console.log(`Rewise server running at http://localhost:${PORT}`);
    });
};

startServer();
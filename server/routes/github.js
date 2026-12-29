const express = require("express");

const {
    syncGitHub
} = require("../controllers/githubController");

const router = express.Router();

router.post(
    "/:userId/sync",
    syncGitHub
);

module.exports = router;
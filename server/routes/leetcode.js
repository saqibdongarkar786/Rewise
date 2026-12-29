const express = require("express");

const {
    syncLeetCode
} = require("../controllers/leetcodeController");

const router = express.Router();

router.post(
    "/:userId/sync",
    syncLeetCode
);

module.exports = router;
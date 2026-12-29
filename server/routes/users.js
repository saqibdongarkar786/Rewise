const express = require("express");

const {
    createUser,
    updateUser,
    updateTheme,
    getLeaderboard,
    setRival
} = require("../controllers/authController");

const router = express.Router();

// Leaderboard route (must be before /:userId param)
router.get("/leaderboard", getLeaderboard);

router.post("/", createUser);

router.patch("/:userId", updateUser);

router.put("/:userId/theme", updateTheme);
router.patch("/:userId/theme", updateTheme);

router.put("/:userId/rival", setRival);
router.patch("/:userId/rival", setRival);

module.exports = router;
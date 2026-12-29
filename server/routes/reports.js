const express = require("express");

const {
    generateReport
} = require("../controllers/reportController");

const router = express.Router();

router.get(
    "/:userId/pdf",
    generateReport
);

module.exports = router;
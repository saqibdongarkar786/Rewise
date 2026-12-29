const express = require("express");

const {
    getRevisions,
    completeRevision,
    reopenRevision
} = require("../controllers/revisionController");

const router = express.Router();

router.get("/:userId", getRevisions);

router.post("/:revisionId/complete", completeRevision);

router.post("/:revisionId/reopen", reopenRevision);

router.post("/:revisionId/uncomplete", reopenRevision);

module.exports = router;
const mongoose = require("mongoose");
const User = require("../models/User");
const LeetCodeSnapshot = require("../models/LeetCodeSnapshot");
const GitHubSnapshot = require("../models/GitHubSnapshot");
const Skill = require("../models/Skill");
const Revision = require("../models/Revision");

const {
    generateAcademicReport
} = require("../services/pdfService");


const generateReport = async (req, res, next) => {

    try {

        const { userId } = req.params;

        if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
            return res.status(400).json({
                success: false,
                data: null,
                error: {
                    code: "INVALID_USER_ID",
                    message: "Valid user ID is required."
                }
            });
        }

        const user =
            await User.findById(userId).lean();

        if (!user) {

            return res.status(404).json({
                success: false,
                data: null,
                error: {
                    code: "USER_NOT_FOUND",
                    message: "Rewise user was not found."
                }
            });

        }


        const [
            leetcodeSnapshot,
            githubSnapshot,
            skills,
            revisions
        ] = await Promise.all([

            LeetCodeSnapshot
                .findOne({ userId })
                .sort({ fetchedAt: -1 })
                .lean(),

            GitHubSnapshot
                .findOne({ userId })
                .sort({ fetchedAt: -1 })
                .lean(),

            Skill
                .find({ userId })
                .sort({ priorityScore: -1 })
                .lean(),

            Revision
                .find({
                    userId,
                    completed: false
                })
                .sort({ priorityScore: -1 })
                .lean()

        ]);


        generateAcademicReport({

            user,

            leetcode: leetcodeSnapshot,

            github: githubSnapshot,

            skills,

            revisions,

            res

        });

    } catch (error) {

        next(error);

    }

};


module.exports = {
    generateReport
};
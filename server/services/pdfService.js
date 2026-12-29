const PDFDocument = require("pdfkit");

const generateAcademicReport = ({
    user,
    leetcode,
    github,
    skills,
    revisions,
    res
}) => {

    const doc = new PDFDocument({
        size: "A4",
        margin: 50,
        info: {
            Title: "Rewise Academic Readiness Report",
            Author: "Rewise"
        }
    });

    res.setHeader(
        "Content-Type",
        "application/pdf"
    );

    res.setHeader(
        "Content-Disposition",
        `inline; filename="rewise-report-${user._id}.pdf"`
    );

    doc.on("error", (err) => {
        console.error("[PDF] Stream generation error:", err);
        if (!res.headersSent) {
            res.status(500).json({
                success: false,
                data: null,
                error: {
                    code: "PDF_ERROR",
                    message: "Failed to generate PDF report."
                }
            });
        } else {
            res.end();
        }
    });

    doc.pipe(res);

    /* =====================================
       TITLE
    ===================================== */

    doc
        .fontSize(26)
        .font("Helvetica-Bold")
        .text("Rewise", {
            align: "center"
        });

    doc
        .moveDown(0.3)
        .fontSize(18)
        .font("Helvetica")
        .text("Academic Readiness Report", {
            align: "center"
        });

    doc.moveDown();

    doc
        .fontSize(11)
        .text(
            `Generated: ${new Date().toLocaleString()}`
        );

    doc.moveDown(1);

    /* =====================================
       STUDENT PROFILE
    ===================================== */

    addHeading(doc, "Student Profile");

    doc.fontSize(11);

    doc.text(`Name: ${user.name || "Student"}`);

    doc.text(
        `GitHub Username: ${
            user.githubUsername || "Not connected"
        }`
    );

    doc.text(
        `LeetCode Username: ${
            user.leetcodeUsername || "Not connected"
        }`
    );

    doc.moveDown();

    /* =====================================
       LEETCODE PERFORMANCE
    ===================================== */

    addHeading(doc, "LeetCode Performance");

    if (leetcode) {

        doc.text(
            `Total Problems Solved: ${
                leetcode.totalSolved || 0
            }`
        );

        doc.text(
            `Easy: ${leetcode.easySolved || 0}`
        );

        doc.text(
            `Medium: ${leetcode.mediumSolved || 0}`
        );

        doc.text(
            `Hard: ${leetcode.hardSolved || 0}`
        );

        doc.text(
            `Last Activity: ${
                formatDate(leetcode.lastActivity)
            }`
        );

    } else {

        doc.text("No LeetCode data available.");

    }

    doc.moveDown();

    /* =====================================
       GITHUB PERFORMANCE
    ===================================== */

    addHeading(doc, "GitHub Performance");

    if (github) {

        doc.text(
            `Repositories: ${
                github.totalRepositories || 0
            }`
        );

        doc.text(
            `Total Commits: ${
                github.totalCommits || 0
            }`
        );

        doc.text(
            `Last Activity: ${
                formatDate(github.lastActivity)
            }`
        );

        if (Array.isArray(github.languages)) {

            doc.moveDown(0.3);

            doc.text("Primary Languages:");

            github.languages
                .slice(0, 6)
                .forEach(language => {

                    doc.text(
                        `• ${language.name}: ${
                            Number(language.percentage || 0)
                                .toFixed(1)
                        }%`,
                        {
                            indent: 15
                        }
                    );

                });
        }

    } else {

        doc.text("No GitHub data available.");

    }

    doc.moveDown();

    /* =====================================
       SKILL ANALYSIS
    ===================================== */

    addHeading(doc, "Skill Analysis");

    if (Array.isArray(skills) && skills.length) {

        skills
            .slice(0, 15)
            .forEach(skill => {

                doc
                    .font("Helvetica-Bold")
                    .text(skill.concept || "Unknown Skill");

                doc
                    .font("Helvetica")
                    .text(
                        `Theory: ${round(skill.theoryScore)} | ` +
                        `Practice: ${round(skill.practiceScore)} | ` +
                        `Gap: ${round(skill.practiceGap)} | ` +
                        `Retention: ${round(skill.retention)}`
                    );

                doc.text(
                    `Status: ${
                        skill.status || "Developing"
                    }`
                );

                doc.moveDown(0.4);

            });

    } else {

        doc.text("No skill analysis available.");

    }

    /* =====================================
       REVISION RECOMMENDATIONS
    ===================================== */

    doc.addPage();

    addHeading(
        doc,
        "Revision Recommendations"
    );

    if (
        Array.isArray(revisions) &&
        revisions.length
    ) {

        revisions
            .slice(0, 10)
            .forEach((revision, index) => {

                doc
                    .font("Helvetica-Bold")
                    .text(
                        `${index + 1}. ${
                            revision.concept ||
                            "Skill"
                        }`
                    );

                doc
                    .font("Helvetica")
                    .text(
                        `Priority: ${
                            revision.priorityLevel ||
                            "Low"
                        } (${
                            Number(
                                revision.priorityScore || 0
                            ).toFixed(1)
                        })`
                    );

                if (revision.reason) {

                    doc.text(
                        `Reason: ${revision.reason}`
                    );

                }

                if (revision.recommendedAction) {

                    doc.text(
                        `Recommended Action: ${
                            revision.recommendedAction
                        }`
                    );

                }

                doc.moveDown(0.5);

            });

    } else {

        doc.text(
            "No pending revision recommendations."
        );

    }

    /* =====================================
       METHODOLOGY
    ===================================== */

    doc.moveDown();

    addHeading(doc, "Rewise Methodology");

    doc
        .font("Helvetica")
        .fontSize(10)
        .text(
            "Rewise combines algorithmic practice from " +
            "LeetCode with practical software-development " +
            "evidence from GitHub. Skill scores are generated " +
            "from available activity signals and are intended " +
            "as an academic guidance indicator rather than " +
            "an objective measure of employability."
        );

    doc.moveDown();

    doc.text(
        "Retention is estimated using an exponential " +
        "forgetting-curve model based on activity, solved " +
        "problems, relevant commits, and revision completion."
    );

    doc.moveDown();

    doc.text(
        "The Rewise Readiness Indicator combines theory, " +
        "practical experience, retention, and activity " +
        "consistency into a 0–100 internal score."
    );

    /* =====================================
       FOOTER
    ===================================== */

    doc
        .moveDown(2)
        .fontSize(9)
        .fillColor("gray")
        .text(
            "Generated by Rewise Developer Skill Analytics",
            {
                align: "center"
            }
        );

    doc.end();
};


/* =====================================
   HELPERS
===================================== */

function addHeading(doc, text) {

    doc
        .font("Helvetica-Bold")
        .fontSize(15)
        .fillColor("black")
        .text(text);

    doc
        .moveDown(0.4)
        .font("Helvetica")
        .fontSize(11);
}


function round(value) {

    const number = Number(value);

    return Number.isFinite(number)
        ? number.toFixed(0)
        : "0";
}


function formatDate(date) {

    if (!date) {
        return "Unavailable";
    }

    const parsed = new Date(date);

    if (Number.isNaN(parsed.getTime())) {
        return "Unavailable";
    }

    return parsed.toLocaleString();
}


module.exports = {
    generateAcademicReport
};
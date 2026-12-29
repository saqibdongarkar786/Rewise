const form = document.getElementById("profileForm");
const demoButton = document.getElementById("demoButton");
const message = document.getElementById("formMessage");

form.addEventListener("submit", async function (event) {
    event.preventDefault();

    const name = document.getElementById("name").value.trim();
    const githubUsername = document
        .getElementById("githubUsername")
        .value
        .trim();

    const leetcodeUsername = document
        .getElementById("leetcodeUsername")
        .value
        .trim();

    if (!name) {
        message.textContent = "Please enter your name.";
        return;
    }

    message.textContent = "Creating your Rewise profile...";

    try {
        const response = await fetch("/api/users", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                name,
                githubUsername,
                leetcodeUsername,
                demoMode: false
            })
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(
                result.error?.message ||
                "Unable to create your profile."
            );
        }

        const userId =
            result.data?.user?._id ||
            result.data?.user?.id ||
            result.data?._id ||
            result.data?.id;

        if (!userId) {
            throw new Error(
                "Profile created, but no user ID was returned."
            );
        }
        
        // Trigger data syncs conditionally only if username is provided
        const syncTasks = [];
        if (githubUsername) {
            syncTasks.push(fetch(`/api/github/${userId}/sync`, { method: "POST" }));
        }
        if (leetcodeUsername) {
            syncTasks.push(fetch(`/api/leetcode/${userId}/sync`, { method: "POST" }));
        }

        if (syncTasks.length > 0) {
            message.textContent = "Syncing developer data. Please wait...";
            try {
                await Promise.allSettled(syncTasks);
            } catch (syncError) {
                console.error("Initial sync failed:", syncError);
            }
        }

        localStorage.setItem("rewise_user_id", userId);
        message.textContent = "Profile created. Opening dashboard...";

        window.location.href =
            `/dashboard.html?userId=${encodeURIComponent(userId)}`;
    } catch (error) {
        console.error("Profile creation error:", error);
        message.textContent = error.message;
    }
});

demoButton.addEventListener("click", async function () {
    message.textContent = "Loading Demo Mode...";
    demoButton.disabled = true;

    try {
        const response = await fetch("/api/users", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                name: "Rewise Demo User",
                githubUsername: "demo-user",
                leetcodeUsername: "demo-user",
                demoMode: true
            })
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(
                result.error?.message ||
                "Unable to start Demo Mode."
            );
        }

        const userId =
            result.data?.user?._id ||
            result.data?.user?.id ||
            result.data?._id ||
            result.data?.id;

        if (!userId) {
            throw new Error(
                "Demo profile created, but no user ID was returned."
            );
        }

        message.textContent = "Generating Demo Data. Please wait...";

        // Trigger data syncs for the demo account concurrently
        try {
            await Promise.allSettled([
                fetch(`/api/github/${userId}/sync`, { method: "POST" }),
                fetch(`/api/leetcode/${userId}/sync`, { method: "POST" })
            ]);
        } catch (syncError) {
            console.error("Demo data generation failed:", syncError);
        }

        localStorage.setItem("rewise_user_id", userId);
        message.textContent = "Opening Demo Mode...";

        window.location.href =
            `/dashboard.html?userId=${encodeURIComponent(userId)}`;

    } catch (error) {
        console.error("Demo Mode error:", error);
        message.textContent = error.message;
        demoButton.disabled = false;
    }
});

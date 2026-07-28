/* ==========================================
   config
========================================== */

const CLUB = "checkmate-realms";

const API = `https://api.chess.com/pub/club/${CLUB}`;

const REFRESH_INTERVAL = 60000;

/* ==========================================
   elements
========================================== */

const loading = document.getElementById("loading");

const error = document.getElementById("error");

const refreshButton = document.getElementById("refreshButton");

const memberCount = document.getElementById("memberCount");

const dailyMatches = document.getElementById("dailyMatches");

const liveMatches = document.getElementById("liveMatches");

const completedMatches = document.getElementById("completedMatches");

const clubName = document.getElementById("clubName");

const clubCountry = document.getElementById("clubCountry");

const clubVisibility = document.getElementById("clubVisibility");

const clubCreated = document.getElementById("clubCreated");

const clubAdmin = document.getElementById("clubAdmin");

const membersTable = document.getElementById("membersTable");

const matchesTable = document.getElementById("matchesTable");

/* ==========================================
   helpers
========================================== */

function showLoading() {

    loading.style.display = "";

    error.style.display = "none";

}

function hideLoading() {

    loading.style.display = "none";

}

function showError(message = "Unable to load Chess.com API.") {

    hideLoading();

    error.style.display = "";

    error.querySelector("p").textContent = message;

}

function unixToDate(unix) {

    if (!unix) return "Unknown";

    return new Date(unix * 1000).toLocaleDateString();

}

async function fetchJson(url) {

    const response = await fetch(url);

    if (!response.ok) {

        throw new Error(`HTTP ${response.status}`);

    }

    return response.json();

}

/* ==========================================
   club
========================================== */

async function loadClub() {

    const club = await fetchJson(API);

    clubName.textContent =
        club.name || "Unknown";

    clubVisibility.textContent =
        club.visibility || "Unknown";

    clubCreated.textContent =
        unixToDate(club.created);

    clubAdmin.textContent =
        club.admin || "Unknown";

    if (club.country) {

        const parts = club.country.split("/");

        clubCountry.textContent =
            parts[parts.length - 1].toUpperCase();

    }
    else {

        clubCountry.textContent = "Unknown";

    }

}

/* ==========================================
   members
========================================== */

async function loadMembers() {

    membersTable.innerHTML =
        `<tr><td colspan="3">Loading members...</td></tr>`;

    const members =
        await fetchJson(`${API}/members`);

    const allMembers = [

        ...(members.administrators || []),

        ...(members.super_admins || []),

        ...(members.managers || []),

        ...(members.coaches || []),

        ...(members.members || [])

    ];

    const unique = [];

    const seen = new Set();

    allMembers.forEach(member => {

        if (!seen.has(member.username)) {

            seen.add(member.username);

            unique.push(member);

        }

    });

    memberCount.textContent =
        unique.length.toLocaleString();

    membersTable.innerHTML = "";

    unique
        .sort((a, b) =>
            a.username.localeCompare(b.username))
        .slice(0, 100)
        .forEach(member => {

            const row =
                document.createElement("tr");

            row.innerHTML = `

<td>${member.username}</td>

<td>${unixToDate(member.joined)}</td>

<td>${member.country
    ? member.country.split("/").pop().toUpperCase()
    : "—"}</td>

`;

            membersTable.appendChild(row);

        });

}

/* ==========================================
   matches
========================================== */

async function loadMatches() {

    matchesTable.innerHTML =
        `<tr><td colspan="4">Loading matches...</td></tr>`;

    dailyMatches.textContent = "...";
    liveMatches.textContent = "...";
    completedMatches.textContent = "...";

    let matchData = [];

    try {

        const data =
            await fetchJson(`${API}/matches`);

        if (Array.isArray(data)) {

            matchData = data;

        }
        else if (Array.isArray(data.matches)) {

            matchData = data.matches;

        }

    }

    catch {

        matchesTable.innerHTML = `

<tr>

<td colspan="4">

No public match information is available.

</td>

</tr>

`;

        dailyMatches.textContent = "—";
        liveMatches.textContent = "—";
        completedMatches.textContent = "—";

        return;

    }

    let daily = 0;

    let live = 0;

    let finished = 0;

    matchesTable.innerHTML = "";

    if (matchData.length === 0) {

        matchesTable.innerHTML = `

<tr>

<td colspan="4">

No public matches found.

</td>

</tr>

`;

    }

    matchData.forEach(match => {

        const status =
            (match.status || "Unknown");

        if (status.toLowerCase().includes("daily")) {

            daily++;

        }

        if (
            status.toLowerCase().includes("live") ||
            status.toLowerCase().includes("started") ||
            status.toLowerCase().includes("running")
        ) {

            live++;

        }

        if (
            status.toLowerCase().includes("finished") ||
            status.toLowerCase().includes("complete")
        ) {

            finished++;

        }

        const row =
            document.createElement("tr");

        row.innerHTML = `

<td>

${match.opponent || "Unknown"}

</td>

<td>

${match.type || "Club Match"}

</td>

<td>

${status}

</td>

<td>

${match.result || "Pending"}

</td>

`;

        matchesTable.appendChild(row);

    });

    dailyMatches.textContent =
        daily.toLocaleString();

    liveMatches.textContent =
        live.toLocaleString();

    completedMatches.textContent =
        finished.toLocaleString();

}

/* ==========================================
   dashboard
========================================== */

function updateTimestamp() {

    let footer =
        document.querySelector("footer");

    const now =
        new Date().toLocaleString();

    footer.innerHTML = `

♔ Checkmate Realms • Live Club Dashboard • Last Updated: ${now}

`;

}

/* ==========================================
   load
========================================== */

async function loadDashboard() {

    showLoading();

    try {

        await Promise.all([

            loadClub(),

            loadMembers(),

            loadMatches()

        ]);

        hideLoading();

        updateTimestamp();

    }

    catch (err) {

        console.error(err);

        showError(
            "Unable to retrieve live data from the Chess.com API."
        );

    }

}

/* ==========================================
   refresh
========================================== */

refreshButton.addEventListener("click", async () => {

    refreshButton.disabled = true;

    refreshButton.textContent = "Refreshing...";

    try {

        await loadDashboard();

    }

    finally {

        refreshButton.disabled = false;

        refreshButton.textContent = "Refresh Data";

    }

});

/* ==========================================
   auto refresh
========================================== */

let refreshTimer = null;

function startAutoRefresh() {

    stopAutoRefresh();

    refreshTimer = setInterval(async () => {

        if (document.hidden) {

            return;

        }

        try {

            await loadDashboard();

        }

        catch (err) {

            console.error(err);

        }

    }, REFRESH_INTERVAL);

}

function stopAutoRefresh() {

    if (refreshTimer) {

        clearInterval(refreshTimer);

        refreshTimer = null;

    }

}

/* ==========================================
   visibility
========================================== */

document.addEventListener("visibilitychange", () => {

    if (document.hidden) {

        stopAutoRefresh();

    }

    else {

        loadDashboard();

        startAutoRefresh();

    }

});

/* ==========================================
   keyboard
========================================== */

document.addEventListener("keydown", async (event) => {

    if (
        event.key.toLowerCase() === "r" &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey
    ) {

        const tag =
            document.activeElement.tagName;

        if (
            tag === "INPUT" ||
            tag === "TEXTAREA"
        ) {

            return;

        }

        event.preventDefault();

        refreshButton.click();

    }

});

/* ==========================================
   startup
========================================== */

window.addEventListener("load", async () => {

    await loadDashboard();

    startAutoRefresh();

});

/* ==========================================
   debug
========================================== */

console.log(
    "♔ Checkmate Realms Dashboard Loaded"
);

console.log(
    `Club: ${CLUB}`
);

console.log(
    `Refresh Interval: ${REFRESH_INTERVAL / 1000}s`
);
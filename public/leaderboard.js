const leaderboardBody = document.getElementById("leaderboard-body");
const rowTemplate = document.getElementById("row-template");
const timerText = document.getElementById("timer-text");

let currentData = [];
let contestStartTime = 0;
let contestDuration = 0;
let clockOffset = 0;
let leaderboardEtag = null;
let currentTeamName = localStorage.getItem("team_name") || null;

function serverNow() {
    return Date.now() + clockOffset;
}

async function fetchContestStatus() {
    try {
        const res = await fetch("/api/contest_status");
        if (res.ok) {
            const data = await res.json();
            contestStartTime = data.startTime;
            contestDuration = data.duration;
            if (typeof data.serverTime === "number") {
                clockOffset = data.serverTime - Date.now();
            }
            updateTimerDisplay();
        }
    } catch (e) {
        console.error("Failed to fetch contest status", e);
    }
}

async function fetchCurrentTeam() {
    const myTeamId = localStorage.getItem("team_id");
    if (!myTeamId) return;
    try {
        const res = await fetch("/api/team_status", {
            headers: { Authorization: "Bearer " + myTeamId }
        });
        if (res.ok) {
            const data = await res.json();
            if (data.team_name) {
                currentTeamName = data.team_name;
                localStorage.setItem("team_name", data.team_name);
                if (currentData.length > 0) renderLeaderboard(currentData, true);
            }
        } else if (res.status === 400 || res.status === 401 || res.status === 404) {
            currentTeamName = null;
            localStorage.removeItem("team_name");
        }
    } catch (e) {
        console.error("Failed to fetch team status", e);
    }
}

function updateTimerDisplay() {
    if (!contestStartTime) {
        timerText.textContent = "Not scheduled";
        return;
    }
    const now = serverNow();
    let timeLeft = 0;
    let isLive = false;
    if (now < contestStartTime) {
        timeLeft = Math.floor((contestStartTime - now) / 1000);
        isLive = false;
    } else {
        const end = contestStartTime + contestDuration;
        const diff = Math.floor((end - now) / 1000);
        if (diff <= 0) {
            timerText.textContent = "Contest Ended";
            return;
        }
        timeLeft = diff;
        isLive = true;
    }
    const h = Math.floor(timeLeft / 3600);
    const m = Math.floor((timeLeft % 3600) / 60);
    const s = timeLeft % 60;
    let formatted = "";
    if (h > 0) formatted += h.toString().padStart(2, "0") + ":";
    formatted += `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
    if (!isLive && timeLeft > 0) {
        timerText.textContent = `Starts in ${formatted}`;
    } else {
        timerText.textContent = formatted;
    }
}

setInterval(updateTimerDisplay, 1000);
fetchContestStatus();

async function fetchLeaderboard() {
    try {
        const headers = leaderboardEtag ? { "If-None-Match": leaderboardEtag } : undefined;
        const res = await fetch("/api/leaderboard", headers ? { headers } : undefined);
        if (res.status === 304) return;
        if (res.ok) {
            leaderboardEtag = res.headers.get("etag") || null;
            const data = await res.json();
            renderLeaderboard(data);
        }
    } catch (e) {
        console.error("Failed to fetch leaderboard", e);
    }
}

function renderLeaderboard(data, force = false) {
    if (!data || data.length === 0) {
        if (currentData.length !== 0) {
            leaderboardBody.innerHTML = '<div class="empty-state">Waiting for contest to begin...</div>';
            currentData = [];
        }
        return;
    }
    if (!force && !leaderboardEtag && JSON.stringify(data) === JSON.stringify(currentData)) return;
    currentData = data;
    const frag = document.createDocumentFragment();
    data.forEach((team, index) => {
        const rank = team.rank || (index + 1);
        const clone = rowTemplate.content.cloneNode(true);
        const rowDiv = clone.querySelector('.row');
        if (rank <= 3) rowDiv.classList.add(`rank-${rank}`);
        const teamName = team.team_name || team.team;
        if (currentTeamName && teamName && teamName.toLowerCase() === currentTeamName.toLowerCase()) {
            rowDiv.classList.add('current-user');
        }
        clone.querySelector('.rank-badge').textContent = rank;
        clone.querySelector('.team-name').textContent = teamName;
        clone.querySelector('.team-language').textContent = team.language;
        clone.querySelector('.score').textContent = team.score;
        clone.querySelector('.solved').textContent = team.solved || 0;
        clone.querySelector('.bingos').textContent = team.bingos || 0;
        rowDiv.style.animationDelay = `${index * 0.05}s`;
        frag.appendChild(clone);
    });
    leaderboardBody.replaceChildren(frag);
}

fetchCurrentTeam();
fetchLeaderboard();
setInterval(() => { if (!document.hidden) fetchLeaderboard(); }, 10000);
setInterval(() => { if (!document.hidden) fetchContestStatus(); }, 15000);
document.addEventListener("visibilitychange", () => {
    if (!document.hidden) {
        fetchContestStatus();
        fetchLeaderboard();
    }
});